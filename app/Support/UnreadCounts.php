<?php

namespace App\Support;

use App\Models\Conversation;
use App\Models\Notification;
use App\Models\User;

/**
 * Single source of truth for a user's unread badge counts. Used both by the
 * Inertia shared props (initial render) and the lightweight polling endpoint.
 */
class UnreadCounts
{
    public static function messagesFor(User $user): int
    {
        if ($user->role === User::ROLE_ADMIN) {
            return (int) Conversation::sum('admin_unread_count');
        }

        return (int) (Conversation::where('user_id', $user->id)->value('user_unread_count') ?? 0);
    }

    public static function notificationsFor(User $user): int
    {
        return Notification::where('user_id', $user->id)->whereNull('read_at')->count();
    }
}
