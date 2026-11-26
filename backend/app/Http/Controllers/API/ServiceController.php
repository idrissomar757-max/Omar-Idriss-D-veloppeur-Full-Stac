<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Service::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_active', true))
            ->orderBy('sort_order')->orderBy('id')->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:services,slug',
            'description' => 'required|string',
            'price_range' => 'nullable|string|max:255',
            'icon' => 'nullable|string|max:100',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $service = Service::create($validated);

        return response()->json($service, 201);
    }

    public function show(Request $request, $id)
    {
        $service = Service::query()
            ->when(! $request->user('sanctum')?->can('admin'), fn ($query) => $query->where('is_active', true))
            ->find($id);
        if (! $service) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($service, 200);
    }

    public function update(Request $request, $id)
    {
        $service = Service::find($id);
        if (! $service) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|required|string|max:255|unique:services,slug,'.$service->id,
            'description' => 'sometimes|required|string',
            'price_range' => 'nullable|string|max:255',
            'icon' => 'nullable|string|max:100',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);
        $service->update($validated);

        return response()->json($service, 200);
    }

    public function destroy($id)
    {
        $service = Service::find($id);
        if (! $service) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $service->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
