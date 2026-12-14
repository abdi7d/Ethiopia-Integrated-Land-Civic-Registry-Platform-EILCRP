<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VerificationLog extends Model
{
    protected $table = 'verification_logs';

    protected $fillable = [
        'digital_identity_id',
        'verification_method',
        'verified_at',
        'result',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'verified_at' => 'datetime',
    ];

    /**
     * Relationship: VerificationLog belongs to DigitalIdentity
     */
    public function digitalIdentity(): BelongsTo
    {
        return $this->belongsTo(DigitalIdentity::class);
    }

    /**
     * Log a verification attempt
     */
    public static function log(
        int $digitalIdentityId,
        string $method,
        string $result,
        ?string $ipAddress = null,
        ?string $userAgent = null
    ): self {
        return self::create([
            'digital_identity_id' => $digitalIdentityId,
            'verification_method' => $method,
            'result' => $result,
            'ip_address' => $ipAddress,
            'user_agent' => $userAgent,
            'verified_at' => now(),
        ]);
    }

    /**
     * Get all successful verifications for a digital identity
     */
    public static function successfulVerifications(int $digitalIdentityId, int $limit = 50)
    {
        return self::where('digital_identity_id', $digitalIdentityId)
            ->where('result', 'success')
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get all failed verification attempts
     */
    public static function failedAttempts(int $limit = 50)
    {
        return self::where('result', 'failed')
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get all attempts to access revoked IDs
     */
    public static function revokedIdAccessAttempts(int $limit = 50)
    {
        return self::where('result', 'revoked_id_accessed')
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }
}
