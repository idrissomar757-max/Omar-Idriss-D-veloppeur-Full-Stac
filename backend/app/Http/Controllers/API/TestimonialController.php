<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Testimonial::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_published', true))
            ->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'nullable|integer|exists:users,id',
            'client_name' => 'required|string|max:255',
            'client_avatar' => 'nullable|string|max:255',
            'content' => 'required|string',
            'rating' => 'nullable|integer|min:1|max:5',
            'is_published' => 'boolean',
        ]);

        $testimonial = Testimonial::create($validated);

        return response()->json($testimonial, 201);
    }

    public function show($id)
    {
        $testimonial = Testimonial::find($id);
        if (! $testimonial) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($testimonial, 200);
    }

    public function update(Request $request, $id)
    {
        $testimonial = Testimonial::find($id);
        if (! $testimonial) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'nullable|integer|exists:users,id',
            'client_name' => 'sometimes|required|string|max:255',
            'client_avatar' => 'nullable|string|max:255',
            'content' => 'sometimes|required|string',
            'rating' => 'nullable|integer|min:1|max:5',
            'is_published' => 'boolean',
        ]);
        $testimonial->update($validated);

        return response()->json($testimonial, 200);
    }

    public function destroy($id)
    {
        $testimonial = Testimonial::find($id);
        if (! $testimonial) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $testimonial->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
