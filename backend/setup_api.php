<?php
$baseDir = __DIR__;
$controllersDir = $baseDir . '/app/Http/Controllers/API/';

$controllers = [
    'Profile', 'Skill', 'Experience', 'Project', 'Service', 
    'ClientRequest', 'Transaction', 'CalendarEvent', 'Testimonial', 
    'Message', 'Notification', 'ChatSession'
];

foreach ($controllers as $model) {
    $controllerName = $model . 'Controller';
    $filePath = $controllersDir . $controllerName . '.php';
    
    $varName = lcfirst($model); // e.g. profile
    
    $content = <<<PHP
<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\\{$model};
use Illuminate\Http\Request;

class {$controllerName} extends Controller
{
    public function index()
    {
        return response()->json({$model}::all(), 200);
    }

    public function store(Request \$request)
    {
        \$validated = \$request->validate([
            // Validation rules to be defined
        ]);
        
        \${$varName} = {$model}::create(\$request->all());
        return response()->json(\${$varName}, 201);
    }

    public function show(\$id)
    {
        \${$varName} = {$model}::find(\$id);
        if (!\${$varName}) return response()->json(['message' => 'Not Found'], 404);
        
        return response()->json(\${$varName}, 200);
    }

    public function update(Request \$request, \$id)
    {
        \${$varName} = {$model}::find(\$id);
        if (!\${$varName}) return response()->json(['message' => 'Not Found'], 404);

        \${$varName}->update(\$request->all());
        return response()->json(\${$varName}, 200);
    }

    public function destroy(\$id)
    {
        \${$varName} = {$model}::find(\$id);
        if (!\${$varName}) return response()->json(['message' => 'Not Found'], 404);

        \${$varName}->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}
PHP;
    file_put_contents($filePath, $content);
}
echo "Controllers fixed!\n";
