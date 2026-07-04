<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Experience;

// Delete ALL experiences
echo "Deleting all experiences...\n";
$deleted = Experience::where('id', '>=', 7)->delete();
echo "Deleted " . $deleted . " experiences\n\n";

// Verify
$experiences = Experience::all();
echo "Remaining experiences: " . $experiences->count() . "\n";
foreach ($experiences as $exp) {
    echo "  - ID " . $exp->id . ": " . $exp->title . " at " . $exp->company . "\n";
}

echo "\nNow run: php artisan db:seed --class=DatabaseSeeder\n";