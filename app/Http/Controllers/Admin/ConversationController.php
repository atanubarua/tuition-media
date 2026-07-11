<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ConversationController extends Controller
{
    /**
     * Shared inbox: list every guardian/tutor thread.
     */
    public function index(Request $request): Response
    {
        $role = trim($request->string('role')->toString());
        $search = trim($request->string('search')->toString());

        $conversations = Conversation::query()
            ->with(['user:id,name,role', 'latestMessage'])
            ->when(in_array($role, [User::ROLE_GUARDIAN, User::ROLE_TUTOR], true), fn ($q) => $q->where('participant_role', $role))
            ->when($search !== '', fn ($q) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")))
            ->orderByDesc('last_message_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Conversation $c) => $this->serializeConversationSummary($c));

        return Inertia::render('admin/messages/index', [
            'conversations' => $conversations,
            'filters' => ['role' => $role, 'search' => $search],
        ]);
    }

    /**
     * Show one thread (partial reload target reuses `index`).
     */
    public function show(Request $request, Conversation $conversation): Response
    {
        $this->markReadForAdmin($conversation);

        $role = trim($request->string('role')->toString());
        $search = trim($request->string('search')->toString());

        $conversations = Conversation::query()
            ->with(['user:id,name,role', 'latestMessage'])
            ->when(in_array($role, [User::ROLE_GUARDIAN, User::ROLE_TUTOR], true), fn ($q) => $q->where('participant_role', $role))
            ->when($search !== '', fn ($q) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")))
            ->orderByDesc('last_message_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Conversation $c) => $this->serializeConversationSummary($c));

        $conversation->load('user:id,name,role');

        return Inertia::render('admin/messages/index', [
            'conversations' => $conversations,
            'filters' => ['role' => $role, 'search' => $search],
            'active' => [
                'id' => $conversation->id,
                'user' => [
                    'id' => $conversation->user->id,
                    'name' => $conversation->user->name,
                    'role' => $conversation->user->role,
                ],
                'messages' => $this->serializeMessages($conversation),
            ],
        ]);
    }

    /**
     * Reply to an existing thread as Support.
     */
    public function reply(Request $request, Conversation $conversation): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'sender_role' => User::ROLE_ADMIN,
            'body' => $validated['body'],
        ]);

        return back();
    }

    /**
     * Typeahead for the "New message" dialog: guardians/tutors by name or phone.
     */
    public function searchUsers(Request $request): JsonResponse
    {
        $term = trim($request->string('q')->toString());

        $users = User::query()
            ->whereIn('role', [User::ROLE_GUARDIAN, User::ROLE_TUTOR])
            ->when($term !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%")
            ))
            ->orderBy('name')
            ->limit(15)
            ->get(['id', 'name', 'phone', 'role']);

        return response()->json(['users' => $users]);
    }

    /**
     * Admin-initiated: open (or reuse) a thread with a chosen guardian/tutor.
     */
    public function start(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $target = User::query()
            ->whereIn('role', [User::ROLE_GUARDIAN, User::ROLE_TUTOR])
            ->findOrFail($validated['user_id']);

        $conversation = Conversation::forUser($target);

        $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'sender_role' => User::ROLE_ADMIN,
            'body' => $validated['body'],
        ]);

        return redirect()->route('admin.messages.show', $conversation)
            ->with('toast', ['type' => 'success', 'message' => 'Message sent.']);
    }

    private function markReadForAdmin(Conversation $conversation): void
    {
        $conversation->messages()
            ->where('sender_role', '!=', User::ROLE_ADMIN)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        if ($conversation->admin_unread_count !== 0) {
            $conversation->update(['admin_unread_count' => 0]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeConversationSummary(Conversation $conversation): array
    {
        return [
            'id' => $conversation->id,
            'user' => [
                'id' => $conversation->user->id,
                'name' => $conversation->user->name,
                'role' => $conversation->user->role,
            ],
            'unread_count' => $conversation->admin_unread_count,
            'last_message_at' => $conversation->last_message_at,
            'preview' => $conversation->latestMessage
                ? str($conversation->latestMessage->body)->limit(60)->toString()
                : null,
        ];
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
                'from_support' => $message->sender_role === User::ROLE_ADMIN,
                'body' => $message->body,
                'created_at' => $message->created_at,
            ])
            ->all();
    }
}
