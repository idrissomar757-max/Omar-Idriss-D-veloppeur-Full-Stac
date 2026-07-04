<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ClientRequest;
use Illuminate\Http\Request;

class ClientRequestController extends Controller
{
    public function index()
    {
        return response()->json(ClientRequest::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'status' => 'nullable|string|max:50',
            'budget' => 'nullable|numeric',
            'deadline' => 'nullable|date',
        ]);
        
        $clientRequest = ClientRequest::create($validated);
        return response()->json($clientRequest, 201);
    }

    public function show($id)
    {
        $clientRequest = ClientRequest::find($id);
        if (!$clientRequest) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($clientRequest, 200);
    }

    public function update(Request $request, $id)
    {
        $clientRequest = ClientRequest::find($id);
        if (!$clientRequest) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'status' => 'nullable|string|max:50',
            'budget' => 'nullable|numeric',
            'deadline' => 'nullable|date',
        ]);
        $clientRequest->update($validated);
        return response()->json($clientRequest, 200);
    }

    public function destroy($id)
    {
        $clientRequest = ClientRequest::find($id);
        if (!$clientRequest) return response()->json(['message' => 'Non trouvé'], 404);

        $clientRequest->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}