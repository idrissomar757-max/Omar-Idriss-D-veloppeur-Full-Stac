<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Experience;
use Illuminate\Http\Request;

class ExperienceController extends Controller
{
    public function index()
    {
        $experiences = Experience::all()
            ->unique(fn (Experience $experience) => implode('|', [
                strtolower($experience->title),
                strtolower($experience->company),
                $experience->start_date,
            ]))
            ->values();

        return response()->json($experiences, 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'company' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date',
            'is_current' => 'boolean',
        ]);
        
        $experience = Experience::create($validated);
        return response()->json($experience, 201);
    }

    public function show($id)
    {
        $experience = Experience::find($id);
        if (!$experience) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($experience, 200);
    }

    public function update(Request $request, $id)
    {
        $experience = Experience::find($id);
        if (!$experience) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'company' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'is_current' => 'boolean',
        ]);
        $experience->update($validated);
        return response()->json($experience, 200);
    }

    public function destroy($id)
    {
        $experience = Experience::find($id);
        if (!$experience) return response()->json(['message' => 'Non trouvé'], 404);

        $experience->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}