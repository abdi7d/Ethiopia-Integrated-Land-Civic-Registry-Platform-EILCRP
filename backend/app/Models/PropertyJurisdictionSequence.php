<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Represents a row-locked, atomic sequence counter for property registration numbers
 * within a single terminal jurisdiction.
 *
 * @property int         $id
 * @property string      $jurisdiction_public_id  UUID of the terminal jurisdiction
 * @property int         $next_sequence_number    Next number to be issued (incremented after each allocation)
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 */
class PropertyJurisdictionSequence extends Model
{
    protected $table = 'property_jurisdiction_sequences';

    protected $fillable = [
        'jurisdiction_public_id',
        'next_sequence_number',
    ];

    protected $casts = [
        'next_sequence_number' => 'integer',
    ];
}
