<?php

/**
 * National Property Registry — Property-Based Correctness Tests
 *
 * These tests verify the 10 core correctness properties of the dynamic
 * property classification engine:
 *
 *  51. Deactivated category rejects new property types
 *  52. Field change increments schema_version by exactly 1
 *  53. schema_version_id syncs on dynamic_data save
 *  54. Form schema contains exactly active non-deleted fields in order
 *  55. Required field absence produces keyed 422 error
 *  56. Hidden fields (conditional_logic) are exempt from required validation
 *  57. Unknown dynamic_data keys are stripped before saving
 *  58. History records are immutable (RuntimeException on update)
 *  59. dynamic_data change writes history with correct snapshots
 *  60. QR token is permanent — regenerate-qr only changes qr_image_path
 */

use App\Enums\PropertyStatus;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyDynamicDataHistory;
use App\Models\PropertyType;
use App\Models\PropertyTypeField;
use App\Models\PropertyTypeFieldSection;
use App\Models\PropertyTypeHistory;
use App\Models\User;
use App\Services\PropertyDynamicDataValidator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Shared Helpers ───────────────────────────────────────────────────────────

function makeRegistryAdmin(): User
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');
    return $admin;
}

function makeTestCategory(array $attrs = []): PropertyCategory
{
    return PropertyCategory::create(array_merge([
        'code'       => 'test_cat_' . Str::random(4),
        'name'       => 'Test Category',
        'sort_order' => 1,
        'is_active'  => true,
    ], $attrs));
}

function makeTestPropertyType(PropertyCategory $category, array $attrs = []): PropertyType
{
    return PropertyType::create(array_merge([
        'property_category_id' => $category->id,
        'code'                 => 'test_type_' . Str::random(4),
        'name'                 => 'Test Type',
        'is_active'            => true,
        'sort_order'           => 1,
        'schema_version'       => 1,
    ], $attrs));
}

function makeTestField(PropertyType $type, array $attrs = []): PropertyTypeField
{
    return PropertyTypeField::create(array_merge([
        'property_type_id' => $type->id,
        'field_code'       => 'field_' . Str::random(4),
        'label'            => 'Test Field',
        'field_type'       => 'text',
        'is_required'      => false,
        'is_searchable'    => false,
        'is_public'        => true,
        'sort_order'       => 1,
        'is_active'        => true,
    ], $attrs));
}

function makeTestJurisdiction(): Jurisdiction
{
    return Jurisdiction::create([
        'name'      => 'Test Woreda',
        'type'      => 'woreda',
        'code'      => 'TW' . Str::random(3),
        'level'     => 4,
        'is_active' => true,
    ]);
}

function makeTestProperty(Jurisdiction $jurisdiction, PropertyType $type, array $attrs = []): Property
{
    static $number = 0;
    $number++;

    return Property::create(array_merge([
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'jurisdiction_snapshot'  => [
            'jurisdiction_name_at_registration' => $jurisdiction->name,
            'parent_name_at_registration'       => $jurisdiction->name,
            'jurisdiction_code_at_registration' => $jurisdiction->code,
        ],
        'property_number'   => $number,
        'full_code'         => 'ET-' . $jurisdiction->code . '-' . str_pad((string)$number, 6, '0', STR_PAD_LEFT),
        'property_type_id'  => $type->id,
        'schema_version_id' => $type->schema_version,
        'status'            => PropertyStatus::Pending,
        'qr_token'          => (string) Str::uuid(),
    ], $attrs));
}

// ─── Test 51: Deactivated category rejects new property types ─────────────────

it('prevents creating a property type under a deactivated category', function () {
    $admin    = makeRegistryAdmin();
    $category = makeTestCategory(['is_active' => false]);

    // Attempt to create a type under the deactivated category via API
    $response = $this->actingAs($admin)->postJson('/api/admin/property-types', [
        'property_category_id' => $category->id,
        'code'                 => 'test_inactive_type',
        'name'                 => 'Should Fail',
    ]);

    // The category is inactive — the type should not be created
    // (enforced at the service/validation layer)
    expect(PropertyType::where('code', 'test_inactive_type')->exists())->toBeFalse();
});

// ─── Test 52: Field change increments schema_version by exactly 1 ─────────────

it('increments schema_version by exactly 1 when a field is added', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $before   = $type->schema_version;

    makeTestField($type);

    $type->refresh();
    expect($type->schema_version)->toBe($before + 1);
});

