<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Notification::visibleTo($request->user())->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'type' => 'required|string|max:255',
            'title' => 'required|string|max:255',
            'body' => 'required|string',
            'data' => 'nullable|array',
            'read_at' => 'nullable|date',
        ]);

        $notification = Notification::create($validated);

        return response()->json($notification, 201);
    }

    public function show(Request $request, $id)
    {
        $notification = Notification::visibleTo($request->user())->find($id);
        if (! $notification) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($notification, 200);
    }

    public function update(Request $request, $id)
    {
        $notification = Notification::visibleTo($request->user())->find($id);
        if (! $notification) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'missing',
            'type' => ['sometimes', 'required', 'string', 'max:255', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'title' => ['sometimes', 'required', 'string', 'max:255', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'body' => ['sometimes', 'required', 'string', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'data' => ['nullable', 'array', Rule::when(! $request->user()->can('admin'), 'missing')],
            'read_at' => 'nullable|date',
        ]);
        $notification->update($validated);

        return response()->json($notification, 200);
    }

    public function destroy(Request $request, $id)
    {
        $notification = Notification::visibleTo($request->user())->find($id);
        if (! $notification) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $notification->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
