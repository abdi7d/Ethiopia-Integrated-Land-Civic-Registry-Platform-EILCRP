<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ResidentRequestDocument extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'request_id',
        'document_type',
        'file_path',
        'file_hash',
        'status',
        'verified_by',
        'verified_at',
        'created_at',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(ResidentRequest::class, 'request_id');
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
