<?php

namespace App\Models;

use App\Models\Concerns\VisibleToUser;
use Illuminate\Database\Eloquent\Model;

class CalendarEvent extends Model
{
    use VisibleToUser;

    protected $fillable = ['user_id', 'request_id', 'title', 'description', 'start_at', 'end_at', 'type', 'color'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function request()
    {
        return $this->belongsTo(ClientRequest::class, 'request_id');
    }
}
