<?php

namespace Database\Seeders;

use App\Models\Document;
use Illuminate\Database\Seeder;

class DocumentSeeder extends Seeder
{
    /**
     * Seed a base library of common documents.
     * These are reusable across any service step.
     */
    public function run(): void
    {
        $documents = [
            [
                'name'               => 'National ID Card',
                'code'               => 'NATIONAL_ID',
                'issuing_authority'  => 'Ministry of Interior',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 2048,
                'allowed_file_types' => ['pdf', 'jpg', 'jpeg', 'png'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Land Title Certificate',
                'code'               => 'LAND_TITLE',
                'issuing_authority'  => 'Land Administration Authority',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 5120,
                'allowed_file_types' => ['pdf'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Birth Certificate',
                'code'               => 'BIRTH_CERT',
                'issuing_authority'  => 'Civil Status Office',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 2048,
                'allowed_file_types' => ['pdf', 'jpg', 'jpeg', 'png'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Tax Clearance Certificate',
                'code'               => 'TAX_CLEARANCE',
                'issuing_authority'  => 'Revenue Authority',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 2048,
                'allowed_file_types' => ['pdf'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Site Plan / Survey Map',
                'code'               => 'SITE_PLAN',
                'issuing_authority'  => 'Survey Department',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 10240,
                'allowed_file_types' => ['pdf', 'jpg', 'jpeg', 'png'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Business Registration Certificate',
                'code'               => 'BUSINESS_REG',
                'issuing_authority'  => 'Trade & Industry Office',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 2048,
                'allowed_file_types' => ['pdf'],
                'is_active'          => true,
            ],
            [
                'name'               => 'Passport',
                'code'               => 'PASSPORT',
                'issuing_authority'  => 'Immigration Department',
                'is_uploadable'      => true,
                'max_file_size_kb'   => 2048,
                'allowed_file_types' => ['pdf', 'jpg', 'jpeg', 'png'],
                'is_active'          => true,
            ],
        ];

        foreach ($documents as $doc) {
            Document::updateOrCreate(
                ['code' => $doc['code']],
                $doc
            );
        }
    }
}
