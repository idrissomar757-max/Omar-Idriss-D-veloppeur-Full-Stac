<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProjectLookupTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_lookup_returns_one_published_project_by_slug(): void
    {
        Project::create(['title' => 'Other', 'slug' => 'other', 'description' => 'Other project', 'is_published' => true]);
        $project = Project::create(['title' => 'Clubify', 'slug' => 'clubify', 'description' => 'Campus application', 'is_published' => true]);

        $this->getJson('/api/projects/by-slug/clubify')->assertOk()
            ->assertJsonPath('id', $project->id)->assertJsonPath('slug', 'clubify')
            ->assertJsonMissing(['slug' => 'other']);
        $this->getJson('/api/projects/'.$project->id)->assertOk()->assertJsonPath('id', $project->id);
        $this->getJson('/api/projects/by-slug/missing')->assertNotFound();
    }

    public function test_draft_lookup_requires_an_active_administrator(): void
    {
        $project = Project::create(['title' => 'Draft', 'slug' => 'draft', 'description' => 'Private project']);
        $this->getJson('/api/projects/by-slug/draft')->assertNotFound();
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/projects/by-slug/draft')->assertNotFound();
        Sanctum::actingAs(User::factory()->create(['role' => 'ADMIN']));
        $this->getJson('/api/projects/by-slug/draft')->assertOk()->assertJsonPath('id', $project->id);
        Sanctum::actingAs(User::factory()->create(['role' => 'ADMIN', 'is_active' => false]));
        $this->getJson('/api/projects/by-slug/draft')->assertNotFound();
    }
}