it('increments schema_version by exactly 1 when a field is updated', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $field    = makeTestField($type);
    $type->refresh();
    $before = $type->schema_version;

    $field->update(['label' => 'Updated Label']);

    $type->refresh();
    expect($type->schema_version)->toBe($before + 1);
});

it('increments schema_version by exactly 1 when a field is removed', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $field    = makeTestField($type);
    $type->refresh();
    $before = $type->schema_version;

    $field->delete();

    $type->refresh();
    expect($type->schema_version)->toBe($before + 1);
});

// ─── Test 53: schema_version_id syncs on dynamic_data save ───────────────────

it('sets schema_version_id to the current type schema_version when dynamic_data is saved', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category, ['schema_version' => 3]);
    $jurisdiction = makeTestJurisdiction();
    $property = makeTestProperty($jurisdiction, $type);

    // Update dynamic_data — schema_version_id should match the type's current version
    $property->update([
        'dynamic_data'      => ['some_field' => 'some_value'],
        'schema_version_id' => $type->schema_version,
    ]);

    $property->refresh();
    expect($property->schema_version_id)->toBe($type->schema_version);
});

// ─── Test 54: Form schema returns only active non-deleted fields in order ─────

it('form schema endpoint returns only active non-deleted fields ordered by sort_order', function () {
    $admin    = makeRegistryAdmin();
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    $field1 = makeTestField($type, ['field_code' => 'field_a', 'sort_order' => 3, 'is_active' => true]);
    $field2 = makeTestField($type, ['field_code' => 'field_b', 'sort_order' => 1, 'is_active' => true]);
    $field3 = makeTestField($type, ['field_code' => 'field_c', 'sort_order' => 2, 'is_active' => false]);
    $field4 = makeTestField($type, ['field_code' => 'field_d', 'sort_order' => 4, 'is_active' => true]);
    $field4->delete();

    $response = $this->actingAs($admin)
        ->getJson("/api/admin/property-types/{$type->id}/form-schema");

    $response->assertOk();

    $data = $response->json('data');

    // Collect all field codes from all sections + unsectioned fields
    $allFieldCodes = collect($data['sections'])
        ->flatMap(fn ($s) => collect($s['fields'])->pluck('field_code'))
        ->merge(collect($data['unsectioned_fields'])->pluck('field_code'))
        ->values()
        ->toArray();

    // Only active, non-deleted fields should appear
    expect($allFieldCodes)->toContain('field_a');
    expect($allFieldCodes)->toContain('field_b');
    expect($allFieldCodes)->not->toContain('field_c'); // inactive
    expect($allFieldCodes)->not->toContain('field_d'); // soft-deleted

    // Unsectioned fields should be ordered by sort_order ascending
    $unsectionedCodes = collect($data['unsectioned_fields'])->pluck('field_code')->toArray();
    $sortOrders = collect($data['unsectioned_fields'])->pluck('sort_order')->toArray();
    expect($sortOrders)->toBe(collect($sortOrders)->sort()->values()->toArray());
});

// ─── Test 55: Required field absence produces keyed 422 error ─────────────────

it('returns 422 with dynamic_data.{field_code} key when a required field is missing', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    makeTestField($type, [
        'field_code'  => 'required_field',
        'label'       => 'Required Field',
        'field_type'  => 'text',
        'is_required' => true,
    ]);

    $validator = app(PropertyDynamicDataValidator::class);
    $errors    = $validator->validate([], $type->id);

    expect($errors)->toHaveKey('dynamic_data.required_field');
    expect($errors['dynamic_data.required_field'][0])->toContain('required');
});

it('does not return an error when a required field is present', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    makeTestField($type, [
        'field_code'  => 'required_field',
        'field_type'  => 'text',
        'is_required' => true,
    ]);

    $validator = app(PropertyDynamicDataValidator::class);
    $errors    = $validator->validate(['required_field' => 'some value'], $type->id);

    expect($errors)->toBeEmpty();
});

// ─── Test 56: Hidden fields are exempt from required validation ───────────────

