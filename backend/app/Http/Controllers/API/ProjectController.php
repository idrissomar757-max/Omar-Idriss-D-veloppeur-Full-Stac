<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Project::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_published', true))
            ->orderBy('sort_order')->orderBy('id')->get(), 200);
    }

    public function show(Request $request, $id)
    {
        $project = Project::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_published', true))
            ->find($id);
        if (! $project) {
            return response()->json(['message' => 'Not Found'], 404);
        }

        return response()->json($project, 200);
    }

    public function showBySlug(Request $request, string $slug)
    {
        $project = Project::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_published', true))
            ->where('slug', $slug)->firstOrFail();

        return response()->json($project);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:projects',
            'description' => 'required|string',
            'content' => 'nullable|string',
            'technologies' => 'nullable|array',
            'technologies.*' => 'string|max:255',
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

    public function update(Request $request, $id)
    {
        $project = Project::find($id);
        if (! $project) {
            return response()->json(['message' => 'Not Found'], 404);
        }
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'slug' => 'sometimes|required|string|max:255|unique:projects,slug,'.$project->id,
            'description' => 'sometimes|string',
            'content' => 'nullable|string',
            'technologies' => 'nullable|array',
            'technologies.*' => 'string|max:255',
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

    public function destroy($id)
    {
        $project = Project::find($id);
        if (! $project) {
            return response()->json(['message' => 'Not Found'], 404);
        }
        $project->delete();

        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}
