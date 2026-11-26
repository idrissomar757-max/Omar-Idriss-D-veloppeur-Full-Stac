<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\CalendarEvent;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CalendarEventController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(CalendarEvent::visibleTo($request->user())->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => ['sometimes', 'required', 'integer', 'exists:users,id', Rule::prohibitedIf(! $request->user()->can('admin'))],
            'request_id' => ['nullable', 'integer', Rule::exists('client_requests', 'id')->where('user_id', $request->user()->can('admin') ? $request->input('user_id', $request->user()->id) : $request->user()->id)],
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'required|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
            'type' => 'required|in:MEETING,DEADLINE,DELIVERY',
            'color' => 'nullable|string|max:20',
        ]);
        $validated['user_id'] ??= $request->user()->id;

        $calendarEvent = CalendarEvent::create($validated);

        return response()->json($calendarEvent, 201);
    }

    public function show(Request $request, $id)
    {
        $calendarEvent = CalendarEvent::visibleTo($request->user())->find($id);
        if (! $calendarEvent) {
            return response()->json(['message' => 'Not Found'], 404);
        }

        return response()->json($calendarEvent, 200);
    }

    public function update(Request $request, $id)
    {
        $calendarEvent = CalendarEvent::visibleTo($request->user())->find($id);
        if (! $calendarEvent) {
            return response()->json(['message' => 'Not Found'], 404);
        }

        $startDateRules = ['sometimes', 'required', 'date'];
        if ($request->filled('end_at')) {
            $startDateRules[] = 'before_or_equal:end_at';
        } elseif (! $request->has('end_at') && $calendarEvent->end_at) {
            $startDateRules[] = 'before_or_equal:'.$calendarEvent->end_at;
        }

        $validated = $request->validate([
            'user_id' => 'missing',
            'request_id' => ['nullable', 'integer', Rule::exists('client_requests', 'id')->where('user_id', $calendarEvent->user_id)],
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => $startDateRules,
            'end_at' => 'nullable|date|after_or_equal:'.($request->has('start_at') ? 'start_at' : $calendarEvent->start_at),
            'type' => 'sometimes|required|in:MEETING,DEADLINE,DELIVERY',
            'color' => 'nullable|string|max:20',
        ]);
        $calendarEvent->update($validated);

        return response()->json($calendarEvent, 200);
    }

    public function destroy(Request $request, $id)
    {
        $calendarEvent = CalendarEvent::visibleTo($request->user())->find($id);
        if (! $calendarEvent) {
            return response()->json(['message' => 'Not Found'], 404);
        }

        $calendarEvent->delete();

        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}
