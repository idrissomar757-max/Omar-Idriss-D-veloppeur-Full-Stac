<?php
namespace App\Http\Controllers\API;
use App\Http\Controllers\Controller;
use App\Models\Profile;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function index() { return response()->json(Profile::all(), 200); }
    public function show($id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        return response()->json($profile, 200);
    }
    public function store(Request $request) {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'bio' => 'nullable|string',
            'avatar' => 'nullable|image|max:2048',
            'cv_path' => 'nullable|file|mimes:pdf|max:5000',
            'github_url' => 'nullable|url',
            'linkedin_url' => 'nullable|url',
            'twitter_url' => 'nullable|url',
            'location' => 'nullable|string',
            'available_for_hire' => 'boolean',
        ]);
        if ($request->hasFile('avatar')) $validated['avatar'] = $request->file('avatar')->store('avatars', 'public');
        if ($request->hasFile('cv_path')) $validated['cv_path'] = $request->file('cv_path')->store('cvs', 'public');
        $profile = Profile::create($validated);
        return response()->json($profile, 201);
    }
    public function update(Request $request, $id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        
        // Vérifier que l'utilisateur ne modifie pas le user_id
        if ($request->has('user_id') && $request->user_id != $profile->user_id) {
            return response()->json(['message' => 'Non autorisé'], 403);
        }
        
        $validated = $request->validate([
            'bio' => 'nullable|string',
            'avatar' => 'nullable|image|max:2048',
            'cv_path' => 'nullable|file|mimes:pdf|max:5000',
            'github_url' => 'nullable|url',
            'linkedin_url' => 'nullable|url',
            'twitter_url' => 'nullable|url',
            'location' => 'nullable|string',
            'available_for_hire' => 'boolean',
        ]);
        if ($request->hasFile('avatar')) $validated['avatar'] = $request->file('avatar')->store('avatars', 'public');
        if ($request->hasFile('cv_path')) $validated['cv_path'] = $request->file('cv_path')->store('cvs', 'public');
        $profile->update($validated);
        return response()->json($profile, 200);
    }
    public function destroy($id) {
        $profile = Profile::find($id);
        if (!$profile) return response()->json(['message' => 'Not Found'], 404);
        $profile->delete();
        return response()->json(['message' => 'Deleted successfully'], 200);
    }
}