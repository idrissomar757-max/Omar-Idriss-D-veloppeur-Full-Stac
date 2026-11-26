<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Profile extends Model
{
    //

    protected $fillable = ['user_id', 'bio', 'avatar', 'cv_path', 'github_url', 'linkedin_url', 'twitter_url', 'location', 'available_for_hire'];

    protected function casts(): array
    {
        return ['available_for_hire' => 'boolean'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function skills()
    {
        return $this->hasMany(Skill::class);
    }

    public function experiences()
    {
        return $this->hasMany(Experience::class);
    }
}
