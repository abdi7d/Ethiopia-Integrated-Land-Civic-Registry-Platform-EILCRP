<?php

namespace App\Observers;

use App\Models\Property;
use App\Models\PropertyUnit;

class PropertyUnitObserver
{
    /**
     * Handle the Property "created" event.
     */
    public function created(Property $property): void
    {
        // Check if the property type indicates it is NOT multi-unit 
        // (This logic might need adjustment based on your exact business rules for 'is_multi_unit')
        // For now, we assume if it's not explicitly multi-unit, we create a 'Main' unit.
        
        // Assuming we add an 'is_multi_unit' flag to Property or PropertyType soon.
        // For now, we auto-create 'Main' for all properties if they don't have units.
        if ($property->units()->count() === 0) {
            PropertyUnit::create([
                'property_id' => $property->id,
                'unit_number' => 'Main',
                'unit_type'   => 'residential',
                'status'      => 'available',
            ]);
        }
    }
}
