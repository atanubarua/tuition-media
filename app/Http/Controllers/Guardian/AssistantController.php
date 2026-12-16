<?php

namespace App\Http\Controllers\Guardian;

use App\Http\Controllers\Controller;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Services\Ai\GuardianAssistant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

/**
 * The guardian's AI assistant page, and the streamed chat endpoint behind it.
 */
class AssistantController extends Controller
{
    public function index(Request $request, GuardianAssistant $assistant): Response
    {
        $this->ensureGuardian($request);

        $conversations = AiConversation::query()
            ->where('user_id', $request->user()->id)
            ->has('messages')
            ->latest('updated_at')
            ->limit(30)
            ->get(['id', 'title', 'updated_at']);

        $current = $request->integer('conversation')
            ? AiConversation::query()->where('user_id', $request->user()->id)->find($request->integer('conversation'))
            : null;

        return Inertia::render('guardian/assistant', [
            'available' => $assistant->isAvailable(),
            'maxLength' => GuardianAssistant::MAX_MESSAGE_LENGTH,
            'conversations' => $conversations->map(fn (AiConversation $c) => [
                'id' => $c->id,
                'title' => $c->title ?? 'New chat',
                'updated_at' => $c->updated_at?->toIso8601String(),
            ]),
            'conversation' => $current ? [
                'id' => $current->id,
                'title' => $current->title,
                'budget_used' => min(100, (int) round($current->totalTokens() / max(1, $assistant->tokenBudget()) * 100)),
                'messages' => $current->messages()->orderBy('id')->get()->map(fn (AiMessage $m) => self::presentMessage($m)),
            ] : null,
        ]);
    }

    public function send(Request $request, GuardianAssistant $assistant): JsonResponse|StreamedResponse
    {
        $this->ensureGuardian($request);

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:2', 'max:'.GuardianAssistant::MAX_MESSAGE_LENGTH],
            'conversation_id' => ['nullable', 'integer'],
        ]);

        if (! $assistant->isAvailable()) {
            return response()->json(['message' => 'The assistant is not available right now. Please use Find Tutors instead.'], 503);
        }

        $conversation = isset($validated['conversation_id'])
            ? AiConversation::query()->where('user_id', $request->user()->id)->findOrFail($validated['conversation_id'])
            : new AiConversation(['user_id' => $request->user()->id]);

        if ($conversation->exists && $conversation->totalTokens() >= $assistant->tokenBudget()) {
            return response()->json(['message' => 'This chat has reached its length limit. Please start a new chat.', 'budget_exceeded' => true], 422);
        }

        $message = trim($validated['message']);

        return response()->stream(function () use ($assistant, $conversation, $message): void {
            // One reply can take several model calls (up to 6 steps); PHP's default 30 seconds is too short.
            set_time_limit(120);

            $emit = function (string $event, array $data): void {
                echo "event: {$event}\ndata: ".json_encode($data, JSON_UNESCAPED_UNICODE)."\n\n";

                if (ob_get_level() > 0) {
                    ob_flush();
                }

                flush();
            };

            try {
                if (! $conversation->exists) {
                    $conversation->save();
                }

                $emit('conversation', ['id' => $conversation->id]);
                $reply = $assistant->reply($conversation, $message, $emit);
                $emit('done', ['message' => self::presentMessage($reply), 'title' => $conversation->title]);
            } catch (Throwable $e) {
                report($e);

                // A new chat that never got an answer is not kept.
                if ($conversation->exists && ! $conversation->messages()->exists()) {
                    $conversation->delete();
                }

                $emit('error', ['message' => GuardianAssistant::errorMessage($e)]);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    public function destroy(Request $request, AiConversation $conversation): RedirectResponse
    {
        $this->ensureGuardian($request);
        abort_unless($conversation->user_id === $request->user()->id, 404);

        $conversation->delete();

        return to_route('guardian.assistant.index');
    }

    /**
     * @return array<string, mixed>
     */
    private static function presentMessage(AiMessage $message): array
    {
        return [
            'id' => $message->id,
            'role' => $message->role,
            'content' => $message->content,
            'tutors' => $message->meta['tutors'] ?? [],
            'draft' => $message->meta['draft'] ?? null,
        ];
    }

    private function ensureGuardian(Request $request): void
    {
        abort_unless($request->user()?->role === 'guardian', 403);
    }
}
