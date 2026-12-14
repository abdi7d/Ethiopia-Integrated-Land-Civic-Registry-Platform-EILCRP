<?php

namespace Database\Seeders;

use App\Models\Document;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceStep;
use Illuminate\Database\Seeder;

class ServiceSeeder extends Seeder
{
    public function run(): void
    {
        // Get categories
        $businessCat = ServiceCategory::where('name', 'Business & Economy')->first();
        $civilCat = ServiceCategory::where('name', 'Civil Registry')->first();
        $landCat = ServiceCategory::where('name', 'Land & Construction')->first();
        $utilitiesCat = ServiceCategory::where('name', 'Utilities & Billing')->first();
        $transportCat = ServiceCategory::where('name', 'Transport')->first();
        $employmentCat = ServiceCategory::where('name', 'Employment')->first();
        $landMgmtCat = ServiceCategory::where('name', 'Land Management')->first();

        // Get documents
        $nationalId = Document::where('code', 'NATIONAL_ID')->first();
        $landTitle = Document::where('code', 'LAND_TITLE')->first();
        $birthCert = Document::where('code', 'BIRTH_CERT')->first();
        $taxClear = Document::where('code', 'TAX_CLEARANCE')->first();
        $sitePlan = Document::where('code', 'SITE_PLAN')->first();
        $businessReg = Document::where('code', 'BUSINESS_REG')->first();
        $passport = Document::where('code', 'PASSPORT')->first();

        // ─── Business & Economy Services ──────────────────────────────────────
        if ($businessCat) {
            $this->createService($businessCat, [
                'name' => 'Trade License',
                'summary' => 'Apply for a new or renewal of trade license for your business.',
                'description' => 'This service enables businesses to obtain or renew trade license issued by Gelan Subcity Administration. A trade license is mandatory for all business operations.',
                'days_min' => 3,
                'days_max' => 5,
                'fee' => 500.00,
            ], [
                ['title' => 'Application Submission', 'type' => 'submission', 'office' => 'Revenue Office', 'docs' => [$nationalId, $businessReg]],
                ['title' => 'Payment', 'type' => 'payment', 'office' => 'Cashier Office', 'docs' => []],
                ['title' => 'Approval & License Issuance', 'type' => 'collection', 'office' => 'Revenue Office', 'docs' => [$nationalId]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Birth Certificate',
                'summary' => 'Apply for a replacement birth certificate.',
                'description' => 'Obtain a certified copy of birth certificate from the Civil Status Office. Required for school enrollment, passport applications, and other official purposes.',
                'days_min' => 1,
                'days_max' => 2,
                'fee' => 50.00,
            ], [
                ['title' => 'Submit Application', 'type' => 'submission', 'office' => 'Civil Status Office', 'docs' => [$nationalId]],
                ['title' => 'Collect Certificate', 'type' => 'collection', 'office' => 'Civil Status Office', 'docs' => [$nationalId]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Land Holding Certificate',
                'summary' => 'Apply for land holding certificate.',
                'description' => 'This service allows citizens to obtain a land holding certificate for their property. The certificate is required for land transactions and construction permits.',
                'days_min' => 4,
                'days_max' => 7,
                'fee' => 100.00,
            ], [
                ['title' => 'Submit Application', 'type' => 'submission', 'office' => 'Land Administration', 'docs' => [$nationalId, $sitePlan]],
                ['title' => 'Site Inspection', 'type' => 'inspection', 'office' => 'Survey Department', 'docs' => []],
                ['title' => 'Collect Certificate', 'type' => 'collection', 'office' => 'Land Administration', 'docs' => [$nationalId]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Pay Water Bill',
                'summary' => 'Pay your monthly water utility bill online.',
                'description' => 'Convenient online payment for water utility services. Instant confirmation and receipt generation.',
                'days_min' => 0,
                'days_max' => 0,
                'fee' => 0.00,
            ], [
                ['title' => 'Online Payment', 'type' => 'payment', 'office' => 'Online Portal', 'docs' => []],
            ]);

            $this->createService($businessCat, [
                'name' => 'Vehicle Registration',
                'summary' => 'Register a new vehicle or renew vehicle documents.',
                'description' => 'Register your new vehicle with the Transport Authority. Required for all motor vehicles operating in Gelan Subcity.',
                'days_min' => 3,
                'days_max' => 7,
                'fee' => 1000.00,
            ], [
                ['title' => 'Submit Documents', 'type' => 'submission', 'office' => 'Transport Office', 'docs' => [$nationalId, $taxClear]],
                ['title' => 'Vehicle Inspection', 'type' => 'inspection', 'office' => 'Inspection Center', 'docs' => []],
                ['title' => 'Payment', 'type' => 'payment', 'office' => 'Cashier', 'docs' => []],
                ['title' => 'Collect Registration', 'type' => 'collection', 'office' => 'Transport Office', 'docs' => [$nationalId]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Employment Permit',
                'summary' => 'Apply for employment permit for foreign workers.',
                'description' => 'Businesses can apply for employment permits for foreign nationals. Required for all non-Ethiopian employees.',
                'days_min' => 5,
                'days_max' => 10,
                'fee' => 800.00,
            ], [
                ['title' => 'Submit Application', 'type' => 'submission', 'office' => 'Labor Office', 'docs' => [$passport, $businessReg]],
                ['title' => 'Review & Approval', 'type' => 'review', 'office' => 'Labor Office', 'docs' => []],
                ['title' => 'Collect Permit', 'type' => 'collection', 'office' => 'Labor Office', 'docs' => [$passport]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Business Registration',
                'summary' => 'Register your new business in Gelan Subcity.',
                'description' => 'Complete business registration process for sole proprietorships, partnerships, and private limited companies.',
                'days_min' => 2,
                'days_max' => 3,
                'fee' => 500.00,
            ], [
                ['title' => 'Submit Application', 'type' => 'submission', 'office' => 'Trade & Industry Office', 'docs' => [$nationalId, $taxClear]],
                ['title' => 'Collect Certificate', 'type' => 'collection', 'office' => 'Trade & Industry Office', 'docs' => [$nationalId]],
            ]);

            $this->createService($businessCat, [
                'name' => 'Building Permit',
                'summary' => 'Apply for construction or building permit.',
                'description' => 'Required for all construction activities including new buildings, renovations, and extensions.',
                'days_min' => 7,
                'days_max' => 14,
                'fee' => 1000.00,
            ], [
                ['title' => 'Submit Plans', 'type' => 'submission', 'office' => 'Construction Office', 'docs' => [$nationalId, $landTitle, $sitePlan]],
                ['title' => 'Plan Review', 'type' => 'review', 'office' => 'Construction Office', 'docs' => []],
                ['title' => 'Site Inspection', 'type' => 'inspection', 'office' => 'Inspection Office', 'docs' => []],
                ['title' => 'Approval & Permit', 'type' => 'approval', 'office' => 'Construction Office', 'docs' => []],
                ['title' => 'Collect Permit', 'type' => 'collection', 'office' => 'Construction Office', 'docs' => [$nationalId]],
            ]);
        }

        // ─── Land Management Services ─────────────────────────────────────────
        if ($landMgmtCat) {
            $service = Service::updateOrCreate(
                ['name' => 'Land Title Transfer'],
                [
                    'category_id' => $landMgmtCat->id,
                    'summary'     => 'Transfer ownership of a land parcel to a new owner.',
                    'description' => 'This service allows citizens to officially transfer land title from one owner to another through the Land Administration Authority. The process involves document verification, site inspection, and title issuance.',
                    'days_min'    => 14,
                    'days_max'    => 30,
                    'fee'         => 500.00,
                    'is_active'   => true,
                ]
            );

            $step1 = ServiceStep::updateOrCreate(
                ['service_id' => $service->id, 'step_order' => 1],
                [
                    'title'           => 'Submit Application',
                    'instructions'    => 'Visit the Land Administration office and submit the completed application form along with all required documents.',
                    'step_type'       => 'submission',
                    'office_name'     => 'Land Administration Authority',
                    'office_location' => 'Main Government Complex, Floor 2',
                    'office_contacts' => ['phone' => '+251-11-000-0001', 'email' => 'land@gov.et'],
                    'is_optional'     => false,
                ]
            );

            $step2 = ServiceStep::updateOrCreate(
                ['service_id' => $service->id, 'step_order' => 2],
                [
                    'title'           => 'Pay Transfer Fee',
                    'instructions'    => 'Pay the land transfer fee at the cashier window. Keep your receipt — it is required for the next step.',
                    'step_type'       => 'payment',
                    'office_name'     => 'Land Administration Authority — Cashier',
                    'office_location' => 'Main Government Complex, Floor 1',
                    'office_contacts' => ['phone' => '+251-11-000-0002'],
                    'is_optional'     => false,
                ]
            );

            $step3 = ServiceStep::updateOrCreate(
                ['service_id' => $service->id, 'step_order' => 3],
                [
                    'title'           => 'Site Inspection',
                    'instructions'    => 'An inspector will visit the site to verify boundaries and confirm the land details match the submitted documents.',
                    'step_type'       => 'inspection',
                    'office_name'     => 'Survey & Inspection Department',
                    'office_location' => 'Main Government Complex, Floor 3',
                    'office_contacts' => ['phone' => '+251-11-000-0003'],
                    'is_optional'     => false,
                ]
            );

            $step4 = ServiceStep::updateOrCreate(
                ['service_id' => $service->id, 'step_order' => 4],
                [
                    'title'           => 'Collect New Title',
                    'instructions'    => 'Collect the new land title certificate from the office. Bring your payment receipt and national ID.',
                    'step_type'       => 'collection',
                    'office_name'     => 'Land Administration Authority',
                    'office_location' => 'Main Government Complex, Floor 2',
                    'office_contacts' => ['phone' => '+251-11-000-0001'],
                    'is_optional'     => false,
                ]
            );

            if ($nationalId && $landTitle && $taxClear && $sitePlan) {
                $step1->documents()->syncWithoutDetaching([
                    $nationalId->id => ['is_required' => true],
                    $landTitle->id  => ['is_required' => true],
                    $taxClear->id   => ['is_required' => true],
                    $sitePlan->id   => ['is_required' => false],
                ]);

                $step4->documents()->syncWithoutDetaching([
                    $nationalId->id => ['is_required' => true],
                ]);
            }
        }
    }

    private function createService($category, $data, $steps = [])
    {
        $service = Service::updateOrCreate(
            ['name' => $data['name']],
            [
                'category_id' => $category->id,
                'summary'     => $data['summary'],
                'description' => $data['description'],
                'days_min'    => $data['days_min'],
                'days_max'    => $data['days_max'],
                'fee'         => $data['fee'],
                'is_active'   => true,
            ]
        );

        foreach ($steps as $index => $stepData) {
            $step = ServiceStep::updateOrCreate(
                ['service_id' => $service->id, 'step_order' => $index + 1],
                [
                    'title'           => $stepData['title'],
                    'instructions'    => $stepData['instructions'] ?? 'Follow the instructions provided by the office.',
                    'step_type'       => $stepData['type'],
                    'office_name'     => $stepData['office'],
                    'office_location' => 'Gelan Subcity Administration',
                    'office_contacts' => ['phone' => '+251-11-123-4567'],
                    'is_optional'     => false,
                ]
            );

            if (!empty($stepData['docs'])) {
                $docIds = [];
                foreach ($stepData['docs'] as $doc) {
                    if ($doc) {
                        $docIds[$doc->id] = ['is_required' => true];
                    }
                }
                $step->documents()->syncWithoutDetaching($docIds);
            }
        }

        return $service;
    }
}
