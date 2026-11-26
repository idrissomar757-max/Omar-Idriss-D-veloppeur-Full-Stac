<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\Project;
use App\Models\Service;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PortfolioApiTest extends TestCase
{
    use RefreshDatabase;

    private function administrator(): User
    {
        $admin = User::factory()->create(['role' => 'ADMIN']);
        Sanctum::actingAs($admin);

        return $admin;
    }

    public function test_unpublished_content_is_hidden_from_visitors_but_available_to_admins(): void
    {
        $draft = Project::create(['title' => 'Draft', 'slug' => 'draft', 'description' => 'Private draft']);
        $published = Project::create(['title' => 'Public', 'slug' => 'public', 'description' => 'Published project', 'is_published' => true]);
        Service::create(['title' => 'Inactive', 'slug' => 'inactive', 'description' => 'Inactive service', 'is_active' => false]);
        Testimonial::create(['client_name' => 'Private client', 'content' => 'Awaiting publication']);

        $this->getJson('/api/projects')->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $published->id);
        $this->getJson('/api/projects/'.$draft->id)->assertNotFound();
        $this->getJson('/api/services')->assertOk()->assertExactJson([]);
        $this->getJson('/api/services/1')->assertNotFound();
        $this->getJson('/api/testimonials')->assertOk()->assertExactJson([]);

        $this->administrator();
        $this->getJson('/api/projects')->assertOk()->assertJsonCount(2);
        $this->getJson('/api/projects/'.$draft->id)->assertOk();
        $this->getJson('/api/services')->assertOk()->assertJsonCount(1);
        $this->getJson('/api/testimonials')->assertOk()->assertJsonCount(1);
    }

    public function test_admin_can_create_and_update_a_service_using_schema_fields(): void
    {
        $this->administrator();
        $id = $this->postJson('/api/services', [
            'title' => 'Development', 'slug' => 'development', 'description' => 'Web development',
            'price_range' => '500-1000 EUR', 'sort_order' => 2,
        ])->assertCreated()->assertJsonPath('slug', 'development')->json('id');

        $this->patchJson('/api/services/'.$id, ['price_range' => '1200 EUR'])
            ->assertOk()->assertJsonPath('price_range', '1200 EUR');
        $this->postJson('/api/services', ['title' => 'Duplicate', 'slug' => 'development', 'description' => 'Duplicate slug'])
            ->assertUnprocessable()->assertJsonValidationErrors('slug');
    }

    public function test_admin_can_create_a_skill_for_a_profile_with_a_numeric_level(): void
    {
        $admin = $this->administrator();
        $profile = Profile::create(['user_id' => $admin->id]);
        $id = $this->postJson('/api/skills', [
            'profile_id' => $profile->id, 'name' => 'PHP', 'level' => 85, 'sort_order' => 1,
        ])->assertCreated()->assertJsonPath('level', 85)->json('id');

        $this->patchJson('/api/skills/'.$id, ['level' => 101])->assertUnprocessable();
        $this->patchJson('/api/skills/'.$id, ['level' => 90])->assertOk()->assertJsonPath('level', 90);
    }

    public function test_admin_can_create_an_experience_with_its_profile_and_type(): void
    {
        $admin = $this->administrator();
        $profile = Profile::create(['user_id' => $admin->id]);
        $id = $this->postJson('/api/experiences', [
            'profile_id' => $profile->id, 'type' => 'EDUCATION', 'title' => 'Degree',
            'company' => 'University', 'location' => 'Paris', 'start_date' => '2024-09-01',
        ])->assertCreated()->assertJsonPath('type', 'EDUCATION')->json('id');

        $this->patchJson('/api/experiences/'.$id, ['end_date' => '2023-01-01'])->assertUnprocessable();
        $this->patchJson('/api/experiences/'.$id, ['title' => null])->assertUnprocessable();
    }

    public function test_admin_can_create_and_publish_a_testimonial(): void
    {
        $this->administrator();
        $id = $this->postJson('/api/testimonials', ['client_name' => 'Client', 'content' => 'Excellent work', 'rating' => 5])
            ->assertCreated()->assertJsonPath('client_name', 'Client')->json('id');

        $this->patchJson('/api/testimonials/'.$id, ['is_published' => true])
            ->assertOk()->assertJsonPath('is_published', true);
    }

    public function test_admin_can_update_the_actual_contact_message_field(): void
    {
        $id = $this->postJson('/api/messages', [
            'name' => 'Client', 'email' => 'client@example.com', 'message' => 'Please contact me about a project.',
        ])->assertCreated()->json('id');
        $this->administrator();

        $this->patchJson('/api/messages/'.$id, ['message' => 'Updated message text', 'is_read' => true])
            ->assertOk()->assertJsonPath('message', 'Updated message text')->assertJsonPath('is_read', true);
    }
}
