<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Enterprise extends Model
{
    use SoftDeletes, SystemScope;

    public const STATUSES = [
        'draft',
        'pending_verification',
        'verified',
        'active',
        'suspended',
        'rejected',
        'archived',
    ];

    protected $fillable = [
        'name',
        'trade_name',
        'registration_number',
        'enterprise_type',
        'business_category',
        'industry',
        'description',
        'business_activities',
        'established_at',
        'registration_date',
        'legal_entity_type',
        'business_license_number',
        'tax_identification_number',
        'registration_authority',
        'legal_status',
        'official_email',
        'phone_number',
        'alternative_phone',
        'website',
        'jurisdiction_public_id',
        'specific_address',
        'latitude',
        'longitude',
        'status',
        'registered_by',
        'verified_by',
        'submitted_at',
        'verified_at',
        'archived_at',
    ];

    protected $casts = [
        'established_at' => 'date',
        'registration_date' => 'date',
        'submitted_at' => 'datetime',
        'verified_at' => 'datetime',
        'archived_at' => 'datetime',
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
    ];

    protected static function booted(): void
    {
        static::creating(function (Enterprise $enterprise): void {
            $enterprise->public_id ??= (string) Str::uuid();
            $enterprise->enterprise_number ??= 'ENT-' . Str::upper((string) Str::ulid());
        });
    }

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_public_id', 'public_id');
    }

    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function users(): HasMany
    {
        return $this->hasMany(EnterpriseUser::class);
    }

    public function representatives(): HasMany
    {
        return $this->hasMany(EnterpriseRepresentative::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(EnterpriseDocument::class);
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(EnterpriseNotification::class);
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(EnterpriseVerification::class)->latest();
    }

    public function propertyAssociations(): HasMany
    {
        return $this->hasMany(EnterprisePropertyAssociation::class)->latest();
    }

    public function organizationalUnits(): HasMany
    {
        return $this->hasMany(EnterpriseOrganizationalUnit::class)->orderBy('name');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(EnterpriseAsset::class)->latest();
    }

    public function auditLogs(): MorphMany
    {
        return $this->morphMany(AuditLog::class, 'model')->latest('created_at');
    }
}
