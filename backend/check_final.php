<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Project;
use App\Models\Experience;

echo "=== FINAL STATE ===\n\n";

echo "PROJECTS:\n";
$projects = Project::all();
foreach ($projects as $p) {
    echo "  - " . $p->title . "\n";
}
echo "\nTotal: " . $projects->count() . "\n\n";

echo "EXPERIENCES:\n";
$experiences = Experience::all();
foreach ($experiences as $e) {
    echo "  - " . $e->title . " at " . $e->company . " (" . $e->location . ")\n";
}
echo "\nTotal: " . $experiences->count() . "\n";