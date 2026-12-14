<?php

namespace Database\Seeders;

use App\Models\PropertyType;
use App\Models\PropertyTypeDefinition;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PropertyTypeDefinitionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Fetch all current property types with their categories
        $propertyTypes = PropertyType::with('category')->get();

        foreach ($propertyTypes as $type) {
            $categoryCode = $type->category->code ?? 'residential';
            
            // Map category code to enum ['residential', 'institutional']
            $definitionCategory = ($categoryCode === 'residential') ? 'residential' : 'institutional';

            // Determine appropriate dashboard route
            $dashboardRoute = '/la/property-portal/institutional'; // Default fallback
            
            if ($categoryCode === 'residential') {
                $dashboardRoute = '/la/property-portal/residential';
            } elseif ($categoryCode === 'educational') {
                $dashboardRoute = '/la/property-portal/educational';
            } elseif ($categoryCode === 'commercial') {
                $dashboardRoute = '/la/property-portal/commercial';
            } elseif ($categoryCode === 'industrial') {
                $dashboardRoute = '/la/property-portal/industrial';
            }

            // Create or update the property type definition with the SAME ID as the property type
            PropertyTypeDefinition::updateOrCreate(
                ['id' => $type->id],
                [
                    'code'            => $type->code,
                    'name'            => $type->name,
                    'category'        => $definitionCategory,
                    'field_schema'    => null, // Can be populated dynamically later
                    'dashboard_route' => $dashboardRoute,
                ]
            );
        }

        $this->command->info('✅ Property type definitions mapped successfully matching property types IDs.');
    }
}
