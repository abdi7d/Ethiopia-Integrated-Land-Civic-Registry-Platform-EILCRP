<?php

namespace Database\Seeders;

use App\Models\BoundaryLandmarkType;
use App\Models\BoundaryLegalStatus;
use Illuminate\Database\Seeder;

class BoundaryTypeSeeder extends Seeder
{
    public function run(): void
    {
        $landmarkTypes = [
            ['code' => 'river', 'name' => 'River / Natural Waterway (Wonz)', 'icon' => 'Waves'],
            ['code' => 'highway', 'name' => 'Major Highway / Road Axis', 'icon' => 'Route'],
            ['code' => 'pillars', 'name' => 'Surveyed Cadastral Pillars / Coordinates', 'icon' => 'MapPin'],
            ['code' => 'ridge', 'name' => 'Topographic Ridge / Natural Feature', 'icon' => 'Mountain'],
            ['code' => 'decree', 'name' => 'Joint Inter-Jurisdictional Legal Decree', 'icon' => 'FileText'],
            ['code' => 'parcel_wall', 'name' => 'Property Parcel Edge / Wall', 'icon' => 'Square'],
            ['code' => 'railway', 'name' => 'Railway Line Right-of-Way', 'icon' => 'Train'],
            ['code' => 'canal', 'name' => 'Canal / Irrigation Ditch', 'icon' => 'Droplets'],
            ['code' => 'forest', 'name' => 'Forest / Protected Nature Reserve', 'icon' => 'Trees'],
        ];

        foreach ($landmarkTypes as $type) {
            BoundaryLandmarkType::updateOrCreate(['code' => $type['code']], $type);
        }

        $legalStatuses = [
            ['code' => 'demarcated', 'name' => 'Demarcated & Cadastrally Verified', 'color' => '#16a34a'],
            ['code' => 'provisional', 'name' => 'Provisional Administrative Agreement', 'color' => '#ca8a04'],
            ['code' => 'joint_review', 'name' => 'Joint Inter-Municipal Review (Addis/Sheger/Oromia)', 'color' => '#2563eb'],
            ['code' => 'under_survey', 'name' => 'Under Survey / Pending Demarcation', 'color' => '#9333ea'],
        ];

        foreach ($legalStatuses as $status) {
            BoundaryLegalStatus::updateOrCreate(['code' => $status['code']], $status);
        }
    }
}
