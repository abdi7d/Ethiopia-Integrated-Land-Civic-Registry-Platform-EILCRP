<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class AuditLog extends Model
{
    /**
     * Audit logs are IMMUTABLE — created_at only, no updated_at.
     * Any attempt to update a log row will throw a RuntimeException.
     */
    public $timestamps = false;

    const CREATED_AT = 'created_at';

    protected $fillable = [
        'user_id',
        'action',
        'model_type',
        'model_id',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
        'created_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        // Enforce immutability — audit rows must never be modified
        static::updating(function () {
            throw new \RuntimeException('Audit logs are immutable and cannot be updated.');
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    /** The user who performed the action. Null for system-generated actions. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The model that was affected — polymorphic. */
    public function auditable(): MorphTo
    {
        return $this->morphTo('model');
    }

    // ─── Factory method ───────────────────────────────────────────────────────

    /**
     * Create an audit log entry.
     * Use this instead of AuditLog::create() directly for a cleaner API.
     *
     * @param  string       $action     Dot-notation action: property.created, property.qr.generated
     * @param  Model        $model      The affected model instance
     * @param  array|null   $oldValues  Snapshot before change (null for creates)
     * @param  array|null   $newValues  Snapshot after change (null for deletes)
     */
    public static function record(
        string $action,
        Model $model,
        ?array $oldValues = null,
        ?array $newValues = null
    ): self {
        $userId = null;
        if (auth()->check() && auth()->user() instanceof \App\Models\User) {
            $userId = auth()->id();
        }

        return static::create([
            'user_id'    => $userId,
            'action'     => $action,
            'model_type' => get_class($model),
            'model_id'   => $model->getKey(),
            'old_values' => static::sanitizeValues($oldValues),
            'new_values' => static::sanitizeValues($newValues),
            'ip_address' => app()->runningInConsole() ? null : request()->ip(),
            'user_agent' => static::scrubString(
                app()->runningInConsole() ? 'cli' : (string) request()->userAgent()
            ),
        ]);
    }

    /**
     * Remove binary/non-UTF-8 fields that cannot be JSON-encoded.
     * Spatial geometry columns (WKB binary), nested relations, and large JSON blobs are excluded.
     */
    private static function sanitizeValues(?array $values, int $depth = 0): ?array
    {
        if ($values === null) {
            return null;
        }

        if ($depth > 4) {
            return ['_truncated' => 'nested data omitted'];
        }

        $skipKeys = [
            'jurisdiction_geometry', 'jurisdiction_centroid',
            'block_geometry', 'block_centroid',
            'road_geometry',
            'property_location',
            'boundary_geojson',
            'dynamic_data',
            'metadata',
            'portal_password',
            'password', 'remember_token',
        ];

        // Eloquent relations — never audit nested models (may carry spatial binary columns)
        $skipRelations = [
            'parent', 'children', 'descendants', 'profile', 'jurisdiction', 'block',
            'blocks', 'properties', 'road', 'roads', 'roads_via', 'users', 'type_model',
            'auditable', 'user',
        ];

        $sanitized = [];

        foreach ($values as $key => $value) {
            if (in_array($key, $skipKeys, true) || in_array($key, $skipRelations, true)) {
                continue;
            }

            $sanitized[$key] = static::sanitizeValue($value, $depth);
        }

        return $sanitized;
    }

    /** @return mixed */
    private static function sanitizeValue(mixed $value, int $depth): mixed
    {
        if ($value === null || is_bool($value) || is_int($value) || is_float($value)) {
            return $value;
        }

        if (is_string($value)) {
            // Drop raw binary (e.g. MySQL WKB geometry leaked into attributes)
            if (! mb_check_encoding($value, 'UTF-8')) {
                return '[binary omitted]';
            }

            return static::scrubString($value);
        }

        if (is_array($value)) {
            return static::sanitizeValues($value, $depth + 1) ?? [];
        }

        if (is_object($value)) {
            if ($value instanceof Model) {
                return static::sanitizeValues($value->attributesToArray(), $depth + 1);
            }
            if ($value instanceof \JsonSerializable) {
                return static::sanitizeValue($value->jsonSerialize(), $depth);
            }
            if ($value instanceof \DateTimeInterface) {
                return $value->format('c');
            }

            return '[object omitted]';
        }

        return $value;
    }

    private static function scrubString(string $value): string
    {
        if ($value === '') {
            return $value;
        }

        if (mb_check_encoding($value, 'UTF-8')) {
            return $value;
        }

        $clean = @iconv('UTF-8', 'UTF-8//IGNORE', $value);

        return ($clean !== false && $clean !== '') ? $clean : '[invalid utf-8 omitted]';
    }
}
