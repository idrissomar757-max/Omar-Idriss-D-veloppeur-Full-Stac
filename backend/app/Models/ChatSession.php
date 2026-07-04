<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ChatSession extends Model
{
    //

    protected $fillable = ['user_id', 'session_token', 'messages', 'tokens_used'];
    protected function casts(): array { return ['messages' => 'array']; }

    public function user() { return $this->belongsTo(User::class); }
}
