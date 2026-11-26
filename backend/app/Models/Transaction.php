<?php

namespace App\Models;

use App\Models\Concerns\VisibleToUser;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use VisibleToUser;

    protected $fillable = ['user_id', 'request_id', 'service_id', 'amount', 'currency', 'status', 'paid_at', 'notes'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function request()
    {
        return $this->belongsTo(ClientRequest::class, 'request_id');
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }
}
