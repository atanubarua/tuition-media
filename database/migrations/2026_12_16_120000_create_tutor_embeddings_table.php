<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One embedding per tutor profile, for search by meaning.
     *
     * The vector is stored packed as 32-bit floats (about 3 KB for 768
     * dimensions) rather than JSON, so thousands of them can be read and
     * compared in PHP quickly. content_hash lets the embedding job skip
     * profiles whose text has not changed.
     */
    public function up(): void
    {
        Schema::create('tutor_embeddings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tutor_profile_id')->unique()->constrained('tutor_profiles')->cascadeOnDelete();
            $table->string('model', 100);
            $table->char('content_hash', 64);
            $table->binary('vector');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tutor_embeddings');
    }
};
