<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TransactionController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Transaction::visibleTo($request->user())->get(), 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'request_id' => ['nullable', 'integer', Rule::exists('client_requests', 'id')->where('user_id', $request->input('user_id'))],
            'service_id' => 'nullable|integer|exists:services,id',
            'amount' => 'required|numeric|min:0|max:99999999.99|decimal:0,2',
            'currency' => 'sometimes|required|string|size:3|uppercase',
            'status' => 'sometimes|required|in:PAID,PENDING,CANCELLED',
            'paid_at' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        $transaction = Transaction::create($validated);

        return response()->json($transaction->refresh(), 201);
    }

    public function show(Request $request, $id)
    {
        $transaction = Transaction::visibleTo($request->user())->find($id);
        if (! $transaction) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        return response()->json($transaction, 200);
    }

    public function update(Request $request, $id)
    {
        $transaction = Transaction::visibleTo($request->user())->find($id);
        if (! $transaction) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $validated = $request->validate([
            'user_id' => 'missing',
            'request_id' => ['nullable', 'integer', Rule::exists('client_requests', 'id')->where('user_id', $transaction->user_id)],
            'service_id' => 'nullable|integer|exists:services,id',
            'amount' => 'sometimes|required|numeric|min:0|max:99999999.99|decimal:0,2',
            'currency' => 'sometimes|required|string|size:3|uppercase',
            'status' => 'sometimes|required|in:PAID,PENDING,CANCELLED',
            'paid_at' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);
        $transaction->update($validated);

        return response()->json($transaction, 200);
    }

    public function destroy(Request $request, $id)
    {
        $transaction = Transaction::visibleTo($request->user())->find($id);
        if (! $transaction) {
            return response()->json(['message' => 'Non trouvé'], 404);
        }

        $transaction->delete();

        return response()->json(['message' => 'Supprimé avec succès'], 200);
    }
}
