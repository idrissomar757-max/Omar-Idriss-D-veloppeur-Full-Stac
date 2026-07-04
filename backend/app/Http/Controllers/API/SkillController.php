<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Skill;
use Illuminate\Http\Request;

class SkillController extends Controller
{
    public function index()
    {
        $skills = Skill::all()
            ->unique(fn (Skill $skill) => strtolower($skill->name))
            ->values();

        return response()->json($skills, 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'level' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:100',
        ]);
        
        $skill = Skill::create($validated);
        return response()->json($skill, 201);
    }

    public function show($id)
    {
        $skill = Skill::find($id);
        if (!$skill) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($skill, 200);
    }

    public function update(Request $request, $id)
    {
        $skill = Skill::find($id);
        if (!$skill) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'level' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:100',
        ]);
        $skill->update($validated);
        return response()->json($skill, 200);
    }

    public function destroy($id)
    {
        $skill = Skill::find($id);
        if (!$skill) return response()->json(['message' => 'Non trouvé'], 404);

        $skill->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}