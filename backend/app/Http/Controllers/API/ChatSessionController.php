<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ChatSession;
use Illuminate\Http\Request;

class ChatSessionController extends Controller
{
    public function index()
    {
        return response()->json(ChatSession::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'status' => 'nullable|string|max:50',
        ]);
        
        $chatSession = ChatSession::create($validated);
        return response()->json($chatSession, 201);
    }

    public function show($id)
    {
        $chatSession = ChatSession::find($id);
        if (!$chatSession) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($chatSession, 200);
    }

    public function update(Request $request, $id)
    {
        $chatSession = ChatSession::find($id);
        if (!$chatSession) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'status' => 'nullable|string|max:50',
        ]);
        $chatSession->update($validated);
        return response()->json($chatSession, 200);
    }

    public function destroy($id)
    {
        $chatSession = ChatSession::find($id);
        if (!$chatSession) return response()->json(['message' => 'Non trouvé'], 404);

        $chatSession->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}