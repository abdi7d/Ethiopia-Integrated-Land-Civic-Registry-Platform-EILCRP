<?php

namespace App\Services\PropertyRegistry;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\Property;
use App\Models\PropertyType;
use App\Services\PropertyCodeService;
use App\Services\PropertyDynamicDataValidator;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Service for registering properties within the National Property Registry bounded context.
 *
 * Interacts with Jurisdiction Registry strictly via JurisdictionRegistryClient DTOs,
 * ensuring complete decoupling from jurisdiction database tables and schemas.
 */
class PropertyRegistrationService
{
    public function __construct(
        protected JurisdictionRegistryClient $registryClient,
        protected PropertySequenceService $sequenceService,
        protected PropertyCodeService $codeService,
        protected ?PropertyDynamicDataValidator $dynamicDataValidator = null
    ) {}

    /**
     * Register a new property.
     *
     * @param array $data Property attributes
     * @return Property Newly created property model
     * @throws InvalidArgumentException
     */
    public function registerProperty(array $data): Property
    {
        $terminalDto = null;
        if (!empty($data['jurisdiction_public_id'])) {
            $terminalDto = $this->registryClient->getJurisdiction((string) $data['jurisdiction_public_id']);
        }

        if (!$terminalDto) {
            throw new InvalidArgumentException('Invalid or missing jurisdiction.');
        }

        $data['jurisdiction_public_id'] = $terminalDto->publicId;
        $data['boundary_version_public_id'] = $data['boundary_version_public_id'] ?? $terminalDto->activeBoundaryVersionPublicId;
        $data['jurisdiction_snapshot'] = Property::buildJurisdictionSnapshot($terminalDto, $data['boundary_version_public_id']);

        if (empty($data['property_number'])) {
            $data['property_number'] = $this->sequenceService->allocate($terminalDto->publicId);
        }

        $data['full_code'] = $this->codeService->generateTerminalCode($terminalDto, $data['property_number']);

        if (isset($data['registered_by_user_id']) && !isset($data['registered_by'])) {
            $data['registered_by'] = $data['registered_by_user_id'];
            unset($data['registered_by_user_id']);
        } elseif (!isset($data['registered_by'])) {
            $data['registered_by'] = auth()->id();
        }

        if (!empty($data['property_type_id'])) {
            $propertyType = PropertyType::find($data['property_type_id']);
            $data['schema_version_id'] = $propertyType?->schema_version;
            if ($propertyType && $propertyType->supports_units) {
                $data['is_multi_unit'] = true;
            }
        }

        return DB::transaction(function () use ($data) {
            return Property::create($data);
        });
    }
}
