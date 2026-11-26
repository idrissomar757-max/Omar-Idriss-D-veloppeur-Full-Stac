<?php

namespace Tests\Feature;

use App\Models\Experience;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExperienceTest extends TestCase
{
    use RefreshDatabase;

    public function test_current_experience_can_be_updated_through_the_api(): void
    {
        $this->seed(DatabaseSeeder::class);
        Sanctum::actingAs(User::where('email', 'admin@example.com')->firstOrFail());
        $experience = Experience::firstOrFail();

        foreach ([false, true] as $isCurrent) {
            $this->patchJson('/api/experiences/'.$experience->id, ['is_current' => $isCurrent])
                ->assertOk()
                ->assertJsonPath('is_current', $isCurrent);

            $this->assertDatabaseHas('experiences', ['id' => $experience->id, 'is_current' => $isCurrent]);
        }
    }
}
