<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MessageController extends Controller
{
    /**
     * Show the current guardian/tutor's single support thread.
     */
    public function show(Request $request): Response
    {
        $user = $request->user();
        abort_unless(in_array($user->role, [User::ROLE_GUARDIAN, User::ROLE_TUTOR], true), 403);

        $conversation = Conversation::forUser($user);

        $this->markReadForUser($conversation);

        return Inertia::render('messages/index', [
            'messages' => $this->serializeMessages($conversation),
        ]);
    }

    /**
     * Send a message from the guardian/tutor to Support.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(in_array($user->role, [User::ROLE_GUARDIAN, User::ROLE_TUTOR], true), 403);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $conversation = Conversation::forUser($user);

        $conversation->messages()->create([
            'sender_id' => $user->id,
            'sender_role' => $user->role,
            'body' => $validated['body'],
        ]);

        return back();
    }

    private function markReadForUser(Conversation $conversation): void
    {
        $conversation->messages()
            ->where('sender_role', User::ROLE_ADMIN)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        if ($conversation->user_unread_count !== 0) {
            $conversation->update(['user_unread_count' => 0]);
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function serializeMessages(Conversation $conversation): array
    {
        return $conversation->messages()
            ->orderBy('created_at')
            ->get(['id', 'sender_role', 'body', 'read_at', 'created_at'])
            ->map(fn (Message $message) => [
                'id' => $message->id,
                // Never expose the individual admin's identity to users.
                'from_support' => $message->sender_role === User::ROLE_ADMIN,
                'body' => $message->body,
                'created_at' => $message->created_at,
            ])
            ->all();
    }
}
