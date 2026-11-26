<?php

namespace App\Models;

use App\Models\Concerns\VisibleToUser;
use Illuminate\Database\Eloquent\Model;

class ChatSession extends Model
{
    use VisibleToUser;

    protected $fillable = ['user_id', 'session_token', 'messages', 'tokens_used'];

    protected function casts(): array
    {
        return ['messages' => 'array', 'tokens_used' => 'integer'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
