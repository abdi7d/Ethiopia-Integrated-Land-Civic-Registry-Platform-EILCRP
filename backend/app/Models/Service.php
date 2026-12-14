<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
class Service extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'summary',
        'description',
        'days_min',
        'days_max',
        'fee',
        'version',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'fee'       => 'decimal:2',
        'days_min'  => 'integer',
        'days_max'  => 'integer',
        'version'   => 'integer',
    ];

    /**
     * Lifecycle hooks — slug generation, immutability, versioning, soft-delete collision fix.
     */
    protected static function booted(): void
    {
        static::creating(function (Service $service) {
            // Auto-generate unique, collision-safe slug from name
            if (empty($service->slug)) {
                $slug         = \Illuminate\Support\Str::slug($service->name);
                $originalSlug = $slug;
                $count        = 1;

                while (static::withTrashed()->where('slug', $slug)->exists()) {
                    $slug = "{$originalSlug}-{$count}";
                    $count++;
                }

                $service->slug = $slug;
            }
        });

        static::updating(function (Service $service) {
            // Slug immutability — once set, never change (prevents broken URLs)
            if ($service->isDirty('slug')) {
                $service->slug = $service->getOriginal('slug');
            }

            // Auto-increment version on any meaningful field change
            $versionedFields = ['name', 'summary', 'description', 'days_min', 'days_max', 'fee', 'category_id'];
            if ($service->isDirty($versionedFields)) {
                $service->version = $service->getOriginal('version') + 1;
            }
        });

        static::deleted(function (Service $service) {
            // Free up slug and name for new records after soft-delete
            $service->slug = $service->slug . '-deleted-' . now()->timestamp;
            $service->saveQuietly();
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'category_id');
    }

    public function steps(): HasMany
    {
        return $this->hasMany(ServiceStep::class)->orderBy('step_order');
    }

    public function intakeFields(): HasMany
    {
        return $this->hasMany(ServiceIntakeField::class)->orderBy('sort_order');
    }
}
