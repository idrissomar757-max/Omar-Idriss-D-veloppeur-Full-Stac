<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function index()
    {
        return response()->json(Testimonial::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'author_name' => 'required|string|max:255',
            'author_title' => 'nullable|string|max:255',
            'content' => 'required|string',
            'rating' => 'nullable|integer|min:1|max:5',
            'is_featured' => 'boolean',
        ]);
        
        $testimonial = Testimonial::create($validated);
        return response()->json($testimonial, 201);
    }

    public function show($id)
    {
        $testimonial = Testimonial::find($id);
        if (!$testimonial) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($testimonial, 200);
    }

    public function update(Request $request, $id)
    {
        $testimonial = Testimonial::find($id);
        if (!$testimonial) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'author_name' => 'nullable|string|max:255',
            'author_title' => 'nullable|string|max:255',
            'content' => 'nullable|string',
            'rating' => 'nullable|integer|min:1|max:5',
            'is_featured' => 'boolean',
        ]);
        $testimonial->update($validated);
        return response()->json($testimonial, 200);
    }

    public function destroy($id)
    {
        $testimonial = Testimonial::find($id);
        if (!$testimonial) return response()->json(['message' => 'Non trouvé'], 404);

        $testimonial->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}