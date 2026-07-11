<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            // The non-admin participant (guardian/tutor). Admins share every thread.
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('participant_role'); // guardian | tutor
            $table->string('subject')->nullable();
            $table->timestamp('last_message_at')->nullable();
            $table->unsignedInteger('admin_unread_count')->default(0);
            $table->unsignedInteger('user_unread_count')->default(0);
            $table->timestamps();

            $table->index('last_message_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conversations');
    }
};
