<?php

namespace Tests\Feature;

use App\Models\ClientRequest;
use App\Models\Project;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ProjectSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeders_can_be_repeated_without_duplicates(): void
    {
        $this->seed(DatabaseSeeder::class);
        $projectIds = Project::orderBy('slug')->pluck('id', 'slug')->all();

        $this->seed(ProjectSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(['clubify', 'dinecraft', 'drivana', 'matchup', 'scolaria'], array_keys($projectIds));
        $this->assertSame($projectIds, Project::orderBy('slug')->pluck('id', 'slug')->all());
        $this->assertDatabaseCount('users', 2);
        $this->assertDatabaseCount('profiles', 1);
        $this->assertDatabaseCount('skills', 3);
        $this->assertDatabaseCount('experiences', 1);
        $this->assertDatabaseCount('services', 2);
        $this->assertDatabaseCount('client_requests', 2);
        $this->assertDatabaseCount('transactions', 1);
        $this->assertDatabaseHas('users', ['email' => 'admin@example.com', 'role' => 'ADMIN']);
    }

    public function test_reseeding_preserves_existing_accounts(): void
    {
        $this->seed(DatabaseSeeder::class);
        $accounts = User::all();
        $passwords = [];

        foreach ($accounts as $account) {
            $account->forceFill([
                'name' => 'Edited account',
                'password' => 'ChangedPasswordForTest123',
                'role' => 'USER',
                'is_active' => false,
            ])->save();
            $passwords[$account->id] = $account->password;
        }

        $this->seed(DatabaseSeeder::class);

        foreach ($accounts as $account) {
            $account->refresh();
            $this->assertSame($passwords[$account->id], $account->password);
            $this->assertSame('Edited account', $account->name);
            $this->assertSame('USER', $account->role);
            $this->assertEquals(0, $account->is_active);
        }
    }

    public function test_reseeding_preserves_portfolio_edits_and_additions(): void
    {
        $this->seed(DatabaseSeeder::class);
        $profile = User::where('email', 'admin@example.com')->firstOrFail()->profile;
        $profile->update(['bio' => 'Edited biography']);
        $skill = $profile->skills()->where('name', 'Laravel')->firstOrFail();
        $skill->update(['level' => 73]);
        $experience = $profile->experiences()->firstOrFail();
        $experience->update(['description' => 'Edited experience', 'is_current' => false]);
        $customSkill = $profile->skills()->create(['name' => 'Custom skill', 'level' => 60]);
        $customExperience = $profile->experiences()->create([
            'type' => 'EDUCATION',
            'title' => 'Custom education',
            'company' => 'School',
            'start_date' => '2020-01-01',
        ]);

        foreach (['Portfolio 2.0', 'E-commerce Pro'] as $title) {
            Project::create(['title' => $title, 'slug' => str($title)->slug()->toString(), 'description' => 'Custom project']);
        }

        $this->seed(DatabaseSeeder::class);

        $this->assertSame('Edited biography', $profile->fresh()->bio);
        $this->assertDatabaseHas('skills', ['id' => $skill->id, 'level' => 73]);
        $this->assertDatabaseHas('skills', ['id' => $customSkill->id, 'name' => 'Custom skill']);
        $this->assertDatabaseHas('experiences', ['id' => $experience->id, 'description' => 'Edited experience', 'is_current' => false]);
        $this->assertDatabaseHas('experiences', ['id' => $customExperience->id, 'title' => 'Custom education']);
        $this->assertDatabaseCount('skills', 4);
        $this->assertDatabaseCount('experiences', 2);
        $this->assertDatabaseCount('projects', 7);
    }

    public function test_reseeding_preserves_request_and_payment_state(): void
    {
        $this->seed(DatabaseSeeder::class);
        $requests = ClientRequest::all();

        foreach ($requests as $request) {
            $request->update(['status' => 'DELIVERED', 'description' => 'Delivered work']);
        }

        $transaction = Transaction::firstOrFail();
        $payment = [
            'amount' => 1750.50,
            'currency' => 'USD',
            'status' => 'PAID',
            'paid_at' => '2026-01-01 12:00:00',
            'notes' => 'Payment received',
        ];
        $transaction->update($payment);

        $this->seed(DatabaseSeeder::class);

        foreach ($requests as $request) {
            $this->assertDatabaseHas('client_requests', ['id' => $request->id, 'status' => 'DELIVERED', 'description' => 'Delivered work']);
        }

        $this->assertDatabaseHas('transactions', ['id' => $transaction->id, ...$payment]);
        $this->assertDatabaseCount('transactions', 1);
    }

    public function test_production_seeding_only_creates_portfolio_projects(): void
    {
        $this->app->instance('env', 'production');

        $this->artisan('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true])
            ->assertExitCode(0);

        $this->assertDatabaseCount('projects', 5);

        foreach (['users', 'profiles', 'skills', 'experiences', 'services', 'client_requests', 'transactions'] as $table) {
            $this->assertDatabaseCount($table, 0);
        }
    }
}
