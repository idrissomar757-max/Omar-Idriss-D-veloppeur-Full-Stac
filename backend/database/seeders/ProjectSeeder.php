<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Project;

class ProjectSeeder extends Seeder
{
    public function run(): void
    {
        Project::create([
            'title' => 'Scolaria',
            'slug' => 'scolaria',
            'description' => 'A comprehensive school manager desktop application built with JavaFX and SQL for tracking academic performance and records.',
            'content' => 'Desktop application for managing school operations, student records, and academic performance tracking.',
            'technologies' => ["Java", "JavaFX", "MySQL", "JDBC"],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 1,
            'type' => 'DESKTOP',
            'cover_image' => '/assets/projects/scolaria.jpg',
        ]);

        Project::create([
            'title' => 'MatchUp',
            'slug' => 'matchup',
            'description' => 'A robust booking and reservation platform built on C# and .NET with SQL Server backend integration.',
            'content' => 'Web platform for booking and reservation management with real-time availability.',
            'technologies' => ["C#", ".NET", "SQL Server", "Entity Framework"],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 2,
            'type' => 'WEB',
            'cover_image' => '/assets/projects/matchup.jpg',
        ]);

        Project::create([
            'title' => 'Clubify',
            'slug' => 'clubify',
            'description' => 'A platform designed to help university students discover clubs, join events, and manage campus communities.',
            'content' => 'Campus management platform for student organizations and events.',
            'technologies' => ["PHP", "MySQL", "JavaScript", "Bootstrap"],
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 3,
            'type' => 'CAMPUS',
            'cover_image' => '/assets/projects/clubify.jpg',
        ]);

        $this->command->info('Projects seeded successfully!');
    }
}