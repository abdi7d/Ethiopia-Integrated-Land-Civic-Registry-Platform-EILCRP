<?php

use App\Models\Enterprise;
use App\Models\EnterprisePropertyAssociation;
use App\Models\EnterpriseRepresentative;
use App\Models\EnterpriseVerification;
use App\Models\Jurisdiction;
use App\Models\Property;
use Database\Seeders\EnterpriseModuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('seeds realistic enterprise workflow records idempotently using existing jurisdictions', function () {
    $jurisdiction = Jurisdiction::factory()->create();
    $property = Property::factory()->create([
        'property_number' => 1001,
        'jurisdiction_public_id' => $jurisdiction->getAttribute('public_id'),
        'jurisdiction_snapshot' => [
            'jurisdiction_public_id' => $jurisdiction->getAttribute('public_id'),
            'jurisdiction_name_at_registration' => $jurisdiction->getAttribute('name'),
            'captured_at' => now()->toIso8601String(),
        ],
    ]);
    $seeder = app(EnterpriseModuleSeeder::class);

    $seeder->run();
    $seeder->run();

    $enterprises = Enterprise::query()
        ->where('registration_authority', 'Development Sample Registrar')
        ->get();
    $jurisdictionPublicIds = Jurisdiction::withoutGlobalScopes()
        ->published()
        ->pluck('public_id')
        ->all();

    expect($enterprises)->toHaveCount(3)
        ->and($enterprises->pluck('status')->sort()->values()->all())
        ->toBe(['draft', 'pending_verification', 'rejected'])
        ->and($enterprises->every(fn (Enterprise $enterprise) => \in_array($enterprise->getAttribute('jurisdiction_public_id'), $jurisdictionPublicIds, true)))
        ->toBeTrue()
        ->and(EnterpriseRepresentative::query()->count())->toBe(3)
        ->and(EnterpriseVerification::query()->count())->toBe(2)
        ->and(EnterprisePropertyAssociation::query()->count())->toBe(1);

    expect($enterprises->firstWhere('status', 'pending_verification')
        ->verifications()->first()->status)->toBe('pending')
        ->and($enterprises->firstWhere('status', 'rejected')
            ->verifications()->first()->status)->toBe('rejected')
        ->and(EnterprisePropertyAssociation::query()->first()->getAttribute('property_id'))->toBe($property->getKey())
        ->and(EnterprisePropertyAssociation::query()->first()->getAttribute('relationship_type'))->toBe('lease');
});

it('does not create or alter jurisdiction data when no published jurisdiction exists', function () {
    app(EnterpriseModuleSeeder::class)->run();

    expect(Jurisdiction::query()->count())->toBe(0)
        ->and(Enterprise::query()->count())->toBe(0)
        ->and(EnterpriseRepresentative::query()->count())->toBe(0)
        ->and(EnterpriseVerification::query()->count())->toBe(0);
});
