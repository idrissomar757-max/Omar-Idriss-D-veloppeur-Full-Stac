<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    //

    protected $fillable = ['user_id', 'name', 'email', 'subject', 'message', 'source', 'is_read', 'replied_at'];

    protected function casts(): array
    {
        return ['is_read' => 'boolean', 'replied_at' => 'datetime'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
