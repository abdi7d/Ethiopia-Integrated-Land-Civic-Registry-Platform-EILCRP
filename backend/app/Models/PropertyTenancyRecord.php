<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyTenancyRecord extends Model
{
    use HasFactory, SystemScope;

    protected $table = 'property_tenancy_records';

    protected $fillable = [
        'property_unit_id',
        'tenant_person_id',
        'lease_agreement_number',
        'rent_amount_etb',
        'started_at',
        'ended_at',
        'status',
    ];

    protected $casts = [
        'rent_amount_etb' => 'decimal:2',
        'started_at'      => 'date',
        'ended_at'        => 'date',
    ];

    public function propertyUnit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class, 'property_unit_id');
    }

    public function tenantPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'tenant_person_id');
    }
}
