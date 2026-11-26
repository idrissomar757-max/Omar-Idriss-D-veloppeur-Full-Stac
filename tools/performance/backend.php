<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Public, read-only requests on the local database. No seeding or schema changes.
require __DIR__.'/../../backend/vendor/autoload.php';
$app = require __DIR__.'/../../backend/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
config(['app.debug' => false, 'cache.default' => 'array', 'session.driver' => 'array']);
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$queries = [];
$capture = true;
DB::listen(function ($query) use (&$queries, &$capture) {
    if ($capture) {
        $queries[] = ['sql' => $query->sql, 'bindings' => $query->bindings, 'ms' => $query->time];
    }
});
$label = $argv[1] ?? 'baseline';
$paths = ['/api/profiles', '/api/skills', '/api/experiences', '/api/projects', '/api/services', '/api/testimonials'];
if (in_array('--slug', $argv, true)) {
    $paths[] = '/api/projects/by-slug/clubify';
}
$quantile = function (array $values, float $q) {
    sort($values);

    return round($values[max(0, (int) ceil(count($values) * $q) - 1)], 3);
};
$results = [];
foreach ($paths as $path) {
    $times = [];
    $sqlTimes = [];
    $queryCounts = [];
    for ($sample = 0; $sample < 31; $sample++) {
        $queries = [];
        $request = Request::create($path, 'GET', server: ['HTTP_ACCEPT' => 'application/json']);
        $start = hrtime(true);
        $response = $kernel->handle($request);
        $elapsed = (hrtime(true) - $start) / 1e6;
        $kernel->terminate($request, $response);
        if ($response->getStatusCode() !== 200) {
            throw new RuntimeException($path.' returned '.$response->getStatusCode());
        }
        if ($sample > 0) {
            $times[] = $elapsed;
            $sqlTimes[] = array_sum(array_column($queries, 'ms'));
            $queryCounts[] = count($queries);
        }
    }
    $capture = false;
    $plans = [];
    foreach ($queries as $query) {
        $plan = DB::connection()->getDriverName() === 'sqlite'
            ? DB::select('EXPLAIN QUERY PLAN '.$query['sql'], $query['bindings'])
            : [];
        $plans[] = ['sql' => $query['sql'], 'plan' => $plan];
    }
    $capture = true;
    $decoded = json_decode($response->getContent(), true);
    $results[] = ['path' => $path, 'samples' => count($times), 'p50Ms' => $quantile($times, .5), 'p95Ms' => $quantile($times, .95),
        'sqlP50Ms' => $quantile($sqlTimes, .5), 'sqlP95Ms' => $quantile($sqlTimes, .95), 'maxQueries' => max($queryCounts),
        'responseBytes' => strlen($response->getContent()), 'rows' => array_is_list($decoded) ? count($decoded) : 1, 'queries' => $plans];
}
$report = ['protocol' => '30 warm in-process public requests per route after one discarded warmup; same local SQLite data; includes middleware and JSON serialization, excludes PHP bootstrap and network',
    'php' => PHP_VERSION, 'laravel' => app()->version(), 'results' => $results];
$directory = __DIR__.'/../../reports/performance';
if (! is_dir($directory)) {
    mkdir($directory, 0777, true);
}
file_put_contents($directory.'/'.$label.'-backend.json', json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES).PHP_EOL;
