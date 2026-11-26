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
            'profile_id' => 'required|integer|exists:profiles,id',
            'name' => 'required|string|max:255',
            'level' => 'sometimes|required|integer|between:0,100',
            'category' => 'nullable|string|max:255',
            'icon_url' => 'nullable|string|max:255',
            'sort_order' => 'integer|min:0',
        ]);

        $skill = Skill::create($validated);

        return response()->json($skill, 201);
    }

    public function show($id)
    {
        $skill = Skill::find($id);
        if (! $skill) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($skill, 200);
    }

    public function update(Request $request, $id)
    {
        $skill = Skill::find($id);
        if (! $skill) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'profile_id' => 'sometimes|required|integer|exists:profiles,id',
            'name' => 'sometimes|required|string|max:255',
            'level' => 'sometimes|required|integer|between:0,100',
            'category' => 'nullable|string|max:255',
            'icon_url' => 'nullable|string|max:255',
            'sort_order' => 'integer|min:0',
        ]);
        $skill->update($validated);

        return response()->json($skill, 200);
    }

    public function destroy($id)
    {
        $skill = Skill::find($id);
        if (! $skill) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $skill->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
