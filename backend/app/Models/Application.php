<?php

namespace App\Models;

use App\Enums\ApplicationStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Application extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_id',
        'user_id',
        'reference_no',
        'service_version_at_submission',
        'status',
        'current_step_id',
        'assigned_to',
        'closed_by',
        'rejection_reason',
        'due_at',
        'submitted_at',
        'decided_at',
        'closed_at',
    ];

    protected $casts = [
        'status'       => ApplicationStatus::class,
        'submitted_at' => 'datetime',
        'decided_at'   => 'datetime',
        'closed_at'    => 'datetime',
        'due_at'       => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /** The citizen who submitted this application. */
    public function citizen(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** The officer currently assigned to process this application. */
    public function assignedOfficer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** The admin who closed this application. */
    public function closedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'closed_by');
    }

    /** The service step the application is currently on. */
    public function currentStep(): BelongsTo
    {
        return $this->belongsTo(ServiceStep::class, 'current_step_id');
    }

    public function fieldValues(): HasMany
    {
        return $this->hasMany(ApplicationFieldValue::class);
    }

    public function steps(): HasMany
    {
        return $this->hasMany(ApplicationStep::class)
            ->join('service_steps', 'application_steps.service_step_id', '=', 'service_steps.id')
            ->orderBy('service_steps.step_order')
            ->select('application_steps.*');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ApplicationDocument::class);
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(ApplicationStatusLog::class)->orderBy('created_at');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(ApplicationNote::class)->orderByDesc('created_at');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(ApplicationNotification::class);
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    /**
     * Applications that are actively being processed (not terminal, not draft).
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->whereIn('status', [
            ApplicationStatus::Submitted->value,
            ApplicationStatus::InProgress->value,
            ApplicationStatus::AwaitingCitizen->value,
            ApplicationStatus::UnderReview->value,
        ]);
    }

    /**
     * Applications past their due date that are not yet in a terminal state.
     */
    public function scopeOverdue(Builder $query): Builder
    {
        $terminalStatuses = array_map(
            fn (ApplicationStatus $s) => $s->value,
            array_filter(ApplicationStatus::cases(), fn ($s) => $s->isTerminal())
        );

        return $query
            ->whereNotNull('due_at')
            ->where('due_at', '<', now())
            ->whereNotIn('status', $terminalStatuses);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Generate a candidate reference number in the format GS-YYYYMMDD-NNNNN.
     * The sequence resets daily. Called by ApplicationObserver on creating.
     */
    public function generateReferenceNo(): string
    {
        $date  = now()->format('Ymd');
        $count = static::whereDate('created_at', today())->count() + 1;

        return 'GS-' . $date . '-' . str_pad((string) $count, 5, '0', STR_PAD_LEFT);
    }

    /**
     * Whether this application is past its due date.
     */
    public function isOverdue(): bool
    {
        return $this->due_at !== null
            && $this->due_at->isPast()
            && ! $this->status->isTerminal();
    }
}
