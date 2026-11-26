<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ChatSession;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ChatSessionController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(ChatSession::visibleTo($request->user())->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'missing',
            'session_token' => 'missing',
            'messages' => 'nullable|array|max:200',
            'messages.*.role' => 'required|in:user,assistant,system',
            'messages.*.content' => 'required|string|max:10000',
            'tokens_used' => 'sometimes|required|integer|min:0',
        ]);
        $validated['user_id'] = $request->user()->id;
        $validated['session_token'] = (string) Str::uuid();

        $chatSession = ChatSession::create($validated);

        return response()->json($chatSession->refresh(), 201);
    }

    public function show(Request $request, $id)
    {
        $chatSession = ChatSession::visibleTo($request->user())->find($id);
        if (! $chatSession) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($chatSession, 200);
    }

    public function update(Request $request, $id)
    {
        $chatSession = ChatSession::visibleTo($request->user())->find($id);
        if (! $chatSession) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'missing',
            'session_token' => 'missing',
            'messages' => 'nullable|array|max:200',
            'messages.*.role' => 'required|in:user,assistant,system',
            'messages.*.content' => 'required|string|max:10000',
            'tokens_used' => 'sometimes|required|integer|min:0',
        ]);
        $chatSession->update($validated);

        return response()->json($chatSession, 200);
    }

    public function destroy(Request $request, $id)
    {
        $chatSession = ChatSession::visibleTo($request->user())->find($id);
        if (! $chatSession) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $chatSession->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