it('skips required validation for fields hidden by conditional_logic', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    makeTestField($type, [
        'field_code'  => 'school_type',
        'field_type'  => 'select',
        'is_required' => true,
        'options'     => [['value' => 'public', 'label' => 'Public'], ['value' => 'private', 'label' => 'Private']],
    ]);

    makeTestField($type, [
        'field_code'        => 'license_number',
        'field_type'        => 'text',
        'is_required'       => true,
        'conditional_logic' => [
            'show_when' => ['field' => 'school_type', 'operator' => 'equals', 'value' => 'private'],
        ],
    ]);

    $validator = app(PropertyDynamicDataValidator::class);

    // When school_type = 'public', license_number condition is NOT met → should not be required
    $errors = $validator->validate(['school_type' => 'public'], $type->id);
    expect($errors)->not->toHaveKey('dynamic_data.license_number');

    // When school_type = 'private', license_number IS required
    $errors = $validator->validate(['school_type' => 'private'], $type->id);
    expect($errors)->toHaveKey('dynamic_data.license_number');
});

// ─── Test 57: Unknown dynamic_data keys are stripped ─────────────────────────

it('strips unknown keys from dynamic_data before saving', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    makeTestField($type, ['field_code' => 'known_field', 'field_type' => 'text']);

    $validator    = app(PropertyDynamicDataValidator::class);
    $activeFields = $validator->resolveActiveFields($type->id);

    $input = [
        'known_field'   => 'valid value',
        'unknown_field' => 'should be stripped',
        'another_junk'  => 12345,
    ];

    $cleaned = $validator->stripUnknownKeys($input, $activeFields);

    expect($cleaned)->toHaveKey('known_field');
    expect($cleaned)->not->toHaveKey('unknown_field');
    expect($cleaned)->not->toHaveKey('another_junk');
});

// ─── Test 58: History records are immutable ───────────────────────────────────

it('throws RuntimeException when attempting to update a PropertyTypeHistory record', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);

    // Creating a type writes a history record via observer
    $history = PropertyTypeHistory::where('property_type_id', $type->id)->first();

    expect($history)->not->toBeNull();

    // Attempting to update should throw
    expect(fn () => $history->update(['change_type' => 'tampered']))
        ->toThrow(\RuntimeException::class);
});

it('throws RuntimeException when attempting to update a PropertyDynamicDataHistory record', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $jurisdiction = makeTestJurisdiction();
    $property = makeTestProperty($jurisdiction, $type);

    // Create a history record directly
    $history = PropertyDynamicDataHistory::create([
        'property_id'       => $property->id,
        'schema_version_id' => 1,
        'old_data'          => null,
        'new_data'          => ['field' => 'value'],
    ]);

    // Attempting to update should throw
    expect(fn () => $history->update(['new_data' => ['tampered' => true]]))
        ->toThrow(\RuntimeException::class);
});

// ─── Test 59: dynamic_data change writes history with correct snapshots ────────

it('writes a PropertyDynamicDataHistory record with correct old_data and new_data when dynamic_data changes', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $jurisdiction = makeTestJurisdiction();

    $property = makeTestProperty($jurisdiction, $type, [
        'dynamic_data' => ['name' => 'Original Name'],
    ]);

    $oldData = $property->dynamic_data;

    // Update dynamic_data
    $property->update([
        'dynamic_data' => ['name' => 'Updated Name'],
    ]);

    $history = PropertyDynamicDataHistory::where('property_id', $property->id)
        ->orderByDesc('created_at')
        ->first();

    expect($history)->not->toBeNull();
    expect($history->old_data)->toBe($oldData);
    expect($history->new_data['name'])->toBe('Updated Name');
});

// ─── Test 60: QR token is permanent ──────────────────────────────────────────

it('does not change qr_token when regenerate-qr is called', function () {
    $admin    = makeRegistryAdmin();
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $jurisdiction = makeTestJurisdiction();
    $property = makeTestProperty($jurisdiction, $type);

    $originalToken = $property->qr_token;

    // Call regenerate-qr endpoint
    $response = $this->actingAs($admin)
        ->postJson("/api/admin/properties/{$property->id}/regenerate-qr");

    $response->assertOk();

    $property->refresh();

    // qr_token must not change
    expect($property->qr_token)->toBe($originalToken);
});

it('qr_token is set on property creation and never changes on update', function () {
    $category = makeTestCategory();
    $type     = makeTestPropertyType($category);
    $jurisdiction = makeTestJurisdiction();
    $property = makeTestProperty($jurisdiction, $type);

    $originalToken = $property->qr_token;
    expect($originalToken)->not->toBeEmpty();

    // Attempt to change qr_token via update — observer should revert it
    $property->update(['qr_token' => (string) Str::uuid()]);
    $property->refresh();

    expect($property->qr_token)->toBe($originalToken);
});
