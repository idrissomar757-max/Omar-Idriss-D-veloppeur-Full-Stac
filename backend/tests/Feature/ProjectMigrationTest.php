<?php

namespace Tests\Feature;

use App\Models\Project;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ProjectMigrationTest extends TestCase
{
    use DatabaseMigrations;

    public function test_type_column_can_be_rolled_back_and_reapplied(): void
    {
        $this->assertTrue(Schema::hasColumn('projects', 'type'));

        // Roll back the newer authentication migration before the project type migration.
        $this->artisan('migrate:rollback', ['--step' => 2])->assertExitCode(0);
        $this->assertFalse(Schema::hasColumn('projects', 'type'));

        $this->artisan('migrate')->assertExitCode(0);
        $this->assertTrue(Schema::hasColumn('projects', 'type'));
    }

    public function test_migration_accepts_an_existing_type_column_without_losing_data(): void
    {
        $this->artisan('migrate:rollback', ['--step' => 2])->assertExitCode(0);

        // Older databases created this column in the original projects migration.
        Schema::table('projects', function (Blueprint $table) {
            $table->string('type')->nullable();
        });
        $project = Project::create([
            'title' => 'Existing project',
            'slug' => 'existing-project',
            'description' => 'Existing project data',
            'type' => 'WEB',
        ]);

        $this->artisan('migrate')->assertExitCode(0);

        $this->assertDatabaseHas('projects', ['id' => $project->id, 'type' => 'WEB', 'description' => 'Existing project data']);
    }
}
