<?php

$migrationsDir = __DIR__ . '/database/migrations/';

$schemas = [
    'create_profiles_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->text('bio')->nullable();
            $table->string('avatar')->nullable();
            $table->string('cv_path')->nullable();
            $table->string('github_url')->nullable();
            $table->string('linkedin_url')->nullable();
            $table->string('twitter_url')->nullable();
            $table->string('location')->nullable();
            $table->boolean('available_for_hire')->default(false);
            $table->timestamps();
        });
    }
PHP,
    'create_skills_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('skills', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_id')->constrained('profiles')->onDelete('cascade');
            $table->string('name');
            $table->integer('level')->default(0);
            $table->string('category')->nullable();
            $table->string('icon_url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }
PHP,
    'create_experiences_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('experiences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_id')->constrained('profiles')->onDelete('cascade');
            $table->enum('type', ['JOB', 'EDUCATION']);
            $table->string('title');
            $table->string('company');
            $table->string('location')->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_projects_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->text('content')->nullable();
            $table->string('cover_image')->nullable();
            $table->json('technologies')->nullable();
            $table->string('github_url')->nullable();
            $table->string('demo_url')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_published')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }
PHP,
    'create_services_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('icon')->nullable();
            $table->string('price_range')->nullable();
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }
PHP,
    'create_client_requests_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('client_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->text('description');
            $table->enum('status', ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'CANCELLED'])->default('PENDING');
            $table->json('files')->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_transactions_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('request_id')->nullable()->constrained('client_requests')->nullOnDelete();
            $table->foreignId('service_id')->nullable()->constrained('services')->nullOnDelete();
            $table->decimal('amount', 10, 2);
            $table->string('currency', 10)->default('EUR');
            $table->enum('status', ['PAID', 'PENDING', 'CANCELLED'])->default('PENDING');
            $table->dateTime('paid_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_calendar_events_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('calendar_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->foreignId('request_id')->nullable()->constrained('client_requests')->onDelete('cascade');
            $table->string('title');
            $table->text('description')->nullable();
            $table->dateTime('start_at');
            $table->dateTime('end_at')->nullable();
            $table->enum('type', ['MEETING', 'DEADLINE', 'DELIVERY']);
            $table->string('color', 20)->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_testimonials_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('testimonials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->string('client_name');
            $table->string('client_avatar')->nullable();
            $table->text('content');
            $table->integer('rating')->nullable();
            $table->boolean('is_published')->default(false);
            $table->timestamps();
        });
    }
PHP,
    'create_messages_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->string('email');
            $table->string('subject')->nullable();
            $table->text('message');
            $table->enum('source', ['CONTACT', 'CHATBOT'])->default('CONTACT');
            $table->boolean('is_read')->default(false);
            $table->dateTime('replied_at')->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_notifications_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('type');
            $table->string('title');
            $table->text('body');
            $table->json('data')->nullable();
            $table->dateTime('read_at')->nullable();
            $table->timestamps();
        });
    }
PHP,
    'create_chat_sessions_table' => <<<'PHP'
    public function up(): void
    {
        Schema::create('chat_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->string('session_token')->unique();
            $table->json('messages')->nullable();
            $table->integer('tokens_used')->default(0);
            $table->timestamps();
        });
    }
PHP
];

$files = glob($migrationsDir . '*.php');
foreach ($files as $file) {
    if (strpos($file, 'create_users_table') !== false || strpos($file, 'create_cache_table') !== false || strpos($file, 'create_jobs_table') !== false) {
        continue;
    }
    foreach ($schemas as $key => $schemaContent) {
        if (strpos(basename($file), $key) !== false) {
            $content = file_get_contents($file);
            $content = preg_replace('/public function up\(\): void\s*\{.*?\}/s', $schemaContent, $content);
            file_put_contents($file, $content);
            echo "Fixed migration: " . basename($file) . "\n";
            break;
        }
    }
}
