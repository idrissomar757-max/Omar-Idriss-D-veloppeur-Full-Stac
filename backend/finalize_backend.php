<?php

$baseDir = __DIR__;
$controllersDir = $baseDir . '/app/Http/Controllers/API/';
$routesFile = $baseDir . '/routes/api.php';

// 1. Create AuthController
$authControllerContent = <<<'PHP'
<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'USER',
        ]);

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('auth_token')->plainTextToken
        ], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Les identifiants fournis sont incorrects.'],
            ]);
        }

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('auth_token')->plainTextToken
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Déconnexion réussie']);
    }
}
PHP;
file_put_contents($controllersDir . 'AuthController.php', $authControllerContent);

// 2. Update routes/api.php
$routesContent = <<<'PHP'
<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\ProfileController;
use App\Http\Controllers\API\SkillController;
use App\Http\Controllers\API\ExperienceController;
use App\Http\Controllers\API\ProjectController;
use App\Http\Controllers\API\ServiceController;
use App\Http\Controllers\API\ClientRequestController;
use App\Http\Controllers\API\TransactionController;
use App\Http\Controllers\API\CalendarEventController;
use App\Http\Controllers\API\TestimonialController;
use App\Http\Controllers\API\MessageController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\ChatSessionController;

// Auth Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public API routes (Read-Only usually for portfolio display)
Route::get('/projects', [ProjectController::class, 'index']);
Route::get('/projects/{project}', [ProjectController::class, 'show']);
Route::get('/services', [ServiceController::class, 'index']);
Route::get('/services/{service}', [ServiceController::class, 'show']);
Route::get('/profiles', [ProfileController::class, 'index']);
Route::get('/profiles/{profile}', [ProfileController::class, 'show']);
Route::get('/skills', [SkillController::class, 'index']);
Route::get('/experiences', [ExperienceController::class, 'index']);
Route::get('/testimonials', [TestimonialController::class, 'index']);

// Protected API routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    // Protected operations on standard resources
    Route::apiResource('projects', ProjectController::class)->except(['index', 'show']);
    Route::apiResource('services', ServiceController::class)->except(['index', 'show']);
    Route::apiResource('profiles', ProfileController::class)->except(['index', 'show']);
    Route::apiResource('skills', SkillController::class)->except(['index']);
    Route::apiResource('experiences', ExperienceController::class)->except(['index']);
    Route::apiResource('testimonials', TestimonialController::class)->except(['index']);
    
    // Fully protected resources
    Route::apiResource('requests', ClientRequestController::class);
    Route::apiResource('transactions', TransactionController::class);
    Route::apiResource('calendar-events', CalendarEventController::class);
    Route::apiResource('messages', MessageController::class);
    Route::apiResource('notifications', NotificationController::class);
    Route::apiResource('chat-sessions', ChatSessionController::class);
});
PHP;
file_put_contents($routesFile, $routesContent);

// 3. Update ProjectController for Uploads and Validation
$projectControllerContent = <<<'PHP'
<?php
namespace App\Http\Controllers\API;
use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index() { return response()->json(Project::all(), 200); }
    public function show($id) {
        $project = Project::find($id);
        if (!$project) return response()->json(['message' => 'Not Found'], 404);
        return response()->json($project, 200);
    }
    public function store(Request $request) {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'required|string|unique:projects',
            'description' => 'required|string',
            'cover_image' => 'nullable|image|max:2048',
        ]);
        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('projects', 'public');
        }
        $project = Project::create(array_merge($request->all(), $validated));
        return response()->json($project, 201);
    }
    public function update(Request $request, $id) {
        $project = Project::find($id);
        if (!$project) return response()->json(['message' => 'Not Found'], 404);
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|unique:projects,slug,'.$project->id,
            'cover_image' => 'nullable|image|max:2048',
        ]);
        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('projects', 'public');
        }
        $project->update(array_merge($request->all(), $validated));
        return response()->json($project, 200);
    }
    public function destroy($id) {
        $project = Project::find($id);
        if (!$project) return response()->json(['message' => 'Not Found'], 404);
        $project->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}
PHP;
file_put_contents($controllersDir . 'ProjectController.php', $projectControllerContent);

// 4. Update ProfileController for Uploads
$profileControllerContent = <<<'PHP'
<?php
namespace App\Http\Controllers\API;
use App\Http\Controllers\Controller;
use App\Models\Profile;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function index() { return response()->json(Profile::all(), 200); }
    public function show($id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        return response()->json($profile, 200);
    }
    public function store(Request $request) {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'avatar' => 'nullable|image|max:2048',
            'cv_path' => 'nullable|file|mimes:pdf|max:5000',
        ]);
        if ($request->hasFile('avatar')) $validated['avatar'] = $request->file('avatar')->store('avatars', 'public');
        if ($request->hasFile('cv_path')) $validated['cv_path'] = $request->file('cv_path')->store('cvs', 'public');
        $profile = Profile::create(array_merge($request->all(), $validated));
        return response()->json($profile, 201);
    }
    public function update(Request $request, $id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        $validated = $request->validate([
            'avatar' => 'nullable|image|max:2048',
            'cv_path' => 'nullable|file|mimes:pdf|max:5000',
        ]);
        if ($request->hasFile('avatar')) $validated['avatar'] = $request->file('avatar')->store('avatars', 'public');
        if ($request->hasFile('cv_path')) $validated['cv_path'] = $request->file('cv_path')->store('cvs', 'public');
        $profile->update(array_merge($request->all(), $validated));
        return response()->json($profile, 200);
    }
    public function destroy($id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        $profile->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}
PHP;
file_put_contents($controllersDir . 'ProfileController.php', $profileControllerContent);

echo "Backend finalization setup completed successfully.\n";
