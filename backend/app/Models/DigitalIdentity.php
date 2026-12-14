<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DigitalIdentity extends Model
{
    use HasFactory;

    protected $fillable = [
        'person_id',
        'residency_record_id',
        'property_membership_id',   // Review 1: must be in fillable for ->create() to save it
        'resident_id_number',
        'qr_token',
        'qr_image_path',
        'status',
        'issued_at',
        'expires_at',
        'issued_by',
        'digital_id_type',
        'version',
        'previous_digital_id_id',
        'revoked_at',
        'revoked_by',
        'revocation_reason',
        'template_code',
        'pdf_path',
        'front_image_path',
        'back_image_path',
        // Note: portal_username / portal_password removed — those belong on Property, not DigitalIdentity
    ];

    protected $hidden = ['portal_password'];

    protected $casts = [
        'issued_at'  => 'datetime',
        'expires_at' => 'datetime',
        'revoked_at' => 'datetime',
        'version'    => 'integer',
        'digital_id_type' => 'string',
    ];

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function residencyRecord(): BelongsTo
    {
        return $this->belongsTo(ResidencyRecord::class);
    }

    /** The property membership this ID was issued for (new universal path). */
    public function propertyMembership(): BelongsTo
    {
        return $this->belongsTo(PropertyMembership::class, 'property_membership_id');
    }

    public function issuer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }

    public function revoker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by');
    }

    public function previousDigitalIdentity(): BelongsTo
    {
        return $this->belongsTo(DigitalIdentity::class, 'previous_digital_id_id');
    }
}
