<?php

use App\Models\Jurisdiction;
use App\Models\JurisdictionProfile;
use Database\Seeders\EthiopiaJurisdictionSeeder;
use Database\Seeders\JurisdictionTypeSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
uses(RefreshDatabase::class);

it('imports the attributed hierarchy through woreda and is safe to rerun', function () {
    app(JurisdictionTypeSeeder::class)->run();

    $existingRoot = Jurisdiction::factory()->create([
        'name' => 'Ethiopia',
        'type' => 'country',
        'code' => 'ET',
        'parent_id' => null,
        'is_active' => true,
        'lifecycle_status' => 'published',
    ]);
    $rootPublicId = $existingRoot->getAttribute('public_id');
    $seeder = app(EthiopiaJurisdictionSeeder::class);

    $seeder->run();
    $seeder->run();

    $root = Jurisdiction::withoutGlobalScopes()->where('code', 'ET')->firstOrFail();
    $region = Jurisdiction::withoutGlobalScopes()->where('code', 'ET01')->firstOrFail();
    $zone = Jurisdiction::withoutGlobalScopes()->where('code', 'ET0101')->firstOrFail();
    $woreda = Jurisdiction::withoutGlobalScopes()->where('code', 'ET010101')->firstOrFail();
    $addisAbaba = Jurisdiction::withoutGlobalScopes()->where('code', 'ET14')->firstOrFail();
    $addisCity = Jurisdiction::withoutGlobalScopes()->where('code', 'ET1401')->firstOrFail();
    $addisSubCity = Jurisdiction::withoutGlobalScopes()->where('code', 'ET140101')->firstOrFail();
    $contested = Jurisdiction::withoutGlobalScopes()->where('code', 'ET99')->firstOrFail();

    expect(Jurisdiction::withoutGlobalScopes()->count())->toBe(1271)
        ->and(JurisdictionProfile::withTrashed()->count())->toBe(1271)
        ->and(Jurisdiction::withoutGlobalScopes()->published()->count())->toBe(1249)
        ->and($root->getAttribute('public_id'))->toBe($rootPublicId)
        ->and($region->getAttribute('type'))->toBe('region')
        ->and((int) $region->getAttribute('parent_id'))->toBe((int) $root->getKey())
        ->and($zone->getAttribute('type'))->toBe('zone')
        ->and((int) $zone->getAttribute('parent_id'))->toBe((int) $region->getKey())
        ->and($woreda->getAttribute('type'))->toBe('woreda')
        ->and((int) $woreda->getAttribute('parent_id'))->toBe((int) $zone->getKey())
        ->and($addisAbaba->getAttribute('type'))->toBe('chartered_city')
        ->and($addisCity->getAttribute('type'))->toBe('city')
        ->and($addisSubCity->getAttribute('type'))->toBe('sub_city')
        ->and($contested->getAttribute('lifecycle_status'))->toBe('draft')
        ->and($contested->getAttribute('is_active'))->toBeFalse()
        ->and(Jurisdiction::withoutGlobalScopes()->where('code', 'like', 'ET99%')->count())->toBe(22);
});

it('requires the project jurisdiction type definitions before importing', function () {
    expect(fn () => app(EthiopiaJurisdictionSeeder::class)->run())
        ->toThrow(RuntimeException::class, "Active jurisdiction type 'country' is missing");

    expect(Jurisdiction::withoutGlobalScopes()->count())->toBe(0);
});

it('refuses to overwrite a conflicting existing jurisdiction and leaves the hierarchy unchanged', function () {
    app(JurisdictionTypeSeeder::class)->run();

    Jurisdiction::factory()->create([
        'name' => 'Custom country name',
        'type' => 'country',
        'code' => 'ET',
        'parent_id' => null,
        'is_active' => true,
        'lifecycle_status' => 'published',
    ]);

    expect(fn () => app(EthiopiaJurisdictionSeeder::class)->run())
        ->toThrow(RuntimeException::class, "Existing jurisdiction 'ET' differs from the source snapshot");

    expect(Jurisdiction::withoutGlobalScopes()->count())->toBe(1);
});
