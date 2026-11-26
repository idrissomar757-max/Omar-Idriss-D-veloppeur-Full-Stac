<?php

namespace Database\Seeders;

use App\Models\Project;
use Illuminate\Database\Seeder;

class ProjectSeeder extends Seeder
{
    public function run(): void
    {
        Project::updateOrCreate(['slug' => 'scolaria'], [
            'title' => 'Scolaria',
            'description' => 'A comprehensive school manager desktop application built with JavaFX and SQL for tracking academic performance and records.',
            'content' => 'Desktop application for managing school operations, student records, and academic performance tracking.',
            'technologies' => ['Java', 'JavaFX', 'MySQL', 'JDBC'],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 1,
            'type' => 'DESKTOP',
            'cover_image' => '/assets/projects/scolaria.jpg',
        ]);

        Project::updateOrCreate(['slug' => 'matchup'], [
            'title' => 'MatchUp',
            'description' => 'A robust booking and reservation platform built on C# and .NET with SQL Server backend integration.',
            'content' => 'Web platform for booking and reservation management with real-time availability.',
            'technologies' => ['C#', '.NET', 'SQL Server', 'Entity Framework'],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 2,
            'type' => 'WEB',
            'cover_image' => '/assets/projects/matchup.jpg',
        ]);

        Project::updateOrCreate(['slug' => 'clubify'], [
            'title' => 'Clubify',
            'description' => 'A platform designed to help university students discover clubs, join events, and manage campus communities.',
            'content' => 'Campus management platform for student organizations and events.',
            'technologies' => ['PHP', 'MySQL', 'JavaScript', 'Bootstrap'],
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 3,
            'type' => 'CAMPUS',
            'cover_image' => '/assets/projects/clubify.jpg',
        ]);

        Project::updateOrCreate(['slug' => 'drivana'], [
            'title' => 'Drivana',
            'description' => 'Application web de location de voitures full-stack avec interface client moderne et back-office administrateur, construite avec Angular, Laravel et MySQL.',
            'content' => 'Plateforme web de location de voitures avec gestion de flotte et réservations en temps réel.',
            'technologies' => ['Angular', 'Laravel', 'MySQL'],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 1,
            'type' => 'WEB',
            'cover_image' => '/assets/projects/drivana-main.png',
        ]);

        Project::updateOrCreate(['slug' => 'dinecraft'], [
            'title' => 'DineCraft',
            'description' => 'Plateforme web pour restaurants et cafés permettant la réservation de tables, d\'événements et de fêtes, avec un espace client et un dashboard administrateur complet.',
            'content' => 'Plateforme web pour restaurants et cafés avec réservation en ligne et dashboard administrateur.',
            'technologies' => ['Angular', 'Laravel', 'MySQL'],
            'is_featured' => true,
            'is_published' => true,
            'sort_order' => 3,
            'type' => 'WEB',
            'cover_image' => '/assets/projects/dinecraft-main.png',
        ]);

        $this->command?->info('Projects seeded successfully!');
    }
}
