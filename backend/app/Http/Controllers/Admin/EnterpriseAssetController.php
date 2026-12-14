<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Enterprise;
use App\Models\EnterpriseAsset;
use App\Models\EnterpriseOrganizationalUnit;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\Road;
use App\Services\EnterpriseAccess;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class EnterpriseAssetController extends Controller
{
    use ApiResponse;

    private const ASSET_TYPES = [
        'transformer',
        'substation',
        'generator',
        'switchgear',
        'meter',
        'pole',
        'other',
    ];

    private const VERIFICATION_STATUSES = ['unverified', 'verified', 'needs_review'];

    public function __construct(private readonly EnterpriseAccess $access) {}

    public function index(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        abort_unless($this->access->hasPermissionForEnterprise($request->user(), $record, 'view_assets'), 403);

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'asset_type' => ['nullable', Rule::in(self::ASSET_TYPES)],
            'status' => ['nullable', Rule::in(EnterpriseAsset::STATUSES)],
            'organizational_unit_id' => ['nullable', 'integer'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $this->visibleAssets($request, $record)
            ->with([
                'organizationalUnit:id,name,unit_code,unit_type',
                'jurisdiction:id,public_id,name,type',
                'road:id,name,road_type,code',
                'property:id,full_code,property_number,status',
            ])
            ->when($validated['search'] ?? null, function (Builder $builder, string $search): void {
                $builder->where(function (Builder $nested) use ($search): void {
                    $nested->where('name', 'like', '%' . addcslashes($search, '\\%_') . '%')
                        ->orWhere('asset_number', 'like', '%' . addcslashes($search, '\\%_') . '%')
                        ->orWhere('serial_number', 'like', '%' . addcslashes($search, '\\%_') . '%');
                });
            })
            ->when($validated['asset_type'] ?? null, fn (Builder $builder, string $type) => $builder->where('asset_type', $type))
            ->when($validated['status'] ?? null, fn (Builder $builder, string $status) => $builder->where('status', $status))
            ->when($validated['organizational_unit_id'] ?? null, fn (Builder $builder, int $unitId) => $builder->where('organizational_unit_id', $unitId))
            ->latest();

        $paginator = $query->paginate((int) ($validated['per_page'] ?? 25));

        return $this->sendPaginated(
            $paginator,
            collect($paginator->items())->map(fn (EnterpriseAsset $asset): array => $this->serialize($asset, $request)),
            'Enterprise assets retrieved successfully'
        );
    }

    public function store(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $data = $this->validatedAsset($request, $record);
        abort_unless($this->access->hasPermissionForEnterprise($request->user(), $record, 'manage_assets'), 403);
        abort_unless(
            ($data['verification_status'] ?? 'unverified') === 'unverified'
                || $this->access->hasPermissionForEnterprise($request->user(), $record, 'verify_assets'),
            403
        );
        $this->validateAssetLocation($data, $record, $request);

        $asset = DB::transaction(function () use ($data, $record, $request): EnterpriseAsset {
            $asset = $record->assets()->create([
                ...$data,
                'created_by' => $request->user()->id,
            ]);
            AuditLog::record('enterprise.asset.created', $asset, null, $this->auditValues($asset));

            return $asset;
        });

        return $this->sendResponse(
            $this->serialize($asset->load(['organizationalUnit', 'jurisdiction', 'road', 'property']), $request),
            'Enterprise asset created',
            201
        );
    }

    public function show(Request $request, int $enterprise, int $asset): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $assetRecord = $this->visibleAssets($request, $record)
            ->with(['organizationalUnit', 'jurisdiction', 'road', 'property'])
            ->findOrFail($asset);

        return $this->sendResponse($this->serialize($assetRecord, $request));
    }

    public function update(Request $request, int $enterprise, int $asset): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        abort_unless($this->access->hasPermissionForEnterprise($request->user(), $record, 'manage_assets'), 403);
        $assetRecord = $this->visibleAssets($request, $record)->findOrFail($asset);
        abort_unless(
            $assetRecord->organizationalUnit
                ? $this->access->allowsUnit($request->user(), 'manage_assets', $assetRecord->organizationalUnit)
                : $this->access->allows($request->user(), 'manage_assets', $record),
            403
        );
        $data = array_replace(
            $assetRecord->only([
                'organizational_unit_id',
                'asset_number',
                'asset_type',
                'name',
                'status',
                'serial_number',
                'jurisdiction_public_id',
                'road_id',
                'property_id',
                'specific_address',
                'latitude',
                'longitude',
                'technical_details',
                'source_name',
                'source_url',
                'verification_status',
                'commissioned_at',
                'retired_at',
            ]),
            $this->validatedAsset($request, $record, $assetRecord)
        );
        $this->validateAssetLocation($data, $record, $request);

        $before = $this->auditValues($assetRecord);
        $assetRecord->fill($data);
        if (
            isset($data['verification_status'])
            && $data['verification_status'] !== $before['verification_status']
        ) {
            abort_unless(
                $assetRecord->organizationalUnit
                    ? $this->access->allowsUnit($request->user(), 'verify_assets', $assetRecord->organizationalUnit)
                    : $this->access->allows($request->user(), 'verify_assets', $record),
                403
            );
            $assetRecord->last_reviewed_at = now();
        }
        $assetRecord->save();
        AuditLog::record('enterprise.asset.updated', $assetRecord, $before, $this->auditValues($assetRecord));

        return $this->sendResponse(
            $this->serialize($assetRecord->load(['organizationalUnit', 'jurisdiction', 'road', 'property']), $request),
            'Enterprise asset updated'
        );
    }

    public function verify(Request $request, int $enterprise, int $asset): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        abort_unless($this->access->hasPermissionForEnterprise($request->user(), $record, 'verify_assets'), 403);
        $assetRecord = $this->visibleAssets($request, $record)->findOrFail($asset);
        abort_unless(
            $assetRecord->organizationalUnit
                ? $this->access->allowsUnit($request->user(), 'verify_assets', $assetRecord->organizationalUnit)
                : $this->access->allows($request->user(), 'verify_assets', $record),
            403
        );
        $data = $request->validate([
            'verification_status' => ['required', Rule::in(['verified', 'needs_review'])],
        ]);

        $before = $this->auditValues($assetRecord);
        $assetRecord->update([
            'verification_status' => $data['verification_status'],
            'last_reviewed_at' => now(),
        ]);
        AuditLog::record('enterprise.asset.verified', $assetRecord, $before, $this->auditValues($assetRecord));

        return $this->sendResponse(
            $this->serialize($assetRecord->load(['organizationalUnit', 'jurisdiction', 'road', 'property']), $request),
            'Enterprise asset verification updated'
        );
    }

    private function enterprise(Request $request, int $id): Enterprise
    {
        $enterprise = Enterprise::query()->findOrFail($id);
        abort_unless(
            $this->access->hasPermissionForEnterprise($request->user(), $enterprise, 'view_assets')
                || $this->access->hasPermissionForEnterprise($request->user(), $enterprise, 'manage_assets'),
            403
        );

        return $enterprise;
    }

    private function visibleAssets(Request $request, Enterprise $enterprise): Builder
    {
        $query = EnterpriseAsset::query()->where('enterprise_id', $enterprise->id);
        if ($this->access->isSuperadmin($request->user())) {
            return $query;
        }

        $jurisdictions = $this->access->accessibleJurisdictionPublicIdsFor($request->user());
        $unitIds = $this->access->unitQuery($request->user(), $enterprise, 'view_assets')->pluck('id');
        $enterpriseWide = $this->access->allows($request->user(), 'view_assets', $enterprise);

        return $query
            ->whereIn('jurisdiction_public_id', $jurisdictions)
            ->where(function (Builder $scope) use ($unitIds, $enterpriseWide): void {
                $scope->whereIn('organizational_unit_id', $unitIds);
                if ($enterpriseWide) {
                    $scope->orWhereNull('organizational_unit_id');
                }
            });
    }

    private function validatedAsset(
        Request $request,
        Enterprise $enterprise,
        ?EnterpriseAsset $asset = null
    ): array {
        $uniqueNumber = Rule::unique('enterprise_assets', 'asset_number')
            ->where('enterprise_id', $enterprise->id);
        if ($asset) {
            $uniqueNumber->ignore($asset->id);
        }

        return $request->validate([
            'organizational_unit_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('enterprise_organizational_units', 'id')->where('enterprise_id', $enterprise->id),
            ],
            'asset_number' => ['sometimes', 'required', 'string', 'max:100', $uniqueNumber],
            'asset_type' => ['sometimes', 'required', Rule::in(self::ASSET_TYPES)],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'status' => ['sometimes', 'required', Rule::in(EnterpriseAsset::STATUSES)],
            'serial_number' => ['nullable', 'string', 'max:120'],
            'jurisdiction_public_id' => ['sometimes', 'required', 'string', 'exists:jurisdictions,public_id'],
            'road_id' => ['nullable', 'integer', 'exists:roads,id'],
            'property_id' => ['nullable', 'integer', 'exists:properties,id'],
            'specific_address' => ['nullable', 'string', 'max:2000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'technical_details' => ['nullable', 'array', 'max:40'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:2000'],
            'verification_status' => ['sometimes', 'required', Rule::in(self::VERIFICATION_STATUSES)],
            'commissioned_at' => ['nullable', 'date'],
            'retired_at' => ['nullable', 'date', 'after_or_equal:commissioned_at'],
        ]);
    }

    private function validateAssetLocation(array $data, Enterprise $enterprise, Request $request): void
    {
        if (isset($data['organizational_unit_id'])) {
            $unit = $this->access->unitQuery($request->user(), $enterprise, 'manage_assets')
                ->whereKey($data['organizational_unit_id'])
                ->firstOrFail();
            abort_unless($this->access->allowsUnit($request->user(), 'manage_assets', $unit), 403);
        }

        if ($request->exists('latitude') || $request->exists('longitude')) {
            $unit = isset($data['organizational_unit_id'])
                ? EnterpriseOrganizationalUnit::query()->findOrFail($data['organizational_unit_id'])
                : null;
            abort_unless(
                $unit
                    ? $this->access->allowsUnit($request->user(), 'manage_asset_locations', $unit)
                    : $this->access->allows($request->user(), 'manage_asset_locations', $enterprise),
                403
            );
        }

        $jurisdiction = Jurisdiction::query()
            ->published()
            ->where('public_id', $data['jurisdiction_public_id'])
            ->firstOrFail();
        abort_unless(
            $this->access->isSuperadmin($request->user())
                || in_array($jurisdiction->public_id, $this->access->accessibleJurisdictionPublicIdsFor($request->user()), true),
            403
        );

        if (isset($data['organizational_unit_id'])) {
            $unit = EnterpriseOrganizationalUnit::query()->findOrFail($data['organizational_unit_id']);
            abort_unless(
                in_array($jurisdiction->public_id, $this->access->jurisdictionPublicIdsForUnit($unit), true),
                422,
                'The asset jurisdiction must be assigned to its organizational unit.'
            );
        }

        if (isset($data['road_id'])) {
            $road = Road::query()->findOrFail($data['road_id']);
            abort_unless($road->jurisdiction_public_id === $jurisdiction->public_id, 422, 'The road must belong to the asset jurisdiction.');
        }

        if (isset($data['property_id'])) {
            $property = Property::query()->findOrFail($data['property_id']);
            abort_unless($property->jurisdiction_public_id === $jurisdiction->public_id, 422, 'The property must belong to the asset jurisdiction.');
        }

        abort_if(
            isset($data['latitude']) xor isset($data['longitude']),
            422,
            'Latitude and longitude must be provided together.'
        );
    }

    private function serialize(EnterpriseAsset $asset, Request $request): array
    {
        $canSeePreciseLocation = $this->access->isSuperadmin($request->user())
            || $this->access->allows($request->user(), 'view_asset_locations', $asset->enterprise)
            || ($asset->organizationalUnit
                && $this->access->allowsUnit($request->user(), 'view_asset_locations', $asset->organizationalUnit));

        return [
            'id' => $asset->id,
            'public_id' => $asset->public_id,
            'enterprise_id' => $asset->enterprise_id,
            'organizational_unit_id' => $asset->organizational_unit_id,
            'organizational_unit' => $asset->organizationalUnit ? [
                'id' => $asset->organizationalUnit->id,
                'name' => $asset->organizationalUnit->name,
                'unit_code' => $asset->organizationalUnit->unit_code,
                'unit_type' => $asset->organizationalUnit->unit_type,
            ] : null,
            'asset_number' => $asset->asset_number,
            'asset_type' => $asset->asset_type,
            'name' => $asset->name,
            'status' => $asset->status,
            'serial_number' => $asset->serial_number,
            'jurisdiction' => $asset->jurisdiction ? [
                'public_id' => $asset->jurisdiction->public_id,
                'name' => $asset->jurisdiction->name,
            ] : null,
            'road' => $asset->road ? [
                'id' => $asset->road->id,
                'name' => $asset->road->name,
                'code' => $asset->road->code,
            ] : null,
            'property' => $asset->property ? [
                'id' => $asset->property->id,
                'full_code' => $asset->property->full_code,
                'property_number' => $asset->property->property_number,
                'status' => $asset->property->status?->value ?? $asset->property->status,
            ] : null,
            'specific_address' => $asset->specific_address,
            'latitude' => $canSeePreciseLocation ? $asset->latitude : null,
            'longitude' => $canSeePreciseLocation ? $asset->longitude : null,
            'technical_details' => $canSeePreciseLocation ? $asset->technical_details : null,
            'source_name' => $asset->source_name,
            'source_url' => $asset->source_url,
            'verification_status' => $asset->verification_status,
            'last_reviewed_at' => $asset->last_reviewed_at,
            'commissioned_at' => $asset->commissioned_at?->toDateString(),
            'retired_at' => $asset->retired_at?->toDateString(),
            'created_at' => $asset->created_at,
            'updated_at' => $asset->updated_at,
        ];
    }

    private function auditValues(EnterpriseAsset $asset): array
    {
        return [
            ...$asset->only([
            'enterprise_id',
            'organizational_unit_id',
            'asset_number',
            'asset_type',
            'name',
            'status',
            'serial_number',
            'jurisdiction_public_id',
            'road_id',
            'property_id',
            'verification_status',
            'source_name',
            'source_url',
            ]),
            'coordinates_recorded' => $asset->latitude !== null && $asset->longitude !== null,
        ];
    }
}
