<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QrScan extends Model
{
    use SystemScope;
    /**
     * Scan logs are append-only — no updated_at.
     * scanned_at is the creation timestamp (set by DB default).
     */
    public $timestamps = false;

    const CREATED_AT = 'scanned_at';

    /** Valid scan sources — matches the DB enum. */
    public const SOURCES = ['web', 'mobile_app', 'officer_device'];

    protected $fillable = [
        'property_id',
        'scanned_by',
        'ip_address',
        'device_info',
        'scan_source',
        'scanned_at',
    ];

    protected $casts = [
        'device_info' => 'array',
        'scanned_at'  => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /** The officer or admin who performed the scan. Null for anonymous public scans. */
    public function scannedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'scanned_by');
    }
}
