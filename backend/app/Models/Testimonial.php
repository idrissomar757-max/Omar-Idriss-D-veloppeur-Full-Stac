<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Testimonial extends Model
{
    //

    protected $fillable = ['user_id', 'client_name', 'client_avatar', 'content', 'rating', 'is_published'];

    public function user() { return $this->belongsTo(User::class); }
}
