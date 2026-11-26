<?php

namespace App\Models;

use App\Models\Concerns\VisibleToUser;
use Illuminate\Database\Eloquent\Model;

class ClientRequest extends Model
{
    use VisibleToUser;

    protected $fillable = ['user_id', 'title', 'description', 'status', 'files'];

    protected function casts(): array
    {
        return ['files' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class, 'request_id');
    }

    public function calendarEvents()
    {
        return $this->hasMany(CalendarEvent::class, 'request_id');
    }
}
