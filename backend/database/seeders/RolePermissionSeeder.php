<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Create roles idempotently
        Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'user',       'guard_name' => 'web']);

        // Assign superadmin role to the admin user
        $admin = User::where('email', 'admin@gelan.gov.et')->first();

        if (!$admin) {
            throw new \RuntimeException(
                'Admin user (admin@gelan.gov.et) not found. Run AdminSeeder before RolePermissionSeeder.'
            );
        }

        $admin->syncRoles(['superadmin']);
    }
}
