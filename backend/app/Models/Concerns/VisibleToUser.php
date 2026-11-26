<?php

namespace App\Models\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

trait VisibleToUser
{
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $user->can('admin') ? $query : $query->where('user_id', $user->id);
    }
}
