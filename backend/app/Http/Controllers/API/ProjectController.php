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
            'content' => 'nullable|string',
            'technologies' => 'nullable|array',
            'github_url' => 'nullable|url',
            'demo_url' => 'nullable|url',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
            'type' => 'nullable|string|in:DESKTOP,WEB,CAMPUS',
            'cover_image' => 'nullable|image|max:2048',
        ]);
        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('projects', 'public');
        }
        $project = Project::create($validated);
        return response()->json($project, 201);
    }
    public function update(Request $request, $id) {
        $project = Project::find($id);
        if (!$project) return response()->json(['message' => 'Not Found'], 404);
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|unique:projects,slug,'.$project->id,
            'description' => 'sometimes|string',
            'content' => 'nullable|string',
            'technologies' => 'nullable|array',
            'github_url' => 'nullable|url',
            'demo_url' => 'nullable|url',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
            'type' => 'nullable|string|in:DESKTOP,WEB,CAMPUS',
            'cover_image' => 'nullable|image|max:2048',
        ]);
        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('projects', 'public');
        }
        $project->update($validated);
        return response()->json($project, 200);
    }
    public function destroy($id) {
        $project = Project::find($id);
        if (!$project) return response()->json(['message' => 'Not Found'], 404);
        $project->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}