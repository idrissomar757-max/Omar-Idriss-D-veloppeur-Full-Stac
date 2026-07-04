<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    //

    protected $fillable = ['title', 'slug', 'description', 'icon', 'price_range', 'is_active', 'sort_order'];

    public function transactions() { return $this->hasMany(Transaction::class); }
}
