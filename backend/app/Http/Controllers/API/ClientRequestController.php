<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ClientRequest;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClientRequestController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(ClientRequest::visibleTo($request->user())->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => ['sometimes', 'required', 'integer', 'exists:users,id', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'status' => ['sometimes', 'required', Rule::in($request->user()->can('admin') ? ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'CANCELLED'] : ['PENDING'])],
            'files' => 'nullable|array|max:20',
            'files.*' => 'string|max:2048',
        ]);
        $validated['user_id'] ??= $request->user()->id;

        $clientRequest = ClientRequest::create($validated);

        return response()->json($clientRequest->refresh(), 201);
    }

    public function show(Request $request, $id)
    {
        $clientRequest = ClientRequest::visibleTo($request->user())->find($id);
        if (! $clientRequest) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($clientRequest, 200);
    }

    public function update(Request $request, $id)
    {
        $clientRequest = ClientRequest::visibleTo($request->user())->find($id);
        if (! $clientRequest) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'missing',
            'title' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|required|string',
            'status' => ['sometimes', 'required', 'in:PENDING,IN_PROGRESS,DELIVERED,CANCELLED', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'files' => 'nullable|array|max:20',
            'files.*' => 'string|max:2048',
        ]);
        $clientRequest->update($validated);

        return response()->json($clientRequest, 200);
    }

    public function destroy(Request $request, $id)
    {
        $clientRequest = ClientRequest::visibleTo($request->user())->find($id);
        if (! $clientRequest) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $clientRequest->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
