<?php

require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Skill;

echo "--- TEST CRUD ---\n";
// READ
$user = User::where('email', 'admin@example.com')->first();
echo "READ: Found user: " . $user->name . "\n";

// UPDATE
$user->name = 'Admin Updated';
$user->save();
echo "UPDATE: User name is now: " . User::find($user->id)->name . "\n";

// DELETE
$skill = Skill::first();
$skill_id = $skill->id;
$skill->delete();
$deleted = Skill::find($skill_id);
echo "DELETE: Skill deleted? " . ($deleted ? 'No' : 'Yes') . "\n";
