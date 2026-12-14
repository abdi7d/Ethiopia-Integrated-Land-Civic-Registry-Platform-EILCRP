<?php

namespace Tests\Fakes;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Jurisdiction\BoundaryDto;
use App\DTOs\Jurisdiction\JurisdictionDto;
use App\DTOs\Jurisdiction\ResolutionResult;
use App\DTOs\Spatial\Point;
use Carbon\Carbon;

/**
 * In-memory fake client for testing Property Registry and Road Network
 * in total isolation from the Jurisdiction Registry database tables.
 */
class FakeJurisdictionRegistryClient implements JurisdictionRegistryClient
{
    /** @var array<string, JurisdictionDto> */
    protected array $jurisdictions = [];

    /** @var array<string, array<JurisdictionDto>> */
    protected array $ancestors = [];

    /** @var array<string, array<JurisdictionDto>> */
    protected array $children = [];

    /** @var array<string, BoundaryDto> */
    protected array $boundaries = [];

    /** @var array */
    protected array $lineResolutions = [];

    public function __construct()
    {
        $this->seedDefaultFakes();
    }

    public function seedDefaultFakes(): void
    {
        $terminalDto = new JurisdictionDto(
            publicId: '018f8b3c-7000-7000-8000-000000000001',
            name: 'Gelan Terminal Unit 01',
            type: 'terminal_unit',
            level: 5,
            code: 'TU01',
            fullPath: 'Ethiopia / Oromia / Sheger / Gelan / TU01',
            fullPathCode: 'ET/OR/SH/GL/TU01',
            revision: 1,
            lifecycleStatus: 'published',
            isTerminal: true,
            parentPublicId: '018f8b3c-6000-7000-8000-000000000001',
            activeBoundaryVersionPublicId: '018f8b3c-9000-7000-8000-000000000001',
            pathNodes: [
                ['sequence' => 1, 'code' => 'ET', 'name' => 'Ethiopia'],
                ['sequence' => 2, 'code' => 'OR', 'name' => 'Oromia'],
                ['sequence' => 3, 'code' => 'SH', 'name' => 'Sheger City'],
                ['sequence' => 4, 'code' => 'GL', 'name' => 'Gelan Sub-City'],
                ['sequence' => 5, 'code' => 'TU01', 'name' => 'Gelan Terminal Unit 01'],
            ]
        );

        $this->jurisdictions[$terminalDto->publicId] = $terminalDto;

        $parentDto = new JurisdictionDto(
            publicId: '018f8b3c-6000-7000-8000-000000000001',
            name: 'Gelan Sub-City',
            type: 'sub_city',
            level: 4,
            code: 'GL',
            fullPath: 'Ethiopia / Oromia / Sheger / Gelan',
            fullPathCode: 'ET/OR/SH/GL',
            revision: 1,
            lifecycleStatus: 'published',
            isTerminal: false,
            parentPublicId: '018f8b3c-3000-7000-8000-000000000001'
        );

        $this->jurisdictions[$parentDto->publicId] = $parentDto;
        $this->ancestors[$terminalDto->publicId] = [$parentDto];
        $this->children[$parentDto->publicId] = [$terminalDto];
    }

    public function setJurisdiction(JurisdictionDto $dto): self
    {
        $this->jurisdictions[$dto->publicId] = $dto;
        return $this;
    }

    public function getJurisdiction(string $publicId): ?JurisdictionDto
    {
        return $this->jurisdictions[$publicId] ?? null;
    }

    public function getAncestors(string $publicId): array
    {
        return $this->ancestors[$publicId] ?? [];
    }

    public function getChildren(string $publicId): array
    {
        return $this->children[$publicId] ?? [];
    }

    public function getBoundary(string $publicId, ?string $versionId = null): ?BoundaryDto
    {
        return $this->boundaries[$publicId] ?? null;
    }

