<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Skill extends Model
{
    //

    protected $fillable = ['profile_id', 'name', 'level', 'category', 'icon_url', 'sort_order'];

    protected function casts(): array
    {
        return ['level' => 'integer', 'sort_order' => 'integer'];
    }

    public function profile()
    {
        return $this->belongsTo(Profile::class);
    }
}
