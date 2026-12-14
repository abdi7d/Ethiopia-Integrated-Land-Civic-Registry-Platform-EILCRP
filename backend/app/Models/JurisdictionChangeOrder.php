<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class JurisdictionChangeOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'public_id',
        'order_number',
        'change_type',
        'status',
        'title',
        'legal_reference_number',
        'legal_document_url',
        'proposed_effective_date',
        'effective_date',
        'reason',
        'metadata',
        'created_by',
        'approved_by',
        'published_at',
    ];

    protected $casts = [
        'proposed_effective_date' => 'date',
        'effective_date'          => 'date',
        'metadata'                => 'array',
        'published_at'            => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (JurisdictionChangeOrder $order) {
            if (empty($order->public_id)) {
                $order->public_id = method_exists(Str::class, 'uuid7')
                    ? (string) Str::uuid7()
                    : (string) Str::orderedUuid();
            }

            if (empty($order->order_number)) {
                $year = date('Y');
                $count = static::whereYear('created_at', $year)->count() + 1;
                $order->order_number = sprintf('CO-%s-%04d', $year, $count);
            }

            if (empty($order->status)) {
                $order->status = 'draft';
            }
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function hierarchyVersions(): HasMany
    {
        return $this->hasMany(JurisdictionHierarchyVersion::class, 'change_order_id');
    }

    public function boundaryVersions(): HasMany
    {
        return $this->hasMany(JurisdictionBoundaryVersion::class, 'change_order_id');
    }

    public function lineageRecords(): HasMany
    {
        return $this->hasMany(JurisdictionLineage::class, 'change_order_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    // ─── State Machine ────────────────────────────────────────────────────────

    public function submitForApproval(): bool
    {
        if ($this->status !== 'draft') {
            return false;
        }

        return $this->update(['status' => 'pending_approval']);
    }

    public function approve(?int $userId = null): bool
    {
        if ($this->status !== 'pending_approval') {
            return false;
        }

        return $this->update([
            'status'      => 'approved',
            'approved_by' => $userId ?? auth()->id(),
        ]);
    }

    public function publish(?int $userId = null): bool
    {
        if (!in_array($this->status, ['draft', 'approved', 'pending_approval'], true)) {
            return false;
        }

        return $this->update([
            'status'         => 'published',
            'approved_by'    => $this->approved_by ?? ($userId ?? auth()->id()),
            'effective_date' => $this->effective_date ?? now()->toDateString(),
            'published_at'   => now(),
        ]);
    }

    public function reject(?string $reason = null): bool
    {
        return $this->update([
            'status' => 'rejected',
            'reason' => $reason ? "{$this->reason}\nRejection Reason: {$reason}" : $this->reason,
        ]);
    }
}
