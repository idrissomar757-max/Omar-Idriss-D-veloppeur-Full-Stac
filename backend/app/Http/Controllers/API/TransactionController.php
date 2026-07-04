<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    public function index()
    {
        return response()->json(Transaction::all(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'amount' => 'required|numeric',
            'type' => 'required|string|max:50',
            'status' => 'nullable|string|max:50',
            'description' => 'nullable|string',
        ]);
        
        $transaction = Transaction::create($validated);
        return response()->json($transaction, 201);
    }

    public function show($id)
    {
        $transaction = Transaction::find($id);
        if (!$transaction) return response()->json(['message' => 'Non trouvé'], 404);
        
        return response()->json($transaction, 200);
    }

    public function update(Request $request, $id)
    {
        $transaction = Transaction::find($id);
        if (!$transaction) return response()->json(['message' => 'Non trouvé'], 404);

        $validated = $request->validate([
            'amount' => 'nullable|numeric',
            'type' => 'nullable|string|max:50',
            'status' => 'nullable|string|max:50',
            'description' => 'nullable|string',
        ]);
        $transaction->update($validated);
        return response()->json($transaction, 200);
    }

    public function destroy($id)
    {
        $transaction = Transaction::find($id);
        if (!$transaction) return response()->json(['message' => 'Non trouvé'], 404);

        $transaction->delete();
        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}