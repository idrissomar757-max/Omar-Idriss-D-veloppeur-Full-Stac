<?php

namespace Tests\Feature;

use App\Models\CalendarEvent;
use App\Models\ChatSession;
use App\Models\ClientRequest;
use App\Models\Notification;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PrivateResourcesTest extends TestCase
{
    use RefreshDatabase;

    public static function privateResources(): array
    {
        return [
            'requests' => ['requests', ClientRequest::class, ['title' => 'Request', 'description' => 'Private request']],
            'transactions' => ['transactions', Transaction::class, ['amount' => 250]],
            'calendar' => ['calendar-events', CalendarEvent::class, ['title' => 'Meeting', 'start_at' => '2026-11-01 10:00:00', 'type' => 'MEETING']],
            'notifications' => ['notifications', Notification::class, ['type' => 'INFO', 'title' => 'Notice', 'body' => 'Private notice']],
            'chat' => ['chat-sessions', ChatSession::class, ['session_token' => 'private-session']],
        ];
    }

    #[DataProvider('privateResources')]
    public function test_private_resources_are_scoped_to_their_owner(string $path, string $model, array $attributes): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $resource = $model::create(['user_id' => $other->id, ...$attributes]);
        Sanctum::actingAs($owner);

        $this->getJson('/api/'.$path)->assertOk()->assertExactJson([]);
        $this->getJson('/api/'.$path.'/'.$resource->id)->assertNotFound();
        if ($path !== 'transactions') {
            $this->patchJson('/api/'.$path.'/'.$resource->id, [])->assertNotFound();
            $this->deleteJson('/api/'.$path.'/'.$resource->id)->assertNotFound();
        }

        Sanctum::actingAs($other);
        $this->getJson('/api/'.$path)->assertOk()->assertJsonCount(1);
        $this->getJson('/api/'.$path.'/'.$resource->id)->assertOk();

        Sanctum::actingAs(User::factory()->create(['role' => 'ADMIN']));
        $this->getJson('/api/'.$path)->assertOk()->assertJsonCount(1);
        $this->getJson('/api/'.$path.'/'.$resource->id)->assertOk();
    }

    public function test_clients_can_create_requests_but_cannot_change_the_owner_or_workflow_status(): void
    {
        $client = User::factory()->create();
        Sanctum::actingAs($client);

        $id = $this->postJson('/api/requests', ['title' => 'Website', 'description' => 'Build my website'])
            ->assertCreated()->assertJsonPath('user_id', $client->id)->json('id');
        $this->patchJson('/api/requests/'.$id, ['description' => 'Updated project description'])
            ->assertOk()->assertJsonPath('description', 'Updated project description');
        $this->patchJson('/api/requests/'.$id, ['status' => 'DELIVERED'])->assertUnprocessable();
        $this->patchJson('/api/requests/'.$id, ['user_id' => null])->assertUnprocessable();
        $this->postJson('/api/requests', ['title' => 'Spoof', 'description' => 'Spoofed user', 'user_id' => 999])
            ->assertUnprocessable();
    }

    public function test_admin_can_record_a_transaction_for_the_correct_client_request(): void
    {
        $client = User::factory()->create();
        $other = User::factory()->create();
        $request = ClientRequest::create(['user_id' => $client->id, 'title' => 'Project', 'description' => 'Project description']);
        Sanctum::actingAs(User::factory()->create(['role' => 'ADMIN']));

        $id = $this->postJson('/api/transactions', [
            'user_id' => $client->id, 'request_id' => $request->id, 'amount' => 1500.50,
            'currency' => 'EUR', 'status' => 'PENDING', 'notes' => 'Invoice',
        ])->assertCreated()->assertJsonPath('user_id', $client->id)->json('id');
        $this->patchJson('/api/transactions/'.$id, ['status' => 'PAID', 'paid_at' => '2026-10-24 12:00:00'])
            ->assertOk()->assertJsonPath('status', 'PAID');
        $this->postJson('/api/transactions', ['user_id' => $other->id, 'request_id' => $request->id, 'amount' => 10])
            ->assertUnprocessable();
        $this->patchJson('/api/transactions/'.$id, ['amount' => -1])->assertUnprocessable();
    }

    public function test_notifications_use_the_schema_and_clients_can_only_update_read_state(): void
    {
        $client = User::factory()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'ADMIN']));
        $id = $this->postJson('/api/notifications', [
            'user_id' => $client->id, 'type' => 'INFO', 'title' => 'Update', 'body' => 'Your project is ready',
        ])->assertCreated()->assertJsonPath('body', 'Your project is ready')->json('id');

        Sanctum::actingAs($client);
        $this->patchJson('/api/notifications/'.$id, ['read_at' => '2026-10-24 12:00:00'])
            ->assertOk()->assertJsonPath('read_at', '2026-10-24T12:00:00.000000Z');
        $this->patchJson('/api/notifications/'.$id, ['body' => 'Forged notification'])->assertUnprocessable();
        $this->patchJson('/api/notifications/'.$id, ['data' => null])->assertUnprocessable();
    }

    public function test_chat_sessions_generate_unique_tokens_and_persist_messages(): void
    {
        $client = User::factory()->create();
        Sanctum::actingAs($client);
        $response = $this->postJson('/api/chat-sessions', [])->assertCreated()
            ->assertJsonPath('user_id', $client->id)->assertJsonStructure(['session_token']);
        $token = $response->json('session_token');
        $this->postJson('/api/chat-sessions', [])->assertCreated()->assertJsonMissing(['session_token' => $token]);

        $this->patchJson('/api/chat-sessions/'.$response->json('id'), [
            'messages' => [['role' => 'user', 'content' => 'Hello']], 'tokens_used' => 10,
        ])->assertOk()->assertJsonPath('messages.0.content', 'Hello')->assertJsonPath('tokens_used', 10);
    }

    public function test_calendar_events_cannot_reference_another_clients_request_or_inverted_dates(): void
    {
        $client = User::factory()->create();
        $other = User::factory()->create();
        $request = ClientRequest::create(['user_id' => $other->id, 'title' => 'Private', 'description' => 'Private request']);
        Sanctum::actingAs($client);
        $payload = ['title' => 'Meeting', 'start_at' => '2026-11-01 10:00:00', 'type' => 'MEETING'];

        $this->postJson('/api/calendar-events', [...$payload, 'request_id' => $request->id])->assertUnprocessable();
        $this->postJson('/api/calendar-events', [...$payload, 'end_at' => '2026-10-31 10:00:00'])->assertUnprocessable();
        $id = $this->postJson('/api/calendar-events', $payload)->assertCreated()
            ->assertJsonPath('user_id', $client->id)->json('id');
        $this->patchJson('/api/calendar-events/'.$id, ['title' => 'Rescheduled meeting'])
            ->assertOk()->assertJsonPath('title', 'Rescheduled meeting');
    }
}
