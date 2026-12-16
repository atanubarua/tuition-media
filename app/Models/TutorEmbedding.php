<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TutorEmbedding extends Model
{
    protected $fillable = ['tutor_profile_id', 'model', 'content_hash', 'vector'];

    protected $hidden = ['vector'];

    public function tutorProfile(): BelongsTo
    {
        return $this->belongsTo(TutorProfile::class);
    }
}
