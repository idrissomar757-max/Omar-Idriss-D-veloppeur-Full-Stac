<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Experience extends Model
{
    //

    protected $fillable = ['profile_id', 'type', 'title', 'company', 'location', 'start_date', 'end_date', 'is_current', 'description'];

    protected function casts(): array
    {
        return ['is_current' => 'boolean'];
    }

    public function profile()
    {
        return $this->belongsTo(Profile::class);
    }
}
