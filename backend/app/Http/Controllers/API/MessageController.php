<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function index()
    {
        return response()->json(Message::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'    => 'required|string|max:100',
            'email'   => 'required|email|max:255',
            'subject' => 'nullable|string|max:200',
            'message' => 'required|string|min:10',
            'source'  => 'nullable|in:CONTACT,CHATBOT',
        ]);

        $message = Message::create($validated);
        return response()->json($message, 201);
    }

    public function show($id)
    {
        $message = Message::find($id);
        if (!$message) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($message, 200);
    }

    public function update(Request $request, $id)
    {
        $message = Message::find($id);
        if (!$message) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'content' => 'nullable|string',
            'is_read' => 'boolean',
        ]);
        $message->update($validated);
        return response()->json($message, 200);
    }

    public function destroy($id)
    {
        $message = Message::find($id);
        if (!$message) return response()->json(['message' => 'Non trouvé'], 404);

        $message->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}