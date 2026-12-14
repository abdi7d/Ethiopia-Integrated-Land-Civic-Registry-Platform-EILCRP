<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'type',
        'group',
        'label',
        'description',
    ];

    /**
     * Get a setting value by key.
     */
    public static function get(string $key, $default = null)
    {
        return \Illuminate\Support\Facades\Cache::remember("sys_setting_{$key}", 3600, function () use ($key, $default) {
            $setting = self::where('key', $key)->first();
            if (!$setting) return $default;

            return self::castValue($setting->value, $setting->type);
        });
    }

    /**
     * Set a setting value by key.
     */
    public static function set(string $key, $value, string $type = 'string', string $group = 'general')
    {
        \Illuminate\Support\Facades\Cache::forget("sys_setting_{$key}");
        return self::updateOrCreate(
            ['key' => $key],
            [
                'value' => self::serializeValue($value, $type),
                'type' => $type,
                'group' => $group,
            ]
        );
    }

    protected static function castValue($value, string $type)
    {
        if ($value === null) return null;

        switch ($type) {
            case 'integer': return (int) $value;
            case 'boolean': return filter_var($value, FILTER_VALIDATE_BOOLEAN);
            case 'json': return json_decode($value, true);
            default: return $value;
        }
    }

    protected static function serializeValue($value, string $type)
    {
        if ($value === null) return null;

        switch ($type) {
            case 'json': return json_encode($value);
            case 'boolean': return $value ? '1' : '0';
            default: return (string) $value;
        }
    }
}
