<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class EnterpriseOrganizationalUnit extends Model
{
    use SoftDeletes, SystemScope;

    public const TYPES = [
        'head_office',
        'regional_branch',
        'district_office',
        'department',
        'division',
        'service_center',
        'substation',
        'depot',
        'facility',
        'other',
    ];

    public const STATUSES = ['active', 'inactive', 'closed'];

    protected $fillable = [
        'enterprise_id',
        'parent_id',
        'unit_code',
        'name',
        'unit_type',
        'status',
        'description',
        'email',
        'phone',
        'manager_user_id',
        'manager_person_id',
        'jurisdiction_public_id',
        'road_id',
        'specific_address',
        'latitude',
        'longitude',
        'effective_from',
        'effective_to',
    ];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'effective_from' => 'date',
        'effective_to' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (EnterpriseOrganizationalUnit $unit): void {
            $unit->public_id ??= (string) Str::uuid();
        });
    }

    public function enterprise(): BelongsTo
    {
        return $this->belongsTo(Enterprise::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('name');
    }

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_public_id', 'public_id');
    }

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function managerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_user_id');
    }

    public function managerPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'manager_person_id');
    }

    public function servedJurisdictions(): BelongsToMany
    {
        return $this->belongsToMany(
            Jurisdiction::class,
            'enterprise_unit_jurisdictions',
            'organizational_unit_id',
            'jurisdiction_public_id',
            'id',
            'public_id'
        )->withPivot('is_primary')->withTimestamps();
    }

    public function users(): HasMany
    {
        return $this->hasMany(EnterpriseUnitUser::class, 'organizational_unit_id');
    }

    public function propertyAssociations(): HasMany
    {
        return $this->hasMany(EnterprisePropertyAssociation::class, 'organizational_unit_id');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(EnterpriseAsset::class, 'organizational_unit_id');
    }
}
