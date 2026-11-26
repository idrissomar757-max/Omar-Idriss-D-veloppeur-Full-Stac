<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_authentication_errors_are_json_even_without_an_accept_header(): void
    {
        $this->get('/api/user')->assertUnauthorized()->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_registration_returns_database_defaults_and_cannot_grant_admin_access(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Client', 'email' => 'client@example.com',
            'password' => 'test-password', 'role' => 'ADMIN', 'is_active' => false,
        ])->assertCreated()->assertJsonPath('user.role', 'USER')
            ->assertJsonPath('user.is_active', true)->assertJsonStructure(['token']);
    }

    public function test_inactive_accounts_cannot_login(): void
    {
        User::create(['name' => 'Client', 'email' => 'client@example.com', 'password' => 'test-password', 'is_active' => false]);

        $this->postJson('/api/login', ['email' => 'client@example.com', 'password' => 'test-password'])
            ->assertUnprocessable();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_existing_tokens_stop_working_when_account_is_deactivated(): void
    {
        $user = User::create(['name' => 'Client', 'email' => 'client@example.com', 'password' => 'test-password']);
        $token = $user->createToken('test')->plainTextToken;
        $user->update(['is_active' => false]);

        $this->withToken($token)->getJson('/api/user')->assertForbidden();
    }

    public function test_regular_users_cannot_access_administration(): void
    {
        $user = User::create(['name' => 'Client', 'email' => 'client@example.com', 'password' => 'test-password']);
        $this->withToken($user->createToken('test')->plainTextToken);

        $this->getJson('/api/messages')->assertForbidden();
        $this->postJson('/api/projects', [
            'title' => 'Unauthorized', 'slug' => 'unauthorized', 'description' => 'Unauthorized edit',
        ])->assertForbidden();
        $this->postJson('/api/transactions', [])->assertForbidden();
        $this->postJson('/api/notifications', [])->assertForbidden();
    }

    public function test_factory_users_can_login_without_exposing_two_factor_secrets(): void
    {
        $user = User::factory()->create(['two_factor_secret' => 'private-secret']);

        $response = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()->assertJsonMissingPath('user.two_factor_secret');

        $token = $response->json('token');
        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_login_attempts_are_rate_limited(): void
    {
        $this->postJson('/api/messages', [
            'name' => 'Visitor', 'email' => 'visitor@example.com', 'message' => 'Please contact me about a project.',
        ])->assertCreated();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/login', ['email' => 'unknown@example.com', 'password' => 'incorrect'])
                ->assertUnprocessable();
        }

        $this->postJson('/api/login', ['email' => 'unknown@example.com', 'password' => 'incorrect'])
            ->assertTooManyRequests();
    }
}
