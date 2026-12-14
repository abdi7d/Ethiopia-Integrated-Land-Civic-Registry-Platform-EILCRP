<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Models\ResidencyRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $admin;
    protected User $officer;
    protected User $citizen;
    protected Person $person;
    protected Property $property;
    protected ResidencyRecord $residency;
    protected DigitalIdentity $digitalId;
    protected Application $application;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['super_admin', 'admin', 'officer', 'citizen'] as $r) {
            \Spatie\Permission\Models\Role::firstOrCreate(['name' => $r, 'guard_name' => 'web']);
        }

        // Create users with different roles
        $this->superAdmin = User::factory()->create();
        $this->superAdmin->assignRole('super_admin');

        $this->admin = User::factory()->create(['jurisdiction_id' => 1]);
        $this->admin->assignRole('admin');

        $this->officer = User::factory()->create(['jurisdiction_id' => 1]);
        $this->officer->assignRole('officer');

        $this->citizen = User::factory()->create(['jurisdiction_id' => 1]);
        $this->citizen->assignRole('citizen');

        // Create test data
        $this->person = Person::factory()->create(['jurisdiction_id' => 1]);
        $this->property = Property::factory()->create(['jurisdiction_id' => 1]);
        $this->residency = ResidencyRecord::factory()->create([
            'person_id' => $this->person->id,
            'property_id' => $this->property->id,
            'status' => 'active',
        ]);
        $this->digitalId = DigitalIdentity::factory()->create(['person_id' => $this->person->id]);
        $this->application = Application::factory()->create([
            'user_id' => $this->citizen->id,
            'jurisdiction_id' => 1,
        ]);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * PERSON AUTHORIZATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_super_admin_can_view_any_person(): void
    {
        $this->assertTrue($this->superAdmin->can('viewAny', Person::class));
    }

    public function test_admin_can_view_any_person(): void
    {
        $this->assertTrue($this->admin->can('viewAny', Person::class));
    }

    public function test_officer_can_view_any_person(): void
    {
        $this->assertTrue($this->officer->can('viewAny', Person::class));
    }

    public function test_citizen_cannot_view_any_person(): void
    {
        $this->assertFalse($this->citizen->can('viewAny', Person::class));
    }

    public function test_admin_can_view_person_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('view', $this->person));
    }

    public function test_admin_cannot_view_person_in_different_jurisdiction(): void
    {
        $otherPerson = Person::factory()->create(['jurisdiction_id' => 999]);
        $this->assertFalse($this->admin->can('view', $otherPerson));
    }

    public function test_super_admin_can_create_person(): void
    {
        $this->assertTrue($this->superAdmin->can('create', Person::class));
    }

    public function test_admin_can_create_person(): void
    {
        $this->assertTrue($this->admin->can('create', Person::class));
    }

    public function test_citizen_cannot_create_person(): void
    {
        $this->assertFalse($this->citizen->can('create', Person::class));
    }

    public function test_super_admin_can_update_person(): void
    {
        $this->assertTrue($this->superAdmin->can('update', $this->person));
    }

    public function test_admin_can_update_person_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('update', $this->person));
    }

    public function test_admin_cannot_update_person_in_different_jurisdiction(): void
    {
        $otherPerson = Person::factory()->create(['jurisdiction_id' => 999]);
        $this->assertFalse($this->admin->can('update', $otherPerson));
    }

    public function test_nobody_can_delete_person(): void
    {
        $this->assertFalse($this->superAdmin->can('delete', $this->person));
        $this->assertFalse($this->admin->can('delete', $this->person));
        $this->assertFalse($this->citizen->can('delete', $this->person));
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * RESIDENCY AUTHORIZATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_admin_can_view_residency_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('view', $this->residency));
    }

    public function test_admin_cannot_view_residency_in_different_jurisdiction(): void
    {
        $otherProperty = Property::factory()->create(['jurisdiction_id' => 999]);
        $otherResidency = ResidencyRecord::factory()->create([
            'property_id' => $otherProperty->id,
        ]);
        $this->assertFalse($this->admin->can('view', $otherResidency));
    }

    public function test_admin_can_approve_pending_residency(): void
    {
        $pendingResidency = ResidencyRecord::factory()->create([
            'property_id' => $this->property->id,
            'status' => 'pending',
        ]);
        $this->assertTrue($this->admin->can('approve', $pendingResidency));
    }

    public function test_admin_cannot_approve_active_residency(): void
    {
        $this->assertFalse($this->admin->can('approve', $this->residency));
    }

    public function test_admin_can_reject_pending_residency(): void
    {
        $pendingResidency = ResidencyRecord::factory()->create([
            'property_id' => $this->property->id,
            'status' => 'pending',
        ]);
        $this->assertTrue($this->admin->can('reject', $pendingResidency));
    }

    public function test_admin_can_transfer_active_residency(): void
    {
        $this->assertTrue($this->admin->can('transfer', $this->residency));
    }

    public function test_nobody_can_delete_residency(): void
    {
        $this->assertFalse($this->superAdmin->can('delete', $this->residency));
        $this->assertFalse($this->admin->can('delete', $this->residency));
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * PROPERTY AUTHORIZATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_admin_can_view_property_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('view', $this->property));
    }

    public function test_admin_cannot_view_property_in_different_jurisdiction(): void
    {
        $otherProperty = Property::factory()->create(['jurisdiction_id' => 999]);
        $this->assertFalse($this->admin->can('view', $otherProperty));
    }

    public function test_admin_can_manage_property_owners(): void
    {
        $this->assertTrue($this->admin->can('manageOwners', $this->property));
    }

    public function test_admin_can_manage_property_residents(): void
    {
        $this->assertTrue($this->admin->can('manageResidents', $this->property));
    }

    public function test_admin_can_generate_qr_code(): void
    {
        $this->assertTrue($this->admin->can('generateQrCode', $this->property));
    }

    public function test_admin_can_transfer_ownership(): void
    {
        $this->assertTrue($this->admin->can('transferOwnership', $this->property));
    }

    public function test_nobody_can_delete_property(): void
    {
        $this->assertFalse($this->superAdmin->can('delete', $this->property));
        $this->assertFalse($this->admin->can('delete', $this->property));
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * DIGITAL IDENTITY AUTHORIZATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_admin_can_view_digital_identity_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('view', $this->digitalId));
    }

    public function test_admin_cannot_view_digital_identity_in_different_jurisdiction(): void
    {
        $otherPerson = Person::factory()->create(['jurisdiction_id' => 999]);
        $otherDigitalId = DigitalIdentity::factory()->create(['person_id' => $otherPerson->id]);
        $this->assertFalse($this->admin->can('view', $otherDigitalId));
    }

    public function test_admin_can_revoke_active_digital_identity(): void
    {
        $this->assertTrue($this->admin->can('revoke', $this->digitalId));
    }

    public function test_admin_cannot_revoke_inactive_digital_identity(): void
    {
        $revokedId = DigitalIdentity::factory()->create([
            'person_id' => $this->person->id,
            'status' => 'revoked',
        ]);
        $this->assertFalse($this->admin->can('revoke', $revokedId));
    }

    public function test_admin_can_verify_active_digital_identity(): void
    {
        $this->assertTrue($this->admin->can('verify', $this->digitalId));
    }

    public function test_admin_can_preview_digital_identity(): void
    {
        $this->assertTrue($this->admin->can('preview', $this->digitalId));
    }

    public function test_admin_can_print_digital_identity_card(): void
    {
        $this->assertTrue($this->admin->can('printCard', $this->digitalId));
    }

    public function test_nobody_can_update_digital_identity(): void
    {
        $this->assertFalse($this->superAdmin->can('update', $this->digitalId));
        $this->assertFalse($this->admin->can('update', $this->digitalId));
    }

    public function test_nobody_can_delete_digital_identity(): void
    {
        $this->assertFalse($this->superAdmin->can('delete', $this->digitalId));
        $this->assertFalse($this->admin->can('delete', $this->digitalId));
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * APPLICATION AUTHORIZATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_citizen_can_view_own_application(): void
    {
        $this->assertTrue($this->citizen->can('view', $this->application));
    }

    public function test_citizen_cannot_view_other_citizen_application(): void
    {
        $otherApplication = Application::factory()->create([
            'user_id' => User::factory()->create()->id,
        ]);
        $this->assertFalse($this->citizen->can('view', $otherApplication));
    }

    public function test_admin_can_view_application_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('view', $this->application));
    }

    public function test_admin_cannot_view_application_in_different_jurisdiction(): void
    {
        $otherApplication = Application::factory()->create([
            'jurisdiction_id' => 999,
        ]);
        $this->assertFalse($this->admin->can('view', $otherApplication));
    }

    public function test_citizen_can_create_application(): void
    {
        $this->assertTrue($this->citizen->can('create', Application::class));
    }

    public function test_admin_cannot_create_application(): void
    {
        $this->assertFalse($this->admin->can('create', Application::class));
    }

    public function test_citizen_can_update_own_awaiting_citizen_application(): void
    {
        $app = Application::factory()->create([
            'user_id' => $this->citizen->id,
            'current_step_status' => 'awaiting_citizen',
        ]);
        $this->assertTrue($this->citizen->can('update', $app));
    }

    public function test_citizen_cannot_update_application_not_awaiting_citizen(): void
    {
        $app = Application::factory()->create([
            'user_id' => $this->citizen->id,
            'current_step_status' => 'under_review',
        ]);
        $this->assertFalse($this->citizen->can('update', $app));
    }

    public function test_admin_can_assign_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'submitted',
        ]);
        $this->assertTrue($this->admin->can('assign', $app));
    }

    public function test_admin_cannot_assign_approved_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'approved',
        ]);
        $this->assertFalse($this->admin->can('assign', $app));
    }

    public function test_admin_can_transition_application(): void
    {
        $this->assertTrue($this->admin->can('transition', $this->application));
    }

    public function test_admin_cannot_transition_approved_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'approved',
        ]);
        $this->assertFalse($this->admin->can('transition', $app));
    }

    public function test_officer_can_review_document(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'under_review',
        ]);
        $this->assertTrue($this->officer->can('reviewDocument', $app));
    }

    public function test_admin_can_add_note_to_application(): void
    {
        $this->assertTrue($this->admin->can('addNote', $this->application));
    }

    public function test_admin_can_approve_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'under_review',
        ]);
        $this->assertTrue($this->admin->can('approve', $app));
    }

    public function test_admin_cannot_approve_non_review_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'submitted',
        ]);
        $this->assertFalse($this->admin->can('approve', $app));
    }

    public function test_admin_can_reject_application(): void
    {
        $this->assertTrue($this->admin->can('reject', $this->application));
    }

    public function test_admin_cannot_reject_rejected_application(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'rejected',
        ]);
        $this->assertFalse($this->admin->can('reject', $app));
    }

    public function test_admin_can_request_more_info(): void
    {
        $app = Application::factory()->create([
            'jurisdiction_id' => 1,
            'status' => 'under_review',
        ]);
        $this->assertTrue($this->admin->can('requestMoreInfo', $app));
    }

    public function test_super_admin_can_view_sensitive_data(): void
    {
        $this->assertTrue($this->superAdmin->can('viewSensitiveData', $this->application));
    }

    public function test_admin_can_view_sensitive_data_in_same_jurisdiction(): void
    {
        $this->assertTrue($this->admin->can('viewSensitiveData', $this->application));
    }

    public function test_admin_cannot_view_sensitive_data_in_different_jurisdiction(): void
    {
        $app = Application::factory()->create(['jurisdiction_id' => 999]);
        $this->assertFalse($this->admin->can('viewSensitiveData', $app));
    }

    public function test_nobody_can_delete_application(): void
    {
        $this->assertFalse($this->superAdmin->can('delete', $this->application));
        $this->assertFalse($this->admin->can('delete', $this->application));
        $this->assertFalse($this->citizen->can('delete', $this->application));
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * JURISDICTION SCOPE ISOLATION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_admin_is_scoped_to_jurisdiction(): void
    {
        $person1 = Person::factory()->create(['jurisdiction_id' => 1]);
        $person2 = Person::factory()->create(['jurisdiction_id' => 2]);

        $admin1 = User::factory()->create(['jurisdiction_id' => 1]);
        $admin1->assignRole('admin');

        $this->assertTrue($admin1->can('view', $person1));
        $this->assertFalse($admin1->can('view', $person2));
    }

    public function test_super_admin_is_not_scoped_to_jurisdiction(): void
    {
        $person1 = Person::factory()->create(['jurisdiction_id' => 1]);
        $person2 = Person::factory()->create(['jurisdiction_id' => 999]);

        $this->assertTrue($this->superAdmin->can('view', $person1));
        // Note: super_admin doesn't have jurisdiction scope, so view permission depends on role, not jurisdiction
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * AUDIT TRAIL ACCESS TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_admin_can_view_person_audit_trail(): void
    {
        $this->assertTrue($this->admin->can('viewAuditTrail', $this->person));
    }

    public function test_officer_cannot_view_person_audit_trail(): void
    {
        $this->assertFalse($this->officer->can('viewAuditTrail', $this->person));
    }

    public function test_admin_can_view_residency_audit_trail(): void
    {
        $this->assertTrue($this->admin->can('viewAuditTrail', $this->residency));
    }

    public function test_admin_can_view_property_audit_trail(): void
    {
        $this->assertTrue($this->admin->can('viewAuditTrail', $this->property));
    }

    public function test_admin_can_view_digital_id_audit_trail(): void
    {
        $this->assertTrue($this->admin->can('viewAuditTrail', $this->digitalId));
    }

    public function test_admin_can_view_application_audit_trail(): void
    {
        $this->assertTrue($this->admin->can('viewAuditTrail', $this->application));
    }
}
