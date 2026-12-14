<?php

namespace App\Models;

use App\Traits\SystemScope;
use App\Enums\PropertyStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class Property extends Authenticatable
{
    use HasApiTokens, HasFactory, SoftDeletes, SystemScope;

    protected $fillable = [
        'jurisdiction_public_id',
        'boundary_version_public_id',
        'jurisdiction_snapshot',
        'road_id',
        'property_number',
        'full_code',
        'property_type_id',
        'is_multi_unit',
        'schema_version_id',
        'status',
        'qr_token',
        'qr_image_path',
        'latitude',
        'longitude',
        'land_area_sqm',
        'total_floors',
        'basement_floors',
        'year_of_construction',
        'structure_type',
        'physical_condition',
        'construction_status',
        'water_utility_id',
        'electricity_utility_id',
        'boundary_map_path',
        'dynamic_data',
        'metadata',
        'verified_by',
        'verified_at',
        'registered_by',
        'owner_user_id',
        'portal_username',
        'portal_password',
        'primary_membership_id',
    ];

    protected $hidden = [
        'portal_password',
    ];

    protected $casts = [
        'status'                => PropertyStatus::class,
        'property_number'       => 'integer',
        'is_multi_unit'         => 'boolean',
        'schema_version_id'     => 'integer',
        'latitude'              => 'decimal:7',
        'longitude'             => 'decimal:7',
        'land_area_sqm'         => 'decimal:2',
        'total_floors'          => 'integer',
        'basement_floors'       => 'integer',
        'year_of_construction' => 'integer',
        'dynamic_data'          => 'array',
        'metadata'              => 'array',
        'jurisdiction_snapshot' => 'array',
        'verified_at'           => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_public_id', 'public_id');
    }

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    public function propertyTypeDefinition(): BelongsTo
    {
        return $this->belongsTo(PropertyTypeDefinition::class, 'property_type_id');
    }

    /** The officer who registered this property. */
    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    /** The officer who verified this property. */
    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /** Owner user linked to this property (property portal). */
    public function ownerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_user_id');
    }

    public function qrScans(): HasMany
    {
        return $this->hasMany(QrScan::class)->orderByDesc('scanned_at');
    }

    public function dynamicDataHistories(): HasMany
    {
        return $this->hasMany(PropertyDynamicDataHistory::class)->orderByDesc('created_at');
    }

    public function propertyUnits(): HasMany
    {
        return $this->hasMany(PropertyUnit::class);
    }

    public function households(): HasMany
    {
        return $this->hasMany(Household::class);
    }

    public function residencyRecords(): HasMany
    {
        return $this->hasMany(ResidencyRecord::class);
    }

    public function propertyOwnerships(): HasMany
    {
        return $this->hasMany(PropertyOwnership::class);
    }

    public function residentRequests(): HasMany
    {
        return $this->hasMany(ResidentRequest::class);
    }

    /** All property memberships for this property. */
    public function memberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class);
    }

    /** The current active primary member (owner/principal/manager). */
    public function primaryMembership(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(PropertyMembership::class)
                    ->where('is_primary', true)
                    ->where('status', 'active')
                    ->whereNull('ended_at');
    }

    /**
     * Fast lookup via explicit FK — use this over primaryMembership() when you
     * just need the current primary member and don't want the WHERE clauses.
     * Set by PropertyMembershipService::createPrimaryMembership() on approval.
     */
    public function primaryMembershipFk(): BelongsTo
    {
        return $this->belongsTo(PropertyMembership::class, 'primary_membership_id');
    }

    /** All active secondary members. */
    public function secondaryMemberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class)
                    ->where('is_primary', false)
                    ->where('status', 'active')
                    ->whereNull('ended_at');
    }

    public function draftOwners(): HasMany
    {
        return $this->hasMany(PropertyDraftOwner::class);
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', PropertyStatus::Active);
    }

    public function scopeOfType($query, int $propertyTypeId)
    {
        return $query->where('property_type_id', $propertyTypeId);
    }

    // ─── Accessors ───────────────────────────────────────────────────────────

    /**
     * Returns the property number zero-padded to 6 digits for display.
     * e.g. property_number = 123 → "000123"
     * The raw integer is stored in DB for correct numeric sorting.
     */
    public function getFormattedPropertyNumberAttribute(): string
    {
        return str_pad((string) $this->property_number, 6, '0', STR_PAD_LEFT);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Build the full_code from the jurisdiction snapshot or fallback.
     * Format: ET-OR-SH-GL-W01-KB02-000123
     * Called by PropertyObserver on creating.
     */
    public function buildFullCode(): string
    {
        if (!empty($this->jurisdiction_snapshot['path_nodes'])) {
            $codes = array_column($this->jurisdiction_snapshot['path_nodes'], 'code');
            $pathStr = implode('-', array_filter($codes));
            return app(\App\Services\PropertyCodeService::class)->generateTerminalCode($pathStr, (int) $this->property_number);
        }

        return 'PROP-' . str_pad((string) $this->property_number, 6, '0', STR_PAD_LEFT);
    }

    /**
     * Generate a new UUID for the QR token.
     * Called by PropertyObserver on creating.
     * The token is permanent — never regenerate after creation.
     */
    public static function generateQrToken(): string
    {
        return (string) Str::uuid();
    }

    /**
     * Build an immutable historical jurisdiction snapshot for property registration.
     */
    public static function buildJurisdictionSnapshot(
        \App\DTOs\Jurisdiction\JurisdictionDto $terminal,
        ?string $boundaryVersionPublicId = null
    ): array {
        return [
            'jurisdiction_public_id'            => $terminal->publicId,
            'jurisdiction_name_at_registration' => $terminal->name,
            'jurisdiction_type_public_id'       => null,
            'jurisdiction_type_code'            => $terminal->type,
            'hierarchy_revision'                => $terminal->revision,
            'boundary_version_public_id'        => $boundaryVersionPublicId ?? $terminal->activeBoundaryVersionPublicId,
            'path_nodes'                        => $terminal->pathNodes ?? [],
            'captured_at'                       => now()->toIso8601String(),
            'registry_event_revision'           => $terminal->revision,
        ];
    }

    public function getJurisdictionPublicId(): ?string
    {
        return $this->jurisdiction_public_id;
    }

    public function getJurisdictionSnapshot(): ?array
    {
        return $this->jurisdiction_snapshot;
    }

    /** Alias used by his OwnerRegistrationService — points to same table as propertyUnits() */
    public function units(): HasMany
    {
        return $this->hasMany(PropertyUnit::class);
    }

    /** Alias used by his OwnerRegistrationService — points to same table as propertyOwnerships() */
    public function ownerships(): HasMany
    {
        return $this->hasMany(PropertyOwnership::class);
    }

    public function persons()
    {
        return $this->belongsToMany(Person::class, 'property_person')
            ->using(PropertyPerson::class)
            ->withPivot(['ownership_type', 'ownership_share', 'title_deed_number'])
            ->withTimestamps();
    }

    /**
     * Bypass only SystemScope during route model binding so DELETE/SHOW/UPDATE
     * work on any property regardless of the active jurisdiction root.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        return $this->withoutGlobalScope('system_scope')
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->firstOrFail();
    }
}
