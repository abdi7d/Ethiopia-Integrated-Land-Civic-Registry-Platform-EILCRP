<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnterpriseDocument extends Model
{
    protected $fillable = [
        'enterprise_id',
        'document_type',
        'original_name',
        'storage_path',
        'mime_type',
        'size_bytes',
        'status',
        'review_remarks',
        'uploaded_by',
        'reviewed_by',
        'reviewed_at',
    ];

    protected $hidden = [
        'storage_path',
    ];

    protected $casts = [
        'size_bytes' => 'integer',
        'reviewed_at' => 'datetime',
    ];

    public function enterprise(): BelongsTo
    {
        return $this->belongsTo(Enterprise::class);
    }

    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
