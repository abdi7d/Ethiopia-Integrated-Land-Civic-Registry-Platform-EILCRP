<?php

namespace Tests\Feature\Api\V1;

use App\Models\Jurisdiction;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionType;
use App\Models\OutboxEvent;
use App\Models\User;
use App\Services\Jurisdiction\ChangeFeedCursorService;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JurisdictionChangeFeedTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected JurisdictionType $type;
    protected Jurisdiction $jurisdiction;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        $this->type = JurisdictionType::create([
            'name'        => 'Sub-City',
            'code'        => 'sub_city',
            'level'       => 1,
            'is_terminal' => false,
            'is_active'   => true,
        ]);

        $this->jurisdiction = Jurisdiction::create([
            'name'                 => 'Bole',
            'code'                 => 'BL',
            'type'                 => 'sub_city',
            'jurisdiction_type_id' => $this->type->id,
            'level'                => 1,
            'status'               => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);
    }

    public function test_change_order_execution_generates_atomic_outbox_event(): void
    {
        $changeOrderService = app(JurisdictionChangeOrderService::class);

        $order = JurisdictionChangeOrder::create([
            'change_type'             => 'rename',
            'title'                   => 'Official Bole Sub-City Renaming Decree',
            'legal_reference_number'  => 'PROC-2026-99',
            'proposed_effective_date' => now()->toDateString(),
            'status'                  => 'approved',
            'created_by'              => $this->user->id,
            'approved_by'             => $this->user->id,
        ]);

        $changeOrderService->executeRename($order, $this->jurisdiction, 'Bole Central');

        $this->assertDatabaseHas('outbox_events', [
            'event_type'             => 'jurisdiction.renamed',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'change_order_public_id' => $order->public_id,
        ]);

        $event = OutboxEvent::where('event_type', 'jurisdiction.renamed')->first();
        $this->assertEquals('Bole Central', $event->payload['name']);
        $this->assertEquals('PROC-2026-99', $event->payload['legal_reference_number']);
        $this->assertArrayNotHasKey('id', $event->payload);
    }

    public function test_can_poll_change_feed_with_signed_opaque_cursor(): void
    {
        $cursorService = app(ChangeFeedCursorService::class);

        OutboxEvent::create([
            'event_type'             => 'jurisdiction.created',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'occurred_at'            => now(),
            'available_at'           => now(),
            'payload'                => ['name' => 'Bole', 'code' => 'BL'],
        ]);

        OutboxEvent::create([
            'event_type'             => 'jurisdiction.renamed',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'occurred_at'            => now(),
            'available_at'           => now(),
            'payload'                => ['name' => 'Bole Central', 'code' => 'BL'],
        ]);

        // First page with limit 1
        $response1 = $this->actingAs($this->user)->getJson('/api/v1/changes?limit=1');

        $response1->assertStatus(200);
        $response1->assertJsonPath('pagination.has_more', true);
        $this->assertCount(1, $response1->json('data'));

        $nextCursor = $response1->json('pagination.next_cursor');
        $this->assertNotEmpty($nextCursor);

        // Fetch next page using signed cursor
        $response2 = $this->actingAs($this->user)->getJson("/api/v1/changes?cursor={$nextCursor}&limit=1");

        $response2->assertStatus(200);
        $this->assertCount(1, $response2->json('data'));
        $this->assertEquals('jurisdiction.renamed', $response2->json('data.0.event_type'));
    }

    public function test_rejects_tampered_or_invalid_cursor(): void
    {
        $tamperedCursor = 'eyJ2IjoxLCJzZXEiOjk5OTl9.invalid_signature_hash';

        $response = $this->actingAs($this->user)->getJson("/api/v1/changes?cursor={$tamperedCursor}");

        $response->assertStatus(400);
        $response->assertJsonPath('error', 'InvalidCursor');
    }
}
