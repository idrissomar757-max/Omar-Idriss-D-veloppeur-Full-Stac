<?php

$migrationsDir = __DIR__ . '/database/migrations/';
$modelsDir = __DIR__ . '/app/Models/';

$schemas = [
    'create_users_table' => <<<'PHP'
Schema::create('users', function (Blueprint $table) {
    $table->id();
    $table->string('name');
    $table->string('email')->unique();
    $table->string('password');
    $table->enum('role', ['ADMIN', 'USER'])->default('USER');
    $table->string('avatar')->nullable();
    $table->string('two_factor_secret')->nullable();
    $table->boolean('is_active')->default(true);
    $table->timestamps();
});
PHP,
    'create_profiles_table' => <<<'PHP'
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
PHP,
    'create_skills_table' => <<<'PHP'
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
PHP,
    'create_experiences_table' => <<<'PHP'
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
PHP,
    'create_projects_table' => <<<'PHP'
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
PHP,
    'create_services_table' => <<<'PHP'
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
PHP,
    'create_client_requests_table' => <<<'PHP'
Schema::create('client_requests', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
    $table->string('title');
    $table->text('description');
    $table->enum('status', ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'CANCELLED'])->default('PENDING');
    $table->json('files')->nullable();
    $table->timestamps();
});
PHP,
    'create_transactions_table' => <<<'PHP'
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
PHP,
    'create_calendar_events_table' => <<<'PHP'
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
PHP,
    'create_testimonials_table' => <<<'PHP'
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
PHP,
    'create_messages_table' => <<<'PHP'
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
PHP,
    'create_notifications_table' => <<<'PHP'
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
PHP,
    'create_chat_sessions_table' => <<<'PHP'
Schema::create('chat_sessions', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
    $table->string('session_token')->unique();
    $table->json('messages')->nullable();
    $table->integer('tokens_used')->default(0);
    $table->timestamps();
});
PHP
];

// Update Migrations
$files = glob($migrationsDir . '*.php');
foreach ($files as $file) {
    foreach ($schemas as $key => $schemaContent) {
        if (strpos(basename($file), $key) !== false) {
            $content = file_get_contents($file);
            $content = preg_replace('/Schema::create\(.*?\);/s', $schemaContent, $content);
            file_put_contents($file, $content);
            echo "Updated migration: " . basename($file) . "\n";
            break;
        }
    }
}

// Update Models
$models = [
    'User' => [
        'fillable' => "['name', 'email', 'password', 'role', 'avatar', 'two_factor_secret', 'is_active']",
        'relations' => "
    public function profile() { return \$this->hasOne(Profile::class); }
    public function requests() { return \$this->hasMany(ClientRequest::class, 'user_id'); }
    public function transactions() { return \$this->hasMany(Transaction::class); }
    public function calendarEvents() { return \$this->hasMany(CalendarEvent::class); }
    public function testimonials() { return \$this->hasMany(Testimonial::class); }
    public function messages() { return \$this->hasMany(Message::class); }
    public function notifications() { return \$this->hasMany(Notification::class); }
    public function chatSessions() { return \$this->hasMany(ChatSession::class); }"
    ],
    'Profile' => [
        'fillable' => "['user_id', 'bio', 'avatar', 'cv_path', 'github_url', 'linkedin_url', 'twitter_url', 'location', 'available_for_hire']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }
    public function skills() { return \$this->hasMany(Skill::class); }
    public function experiences() { return \$this->hasMany(Experience::class); }"
    ],
    'Skill' => [
        'fillable' => "['profile_id', 'name', 'level', 'category', 'icon_url', 'sort_order']",
        'relations' => "
    public function profile() { return \$this->belongsTo(Profile::class); }"
    ],
    'Experience' => [
        'fillable' => "['profile_id', 'type', 'title', 'company', 'location', 'start_date', 'end_date', 'description']",
        'relations' => "
    public function profile() { return \$this->belongsTo(Profile::class); }"
    ],
    'Project' => [
        'fillable' => "['title', 'slug', 'description', 'content', 'cover_image', 'technologies', 'github_url', 'demo_url', 'is_featured', 'is_published', 'sort_order']",
        'relations' => "",
        'casts' => "['technologies' => 'array', 'is_featured' => 'boolean', 'is_published' => 'boolean']"
    ],
    'Service' => [
        'fillable' => "['title', 'slug', 'description', 'icon', 'price_range', 'is_active', 'sort_order']",
        'relations' => "
    public function transactions() { return \$this->hasMany(Transaction::class); }"
    ],
    'ClientRequest' => [
        'fillable' => "['user_id', 'title', 'description', 'status', 'files']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }
    public function transactions() { return \$this->hasMany(Transaction::class, 'request_id'); }
    public function calendarEvents() { return \$this->hasMany(CalendarEvent::class, 'request_id'); }",
        'casts' => "['files' => 'array']"
    ],
    'Transaction' => [
        'fillable' => "['user_id', 'request_id', 'service_id', 'amount', 'currency', 'status', 'paid_at', 'notes']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }
    public function request() { return \$this->belongsTo(ClientRequest::class, 'request_id'); }
    public function service() { return \$this->belongsTo(Service::class); }"
    ],
    'CalendarEvent' => [
        'fillable' => "['user_id', 'request_id', 'title', 'description', 'start_at', 'end_at', 'type', 'color']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }
    public function request() { return \$this->belongsTo(ClientRequest::class, 'request_id'); }"
    ],
    'Testimonial' => [
        'fillable' => "['user_id', 'client_name', 'client_avatar', 'content', 'rating', 'is_published']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }"
    ],
    'Message' => [
        'fillable' => "['user_id', 'name', 'email', 'subject', 'message', 'source', 'is_read', 'replied_at']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }"
    ],
    'Notification' => [
        'fillable' => "['user_id', 'type', 'title', 'body', 'data', 'read_at']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }",
        'casts' => "['data' => 'array']"
    ],
    'ChatSession' => [
        'fillable' => "['user_id', 'session_token', 'messages', 'tokens_used']",
        'relations' => "
    public function user() { return \$this->belongsTo(User::class); }",
        'casts' => "['messages' => 'array']"
    ]
];

foreach ($models as $name => $data) {
    $file = $modelsDir . $name . '.php';
    if (file_exists($file)) {
        $content = file_get_contents($file);
        
        $inserts = "\n    protected \$fillable = " . $data['fillable'] . ";\n";
        if (isset($data['casts'])) {
            $inserts .= "    protected function casts(): array { return " . $data['casts'] . "; }\n";
        }
        $inserts .= $data['relations'] . "\n";

        $pos = strrpos($content, '}');
        if ($pos !== false) {
            $content = substr_replace($content, $inserts . '}', $pos, 1);
            file_put_contents($file, $content);
            echo "Updated model: $name\n";
        }
    }
}
echo "Schema build complete!\n";
