<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PropertyTypeDefinition extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'code',
        'name',
        'category',
        'field_schema',
        'allowed_roles',
        'dashboard_route',
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'field_schema'   => 'array', // JSON schema for dynamic fields
        'allowed_roles'  => 'array', // roles allowed to use this type
    ];

    /**
     * Get the properties that belong to this type.
     */
    public function properties()
    {
        return $this->hasMany(Property::class, 'property_type_id');
    }

    /**
     * Get the allowed roles for this type definition.
     */
    public function roles(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(\Spatie\Permission\Models\Role::class, 'property_type_definition_role', 'property_type_definition_id', 'role_id');
    }
}
