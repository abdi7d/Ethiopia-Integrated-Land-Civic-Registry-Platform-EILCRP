<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, HasRoles, SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'username',
        'password',
        'last_login_at',
        'jurisdiction_id',
        'is_active',
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'last_login_at' => 'datetime',
        'is_active'     => 'boolean',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    /**
     * The jurisdiction this user is scoped to.
     * null = super_admin (sees all of Ethiopia).
     */
    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class);
    }

    /** Houses registered by this officer. */
    public function registeredHouses(): HasMany
    {
        return $this->hasMany(House::class, 'registered_by');
    }

    /** QR scans performed by this officer. */
    public function qrScans(): HasMany
    {
        return $this->hasMany(QrScan::class, 'scanned_by');
    }

    /** Audit log entries attributed to this user. */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Returns all jurisdiction IDs this user can access.
     * Super admins (null jurisdiction) return null — meaning no restriction.
     * All other users get their jurisdiction's full subtree.
     *
     * Usage in queries:
     *   $ids = auth()->user()->accessibleJurisdictionIds();
     *   if ($ids !== null) {
     *       $query->whereIn('jurisdiction_id', $ids);
     *   }
     *
     * @return int[]|null  null means unrestricted (super_admin)
     */
    public function accessibleJurisdictionIds(): ?array
    {
        if ($this->jurisdiction_id === null) {
            return null; // super_admin — no restriction
        }

        return $this->jurisdiction->subtreeIds();
    }
}
