<?php

namespace App\Models;

use App\Enums\ApplicationStepStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApplicationStep extends Model
{
    use HasFactory;

    protected $fillable = [
        'application_id',
        'service_step_id',
        'status',
        'completed_by',
        'officer_note',
        'completed_at',
    ];

    protected $casts = [
        'status'       => ApplicationStepStatus::class,
        'completed_at' => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function serviceStep(): BelongsTo
    {
        return $this->belongsTo(ServiceStep::class, 'service_step_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ApplicationDocument::class, 'application_step_id');
    }

    public function completedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeForStep(Builder $query, ServiceStep $step): Builder
    {
        return $query->where('service_step_id', $step->id);
    }
}
