<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../backend/vendor/autoload.php';
$app = require __DIR__.'/../../backend/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$database = realpath(__DIR__.'/../../.performance/qa-audit.sqlite');
if (! $database || ! str_contains(str_replace('\\', '/', $database), '/.performance/qa-audit.sqlite')) {
    throw new RuntimeException('The isolated QA database is required.');
}
config([
    'database.default' => 'sqlite',
    'database.connections.sqlite.database' => $database,
    'database.connections.sqlite.url' => null,
    'cache.default' => 'array',
    'session.driver' => 'array',
    'mail.default' => 'array',
    'queue.default' => 'sync',
    'app.debug' => false,
]);
DB::purge('sqlite');
header('X-QA-Database: isolated');
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/__qa/health') {
    header('Content-Type: application/json');
    echo json_encode(['isolated' => true, 'projects' => DB::table('projects')->count()]);

    return;
}
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$request = Request::capture();
$response = $kernel->handle($request);
$response->send();
$kernel->terminate($request, $response);
