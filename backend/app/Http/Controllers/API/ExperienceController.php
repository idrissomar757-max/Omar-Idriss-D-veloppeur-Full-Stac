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
            'profile_id' => 'required|integer|exists:profiles,id',
            'type' => 'required|in:JOB,EDUCATION',
            'title' => 'required|string|max:255',
            'company' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'is_current' => 'boolean',
        ]);

        $experience = Experience::create($validated);

        return response()->json($experience, 201);
    }

    public function show($id)
    {
        $experience = Experience::find($id);
        if (! $experience) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($experience, 200);
    }

    public function update(Request $request, $id)
    {
        $experience = Experience::find($id);
        if (! $experience) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $startDateRules = ['sometimes', 'required', 'date'];
        if ($request->filled('end_date')) {
            $startDateRules[] = 'before_or_equal:end_date';
        } elseif (! $request->has('end_date') && $experience->end_date) {
            $startDateRules[] = 'before_or_equal:'.$experience->end_date;
        }

        $validated = $request->validate([
            'profile_id' => 'sometimes|required|integer|exists:profiles,id',
            'type' => 'sometimes|required|in:JOB,EDUCATION',
            'title' => 'sometimes|required|string|max:255',
            'company' => 'sometimes|required|string|max:255',
            'location' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'start_date' => $startDateRules,
            'end_date' => 'nullable|date|after_or_equal:'.($request->has('start_date') ? 'start_date' : $experience->start_date),
            'is_current' => 'boolean',
        ]);
        $experience->update($validated);

        return response()->json($experience, 200);
    }

    public function destroy($id)
    {
        $experience = Experience::find($id);
        if (! $experience) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $experience->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
