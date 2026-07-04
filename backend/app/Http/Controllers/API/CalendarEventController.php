<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\CalendarEvent;
use Illuminate\Http\Request;

class CalendarEventController extends Controller
{
    public function index()
    {
        return response()->json(CalendarEvent::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'required|date',
            'end_at' => 'nullable|date',
            'type' => 'required|in:MEETING,DEADLINE,DELIVERY',
            'color' => 'nullable|string|max:20',
        ]);
        
        $calendarEvent = CalendarEvent::create($validated);
        return response()->json($calendarEvent, 201);
    }

    public function show($id)
    {
        $calendarEvent = CalendarEvent::find($id);
        if (!$calendarEvent) return response()->json(['message' => 'Not Found'], 404);
        
        return response()->json($calendarEvent, 200);
    }

    public function update(Request $request, $id)
    {
        $calendarEvent = CalendarEvent::find($id);
        if (!$calendarEvent) return response()->json(['message' => 'Not Found'], 404);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'required|date',
            'end_at' => 'nullable|date',
            'type' => 'required|in:MEETING,DEADLINE,DELIVERY',
            'color' => 'nullable|string|max:20',
        ]);
        $calendarEvent->update($validated);
        return response()->json($calendarEvent, 200);
    }

    public function destroy($id)
    {
        $calendarEvent = CalendarEvent::find($id);
        if (!$calendarEvent) return response()->json(['message' => 'Not Found'], 404);

        $calendarEvent->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}