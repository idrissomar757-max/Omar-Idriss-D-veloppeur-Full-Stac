<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    //

    protected $fillable = ['title', 'slug', 'description', 'content', 'cover_image', 'technologies', 'github_url', 'demo_url', 'is_featured', 'is_published', 'sort_order', 'type'];
    protected function casts(): array { return ['technologies' => 'array', 'is_featured' => 'boolean', 'is_published' => 'boolean']; }

}
