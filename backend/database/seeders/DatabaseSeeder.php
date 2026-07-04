<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use App\Models\Profile;
use App\Models\Skill;
use App\Models\Experience;
use App\Models\Project;
use App\Models\Service;
use App\Models\ClientRequest;
use App\Models\Transaction;
use App\Models\Testimonial;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Users
        $admin = User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin User',
                'password' => Hash::make('password'),
                'role' => 'ADMIN',
            ]
        );

        $user = User::updateOrCreate(
            ['email' => 'john.doe@example.com'],
            [
                'name' => 'John Doe',
                'password' => Hash::make('password'),
                'role' => 'USER',
            ]
        );

        // 2. Profile
        $profile = Profile::updateOrCreate(
            ['user_id' => $admin->id],
            [
                'bio' => 'Développeur Full-Stack Passionné',
                'location' => 'Paris, France',
                'available_for_hire' => true,
            ]
        );

        // 3. Skills
        Skill::where('profile_id', $profile->id)->delete();

        Skill::create([
            'profile_id' => $profile->id,
            'name' => 'Laravel',
            'level' => 90,
            'category' => 'Back-end',
        ]);
        Skill::create([
            'profile_id' => $profile->id,
            'name' => 'Angular',
            'level' => 85,
            'category' => 'Front-end',
        ]);
        Skill::create([
            'profile_id' => $profile->id,
            'name' => 'MySQL',
            'level' => 80,
            'category' => 'Database',
        ]);

        // 4. Experiences
        // Delete any existing experiences for this profile first to avoid duplicates
        Experience::where('profile_id', $profile->id)->delete();
        
        Experience::create([
            'profile_id' => $profile->id,
            'type' => 'JOB',
            'title' => 'Full-Stack Developer',
            'company' => 'North American',
            'location' => 'Sfax',
            'start_date' => '2024-01-01',
            'end_date' => null,
            'is_current' => true,
            'description' => 'Genie Logiciel Et System D information',
        ]);

        // 5. Projects
        Project::updateOrCreate(
            ['slug' => 'scolaria'],
            [
                'title' => 'Scolaria',
                'description' => 'A comprehensive school manager desktop application built with JavaFX and SQL for tracking academic performance and records.',
                'content' => 'Desktop application for managing school operations, student records, and academic performance tracking.',
                'technologies' => ["Java", "JavaFX", "MySQL", "JDBC"],
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 1,
                'type' => 'DESKTOP',
                'cover_image' => '/assets/projects/scolaria.jpg',
            ]
        );
        Project::updateOrCreate(
            ['slug' => 'matchup'],
            [
                'title' => 'MatchUp',
                'description' => 'A robust booking and reservation platform built on C# and .NET with SQL Server backend integration.',
                'content' => 'Web platform for booking and reservation management with real-time availability.',
                'technologies' => ["C#", ".NET", "SQL Server", "Entity Framework"],
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 2,
                'type' => 'WEB',
                'cover_image' => '/assets/projects/matchup.jpg',
            ]
        );
        Project::updateOrCreate(
            ['slug' => 'clubify'],
            [
                'title' => 'Clubify',
                'description' => 'A platform designed to help university students discover clubs, join events, and manage campus communities.',
                'content' => 'Campus management platform for student organizations and events.',
                'technologies' => ["PHP", "MySQL", "JavaScript", "Bootstrap"],
                'is_featured' => false,
                'is_published' => true,
                'sort_order' => 3,
                'type' => 'CAMPUS',
                'cover_image' => '/assets/projects/clubify.jpg',
            ]
        );

        // Delete Portfolio 2.0 and E-commerce Pro if they exist
        Project::where('title', 'Portfolio 2.0')->delete();
        Project::where('title', 'E-commerce Pro')->delete();

        // 6. Services
        $service1 = Service::updateOrCreate(
            ['slug' => 'dev-web'],
            [
                'title' => 'Développement Web Sur-mesure',
                'description' => 'Création de sites vitrines et applications web performantes.',
                'price_range' => '1500€ - 5000€',
            ]
        );
        $service2 = Service::updateOrCreate(
            ['slug' => 'consulting'],
            [
                'title' => 'Consulting Technique',
                'description' => 'Audit et conseil sur vos architectures logicielles.',
                'price_range' => 'À partir de 500€/jour',
            ]
        );

        // 7. Requests
        $request1 = ClientRequest::updateOrCreate(
            [
                'user_id' => $user->id,
                'title' => 'Création d\'un site vitrine',
            ],
            [
                'description' => 'Je souhaite un site pour mon restaurant.',
                'status' => 'PENDING',
            ]
        );
        $request2 = ClientRequest::updateOrCreate(
            [
                'user_id' => $user->id,
                'title' => 'Application de gestion',
            ],
            [
                'description' => 'Besoin d\'un ERP simplifié pour ma PME.',
                'status' => 'IN_PROGRESS',
            ]
        );

        // 8. Transactions
        Transaction::updateOrCreate(
            [
                'user_id' => $user->id,
                'request_id' => $request1->id,
                'service_id' => $service1->id,
            ],
            [
                'amount' => 1500.00,
                'status' => 'PENDING',
            ]
        );

        // 9. Testimonials
        Testimonial::updateOrCreate(
            [
                'user_id' => $user->id,
                'client_name' => 'John Doe',
            ],
            [
                'content' => 'Travail remarquable, respect des délais et qualité au top.',
                'rating' => 5,
                'is_published' => true,
            ]
        );
        
        $this->command->info('Database seeded successfully!');
    }
}
