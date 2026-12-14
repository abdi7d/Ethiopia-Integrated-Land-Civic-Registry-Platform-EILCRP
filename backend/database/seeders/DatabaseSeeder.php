<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database for production & CI/CD.
     *
     * Run a full clean fresh seed:
     *   php artisan migrate:fresh --seed
     *
     * Creates:
     *   - Admin user + roles & permissions
     *   - Dynamic System Configuration (Jurisdiction Types, Boundary Types, Property Categories, Property Types, Dynamic Fields, Membership Rules)
     *   - Reusable Document Library & E-Service Catalogs
     *
     * NOTE: Roads, blocks, and properties/persons are not seeded by default.
     * Development jurisdictions and Enterprise samples are seeded in local/testing environments.
     */
    public function run(): void
    {
        // Guard: never re-seed if the database already has users/config
        if (\App\Models\User::exists()) {
            $this->command->info('Database already seeded — skipping. Use migrate:fresh --seed to reseed.');
            if (app()->environment(['local', 'testing'])) {
                $this->call(JurisdictionTypeSeeder::class);
                $this->call(EthiopiaJurisdictionSeeder::class);
                $this->call(EnterpriseModuleSeeder::class);
            }
            return;
        }

        $this->call([
            AdminSeeder::class,                   // Creates default superadmin user (admin@gelan.gov.et)
            RolePermissionSeeder::class,           // Creates roles and assigns superadmin
            JurisdictionTypeSeeder::class,         // Dynamic jurisdiction types & hierarchy rules
            BoundaryTypeSeeder::class,             // Dynamic boundary landmark types & legal statuses
            PropertyCategorySeeder::class,         // 9 top-level national property classifications
            PropertyTypeSeeder::class,             // Property types per category
            PropertyTypeFieldSeeder::class,        // Dynamic field schemas
            PropertyTypeDefinitionSeeder::class,   // Property type definition specifications
            PropertyMembershipRulesSeeder::class, // Membership & resident linkage rules
            DocumentSeeder::class,                 // Reusable system document library
            ServiceCategorySeeder::class,          // E-Service Categories
            ServiceSeeder::class,                  // Core public E-Services & steps
        ]);

        if (app()->environment(['local', 'testing'])) {
            $this->call(EthiopiaJurisdictionSeeder::class);
            $this->call(EnterpriseModuleSeeder::class);
        }
    }
}
