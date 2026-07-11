<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Message extends Model
{
    protected $fillable = [
        'conversation_id',
        'sender_id',
        'sender_role',
        'body',
        'read_at',
    ];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::created(function (Message $message): void {
            $conversation = $message->conversation;

            if (! $conversation) {
                return;
            }

            $fromAdmin = $message->sender_role === User::ROLE_ADMIN;

            // Bump ordering key and increment the recipient-side unread counter.
            $conversation->forceFill([
                'last_message_at' => $message->created_at,
            ]);

            if ($fromAdmin) {
                $conversation->increment('user_unread_count');
            } else {
                $conversation->increment('admin_unread_count');
            }

            $conversation->save();

            $message->notifyRecipients($conversation, $fromAdmin);
        });
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    /**
     * Create in-app notifications (which also fan out to web push) for whoever
     * should be alerted about this message.
     */
    protected function notifyRecipients(Conversation $conversation, bool $fromAdmin): void
    {
        $preview = str($this->body)->limit(120)->toString();

        if ($fromAdmin) {
            // Admin → the guardian/tutor. Sender is always shown as "Support".
            Notification::create([
                'user_id' => $conversation->user_id,
                'type' => 'new_message',
                'title' => 'New message from Support',
                'message' => $preview,
                'link' => '/messages',
            ]);

            return;
        }

        // Guardian/tutor → every admin.
        $adminIds = User::query()->where('role', User::ROLE_ADMIN)->pluck('id');
        $senderName = $this->sender?->name ?? 'A user';

        foreach ($adminIds as $adminId) {
            Notification::create([
                'user_id' => $adminId,
                'type' => 'new_message',
                'title' => 'New message from '.$senderName,
                'message' => $preview,
                'link' => '/admin/messages/'.$conversation->id,
            ]);
        }
    }
}
