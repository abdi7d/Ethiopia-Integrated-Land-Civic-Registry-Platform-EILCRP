<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Person extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'persons';

    protected $fillable = [
        'first_name',
        'middle_name',
        'last_name',
        'gender',
        'date_of_birth',
        'birth_year_approx',
        'phone',
        'photo_path',
        'nationality',
        'mother_name',
        'birth_place',
        'occupation',
        'marital_status',
        'blood_group',
        'disability_status',
        'fayda_fin',
        'kebele_id_number',
        'verification_level',
        'status',
        'registered_by',
        'current_residency_record_id',
        'is_primary_resident',
        'residency_start_date',
        'tax_clearance_status',
        'kebele_verification_date',
        'land_holding_certificate_expiry',
        'data_consent_given_at',
        'last_data_accessed_at',
        'extra_attributes',
        // New fields for central hub
        'person_type',
        'relationship_to_owner',
        'email',
        'alternative_phone',
        'passport_number',
        'driving_license_number',
        'current_residence_address',
        'region',
        'zone',
        'woreda',
        'kebele',
        'education_level',
        'employer_name',
        'institution_name',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_contact_relationship',
        'total_properties_owned',
        'total_residencies',
        'total_digital_ids',
        'last_verified_at',
        'last_updated_by_person_at',
        'admin_notes',
        'is_flagged',
        'flag_reason',
    ];

    protected $appends = [
        'photo_url',
        'full_name',
        'digital_resident_id',
        'residency_category',
        'is_commuter',
        'commuter_origin_city',
        'external_kebele_id',
        'residency_scenario',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'current_residency_record_id' => 'integer',
        'is_primary_resident' => 'boolean',
        'residency_start_date' => 'date',
        'tax_clearance_status' => 'string',
        'kebele_verification_date' => 'date',
        'land_holding_certificate_expiry' => 'date',
        'marital_status' => 'string',
        'data_consent_given_at' => 'datetime',
        'last_data_accessed_at' => 'datetime',
        'extra_attributes' => 'array',
        'last_verified_at' => 'datetime',
        'last_updated_by_person_at' => 'datetime',
        'is_flagged' => 'boolean',
        'total_properties_owned' => 'integer',
        'total_residencies' => 'integer',
        'total_digital_ids' => 'integer',
    ];

    public function scopeVerifiedByKebele($query)
    {
        return $query->whereNotNull('kebele_verification_date');
    }

    public function registrar(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    public function householdMemberships(): HasMany
    {
        return $this->hasMany(HouseholdMember::class);
    }

    public function residencyRecords(): HasMany
    {
        return $this->hasMany(ResidencyRecord::class);
    }

    public function currentResidencyRecord(): BelongsTo
    {
        return $this->belongsTo(ResidencyRecord::class, 'current_residency_record_id');
    }

    public function activeResidency(): HasOne
    {
        return $this->hasOne(ResidencyRecord::class)->where('status', 'active');
    }

    public function ownerships(): HasMany
    {
        return $this->hasMany(PropertyOwnership::class);
    }

    public function properties()
    {
        return $this->belongsToMany(Property::class, 'property_person')
            ->using(PropertyPerson::class)
            ->withPivot(['ownership_type', 'ownership_share', 'title_deed_number'])
            ->withTimestamps();
    }

    public function digitalIdentity(): HasOne
    {
        return $this->hasOne(DigitalIdentity::class);
    }

    // ─── Property Membership relationships ───────────────────────────────────

    /** All property memberships across all categories (historical + current). */
    public function propertyMemberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class);
    }

    /** Currently active memberships (not ended). */
    public function activeMemberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class)
                    ->where('status', 'active')
                    ->whereNull('ended_at');
    }

    /** Active primary memberships — properties where this person is principal/owner/manager. */
    public function primaryMemberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class)
                    ->where('is_primary', true)
                    ->where('status', 'active')
                    ->whereNull('ended_at');
    }

    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) {
            return null;
        }
        if (str_starts_with($this->photo_path, 'http://') || str_starts_with($this->photo_path, 'https://')) {
            return $this->photo_path;
        }
        return asset('storage/' . ltrim($this->photo_path, '/'));
    }

    public function getFullNameAttribute(): string
    {
        return trim(implode(' ', array_filter([
            $this->first_name,
            $this->middle_name,
            $this->last_name
        ])));
    }

    public function getDigitalResidentIdAttribute(): ?string
    {
        return $this->digitalIdentity?->resident_id_number;
    }

    public function getResidencyCategoryAttribute(): string
    {
        $extra = $this->extra_attributes ?? [];
        $scenario = $extra['residency_scenario'] ?? null;
        $isLocal = $extra['is_local_resident'] ?? null;
        $commuterCity = $extra['commuter_home_city'] ?? null;

        if (in_array($scenario, ['external_commuter', 'external_resident', 'diaspora_resident', 'external']) 
            || $isLocal === false 
            || $isLocal === 'no' 
            || !empty($commuterCity)) {
            return 'commuter';
        }

        if ($scenario === 'intra_city_resident') {
            return 'intra_city';
        }

        return 'resident';
    }

    public function getIsCommuterAttribute(): bool
    {
        return $this->residency_category === 'commuter';
    }

    public function getCommuterOriginCityAttribute(): ?string
    {
        return $this->extra_attributes['commuter_home_city'] 
            ?? $this->current_residence_address 
            ?? null;
    }

    public function getExternalKebeleIdAttribute(): ?string
    {
        return $this->extra_attributes['external_kebele_id'] ?? null;
    }

    public function getResidencyScenarioAttribute(): string
    {
        return $this->extra_attributes['residency_scenario'] ?? 'on_site_resident';
    }
}