    public function searchJurisdictions(string $query, ?string $parentId = null): array
    {
        return array_values(array_filter(
            $this->jurisdictions,
            fn (JurisdictionDto $dto) => stripos($dto->name, $query) !== false || stripos($dto->code, $query) !== false
        ));
    }

    public function resolveJurisdiction(string $publicId, ?string $asOf = null, ?Point $point = null): ResolutionResult
    {
        $dto = $this->getJurisdiction($publicId);
        return new ResolutionResult(
            resolvedPublicId: $publicId,
            jurisdiction: $dto,
            resolutionType: 'exact',
            isHistorical: !is_null($asOf),
            asOf: $asOf
        );
    }

    public function ancestorsAsOf(string $publicId, Carbon|string $asOf): array
    {
        return $this->getAncestors($publicId);
    }

    public function childrenAsOf(string $publicId, Carbon|string $asOf): array
    {
        return $this->getChildren($publicId);
    }

    public function hierarchyVersionAsOf(string $publicId, Carbon|string $asOf): ?JurisdictionDto
    {
        return $this->getJurisdiction($publicId);
    }

    public function pointInJurisdiction(Point $point, string $jurisdictionPublicId): bool
    {
        return true;
    }

    public function getDescendantPublicIds(string $rootPublicId): array
    {
        return [$rootPublicId];
    }

    public function getAncestorPublicIds(string $publicId): array
    {
        return array_map(fn (JurisdictionDto $dto) => $dto->publicId, $this->getAncestors($publicId));
    }

    public function setLineResolution(array $resolution): self
    {
        $this->lineResolutions = $resolution;
        return $this;
    }

    public function resolveLine(array $geometry, ?string $asOf = null, float $minimumTraversalMeters = 5.0): array
    {
        if (!empty($this->lineResolutions)) {
            return $this->lineResolutions;
        }

        return [
            [
                'public_id'                  => '018f8b3c-7000-7000-8000-000000000001',
                'name'                       => 'Gelan Terminal Unit 01',
                'code'                       => 'TU01',
                'full_path_code'             => 'ET/OR/SH/GL/TU01',
                'traversed_length_meters'    => 120.5,
                'traversal_percentage'       => 100.0,
                'is_primary'                 => true,
                'spatial_classification'     => 'traversed',
                'registry_revision'          => 1,
            ],
        ];
    }

    public function getJurisdictionsBatch(array $publicIds): array
    {
        $result = [];
        foreach ($publicIds as $pid) {
            if (isset($this->jurisdictions[$pid])) {
                $result[$pid] = $this->jurisdictions[$pid];
            }
        }
        return $result;
    }

    public function getTerminalSummary(?string $scopePublicId = null): array
    {
        $terminals = array_filter($this->jurisdictions, fn (JurisdictionDto $dto) => $dto->isTerminal);

        return [
            'total'     => count($terminals),
            'terminals' => array_values(array_map(function (JurisdictionDto $dto) {
                $parentName = null;
                if ($dto->parentPublicId && isset($this->jurisdictions[$dto->parentPublicId])) {
                    $parentName = $this->jurisdictions[$dto->parentPublicId]->name;
                }
                return [
                    'id'             => crc32($dto->publicId),
                    'public_id'      => $dto->publicId,
                    'name'           => $dto->name,
                    'code'           => $dto->code,
                    'full_path_code' => $dto->fullPathCode,
                    'parent_name'    => $parentName,
                ];
            }, $terminals)),
        ];
    }

    public function getJurisdictionHierarchyStats(?string $scopePublicId = null): array
    {
        return [
            'total'        => count($this->jurisdictions),
            'by_type'      => ['sub_city' => 1, 'terminal_unit' => 1],
            'root_id'      => 1,
            'spatial_list' => [
                [
                    'id'        => 888,
                    'public_id' => '018f8b3c-6000-7000-8000-000000000001',
                    'name'      => 'Gelan Sub-City',
                    'code'      => 'GL',
                    'type'      => 'sub_city',
                ],
            ],
        ];
    }
}
