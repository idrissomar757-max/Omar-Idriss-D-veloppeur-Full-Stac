<?php

namespace Database\Seeders;

use App\Models\ClientRequest;
use App\Models\Experience;
use App\Models\Profile;
use App\Models\Service;
use App\Models\Skill;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(ProjectSeeder::class);

        // Demo accounts and client data are only created in local and test environments.
        if (! app()->environment('local', 'testing')) {
            return;
        }

        // 1. Users
        $admin = User::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin User',
                'password' => Hash::make('password'),
                'role' => 'ADMIN',
            ]
        );

        $user = User::firstOrCreate(
            ['email' => 'john.doe@example.com'],
            [
                'name' => 'John Doe',
                'password' => Hash::make('password'),
                'role' => 'USER',
            ]
        );

        // 2. Profile
        $profile = Profile::firstOrCreate(
            ['user_id' => $admin->id],
            [
                'bio' => 'Développeur Full-Stack Passionné',
                'location' => 'Paris, France',
                'available_for_hire' => true,
            ]
        );

        // 3. Skills
        foreach ([
            'Laravel' => ['level' => 90, 'category' => 'Back-end'],
            'Angular' => ['level' => 85, 'category' => 'Front-end'],
            'MySQL' => ['level' => 80, 'category' => 'Database'],
        ] as $name => $attributes) {
            Skill::firstOrCreate(
                ['profile_id' => $profile->id, 'name' => $name],
                $attributes
            );
        }

        // 4. Experiences
        Experience::firstOrCreate(
            [
                'profile_id' => $profile->id,
                'type' => 'JOB',
                'title' => 'Full-Stack Developer',
                'company' => 'North American',
                'start_date' => '2024-01-01',
            ],
            [
                'location' => 'Sfax',
                'end_date' => null,
                'is_current' => true,
                'description' => 'Genie Logiciel Et System D information',
            ]
        );

        // 5. Services
        $service1 = Service::firstOrCreate(
            ['slug' => 'dev-web'],
            [
                'title' => 'Développement Web Sur-mesure',
                'description' => 'Création de sites vitrines et applications web performantes.',
                'price_range' => '1500€ - 5000€',
            ]
        );
        Service::firstOrCreate(
            ['slug' => 'consulting'],
            [
                'title' => 'Consulting Technique',
                'description' => 'Audit et conseil sur vos architectures logicielles.',
                'price_range' => 'À partir de 500€/jour',
            ]
        );

        // 6. Requests
        $request1 = ClientRequest::firstOrCreate(
            [
                'user_id' => $user->id,
                'title' => 'Création d\'un site vitrine',
            ],
            [
                'description' => 'Je souhaite un site pour mon restaurant.',
                'status' => 'PENDING',
            ]
        );
        ClientRequest::firstOrCreate(
            [
                'user_id' => $user->id,
                'title' => 'Application de gestion',
            ],
            [
                'description' => 'Besoin d\'un ERP simplifié pour ma PME.',
                'status' => 'IN_PROGRESS',
            ]
        );

        // 7. Transactions
        Transaction::firstOrCreate(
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

        $this->command?->info('Database seeded successfully!');
    }
}
