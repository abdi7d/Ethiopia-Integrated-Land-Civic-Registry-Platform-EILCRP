<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class ServiceCategory extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'slug', // Fillable for system logic, but guarded in requests
        'icon',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    /**
     * Elite Logic: System-generated Slugs & Lifecycle management
     */
    protected static function booted()
    {
        static::creating(function ($category) {
            // 1. Generate unique, collision-safe slug
            if (empty($category->slug)) {
                $slug = \Illuminate\Support\Str::slug($category->name);
                $originalSlug = $slug;
                $count = 1;

                while (static::where('slug', $slug)->exists()) {
                    $slug = "{$originalSlug}-{$count}";
                    $count++;
                }

                $category->slug = $slug;
            }
        });

        static::updating(function ($category) {
            // 2. Slug Immutability (Elite Rule)
            // Once a slug is set, we don't change it to prevent broken URLs
            if ($category->isDirty('slug')) {
                $category->slug = $category->getOriginal('slug');
            }
        });

        static::deleted(function ($category) {
            // 3. Soft-Delete Collision Fix
            // Append timestamp to free up the name/slug for new records
            $category->slug = $category->slug . '-deleted-' . now()->timestamp;
            $category->save();
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function services(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Service::class, 'category_id');
    }
}
