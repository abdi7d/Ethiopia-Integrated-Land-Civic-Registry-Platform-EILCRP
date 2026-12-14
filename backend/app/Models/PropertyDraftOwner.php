<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PropertyDraftOwner extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'property_id',
        'type',
        'owner_data',
        'status',
        'submitted_by',
        'submitted_at',
        'review_notes',
    ];

    protected $casts = [
        'owner_data' => 'array',
        'submitted_at' => 'datetime',
    ];

    /**
     * The property this draft owner belongs to.
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * The user who submitted this draft owner data.
     */
    public function submittedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }
}
