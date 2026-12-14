<?php
/**
 * Script to update existing DigitalIdentity records with proper digital_id_type.
 *
 * Usage: php artisan db:seed --class=UpdateDigitalIdTypes (or directly php update_di_types.php)
 */
require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\DigitalIdentity;
use App\Models\Property;
use App\Models\PropertyType;

$updated = 0;
$skipped = 0;

DigitalIdentity::chunk(100, function ($identities) use (&$updated, &$skipped) {
    foreach ($identities as $identity) {
        if (!empty($identity->digital_id_type)) {
            $skipped++;
            continue;
        }
        // Resolve property via residency record -> property -> type
        $residency = $identity->residencyRecord;
        if (!$residency) {
            $skipped++;
            continue;
        }
        $property = $residency->property;
        if (!$property) {
            $skipped++;
            continue;
        }
        $categoryCode = optional($property->propertyType)->category->code ?? 'residential';
        $type = ($categoryCode === 'residential') ? 'owner_residential' : 'owner_institutional';
        $identity->digital_id_type = $type;
        $identity->save();
        $updated++;
    }
});

echo "DigitalIdentity types updated: $updated, skipped: $skipped\n";
?>
