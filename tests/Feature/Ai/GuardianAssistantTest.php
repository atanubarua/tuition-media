<?php

use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\User;
use App\Services\Ai\PolicyKnowledge;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Sleep;

/*
| The chat endpoint streams server-sent events. Gemini's streaming API is
| faked with geminiStream() (tests/Pest.php), so these tests check our side:
| the tool loop over a stream, what is saved, and who may see what.
*/

beforeEach(function () {
    config([
        'services.llm.provider' => 'gemini',
        'services.gemini.key' => 'test-key',
        'services.gemini.model' => 'test-model',
        'services.gemini.embedding_model' => 'test-embedding',
        'services.gemini.embedding_dimensions' => 5,
    ]);

    $divisionId = DB::table('divisions')->insertGetId(['name' => 'Chattogram', 'slug' => 'chattogram']);
    $districtId = DB::table('districts')->insertGetId(['division_id' => $divisionId, 'name' => 'Chattogram', 'slug' => 'chattogram']);
    $this->area = DB::table('subdistricts')->insertGetId(['district_id' => $districtId, 'name' => 'Panchlaish', 'slug' => 'panchlaish', 'type' => 'thana']);
    $this->math = DB::table('subjects')->insertGetId(['name' => 'General Math', 'slug' => 'general-math', 'group_name' => 'school']);

    $this->guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);
    RateLimiter::clear('ai-chat:minute:'.$this->guardian->id);
});

/**
 * @return list<array{event: string, data: array<string, mixed>}>
 */
function sseEvents(string $body): array
{
    preg_match_all('/^event: (\S+)\ndata: (.*)$/m', $body, $matches, PREG_SET_ORDER);

    return array_map(fn ($m) => ['event' => $m[1], 'data' => json_decode($m[2], true)], $matches);
}

function chatTurn(array $parts): string
{
    return geminiStream($parts);
}

test('guests and tutors cannot use the assistant', function () {
    $this->get('/guardian/assistant')->assertRedirect('/login');

    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);
    $this->actingAs($tutor)->get('/guardian/assistant')->assertForbidden();
    $this->actingAs($tutor)->postJson('/guardian/assistant/messages', ['message' => 'hello'])->assertForbidden();
});

test('the assistant page renders with the guardian\'s own chats only', function () {
    $mine = AiConversation::create(['user_id' => $this->guardian->id, 'title' => 'Math tutor']);
    $mine->messages()->create(['role' => 'user', 'content' => 'Math tutor']);
    AiConversation::create(['user_id' => $this->guardian->id, 'title' => 'Never answered']); // hidden: no messages
    AiConversation::create(['user_id' => User::factory()->create()->id, 'title' => 'Someone else']);

    $this->actingAs($this->guardian)
        ->get('/guardian/assistant?conversation='.$mine->id)
        ->assertInertia(fn ($page) => $page
            ->component('guardian/assistant')
            ->where('available', true)
            ->has('conversations', 1)
            ->where('conversations.0.title', 'Math tutor')
            ->where('conversation.id', $mine->id));
});

test('a reply streams tool use, tutor cards and text, and both messages are saved', function () {
    $tutor = makeTutor(['bio' => 'Patient with weak students.'], [$this->math], [$this->area]);

    Http::fake([
        '*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r),
        '*streamGenerateContent*' => Http::sequence()
            ->push(chatTurn([['functionCall' => ['name' => 'search_tutors', 'args' => ['query' => 'patient', 'subject_ids' => [$this->math]]], 'thoughtSignature' => 'sig-1']]))
            ->push(chatTurn([['text' => 'I found one tutor '], ['text' => 'who is patient.']])),
    ]);

    $response = $this->actingAs($this->guardian)->post('/guardian/assistant/messages', ['message' => 'Patient math tutor please']);
    $events = sseEvents($response->streamedContent());

    expect(array_column($events, 'event'))->toBe(['conversation', 'status', 'tutors', 'text', 'text', 'done'])
        ->and($events[2]['data']['tutors'][0]['tutor_id'])->toBe($tutor->id)
        ->and($events[5]['data']['message']['content'])->toBe('I found one tutor who is patient.');

    $conversation = AiConversation::sole();
    expect($conversation->user_id)->toBe($this->guardian->id)
        ->and($conversation->title)->toBe('Patient math tutor please')
        ->and($conversation->input_tokens)->toBe(200)
        ->and($conversation->messages()->pluck('role')->all())->toBe(['user', 'assistant'])
        ->and(AiMessage::where('role', 'assistant')->sole()->meta['tutors'][0]['tutor_id'])->toBe($tutor->id);

    // The model's function call was echoed back with its thought signature, followed by our tool result.
    Http::assertSent(function (Request $request) {
        $contents = $request['contents'] ?? [];

        return count($contents) === 3
            && data_get($contents, '1.parts.0.thoughtSignature') === 'sig-1'
            && data_get($contents, '2.parts.0.functionResponse.name') === 'search_tutors';
    });
});

test('earlier messages are sent as history', function () {
    $conversation = AiConversation::create(['user_id' => $this->guardian->id, 'title' => 'Chat']);
    $conversation->messages()->create(['role' => 'user', 'content' => 'I live in Panchlaish.']);
    $conversation->messages()->create(['role' => 'assistant', 'content' => 'Noted.']);

    Http::fake(['*streamGenerateContent*' => Http::response(chatTurn([['text' => 'Sure.']]))]);

    $this->actingAs($this->guardian)
        ->post('/guardian/assistant/messages', ['message' => 'Any female tutors?', 'conversation_id' => $conversation->id])
        ->streamedContent();

    Http::assertSent(fn (Request $request) => data_get($request['contents'], '0.parts.0.text') === 'I live in Panchlaish.'
        && data_get($request['contents'], '1.role') === 'model'
        && data_get($request['contents'], '2.parts.0.text') === 'Any female tutors?');
    expect($conversation->messages()->count())->toBe(4);
});

test('drafting a post shows a draft and posts nothing', function () {
    Http::fake([
        '*streamGenerateContent*' => Http::sequence()
            ->push(chatTurn([['functionCall' => ['name' => 'draft_tuition_post', 'args' => ['description' => 'Class 5 Bangla medium, all subjects, Panchlaish, 3 days a week, 4000 taka.']]]]))
            ->push(chatTurn([['text' => 'Your post is ready to review.']])),
    ]);

    $events = sseEvents($this->actingAs($this->guardian)
        ->post('/guardian/assistant/messages', ['message' => 'Help me post a tuition job'])
        ->streamedContent());

    expect(collect($events)->firstWhere('event', 'draft')['data']['text'])->toStartWith('Class 5 Bangla medium')
        ->and(DB::table('tuition_posts')->count())->toBe(0);
});

test('a brief Gemini overload is retried', function () {
    Sleep::fake();
    Http::fake(['*streamGenerateContent*' => Http::sequence()
        ->push(['error' => ['message' => 'high demand']], 503)
        ->push(chatTurn([['text' => 'Hello!']]))]);

    $events = sseEvents($this->actingAs($this->guardian)
        ->post('/guardian/assistant/messages', ['message' => 'Hello there'])
        ->streamedContent());

    expect(end($events)['event'])->toBe('done')
        ->and(end($events)['data']['message']['content'])->toBe('Hello!');
});

test('a failed reply sends an error and saves nothing', function () {
    Sleep::fake();

    Http::fake(['*' => Http::response(['error' => ['message' => 'Internal error']], 500)]);

    $events = sseEvents($this->actingAs($this->guardian)
        ->post('/guardian/assistant/messages', ['message' => 'Find me a tutor'])
        ->streamedContent());

    expect(end($events)['event'])->toBe('error')
        ->and(end($events)['data']['message'])->not->toContain('Internal error')
        ->and(AiConversation::count())->toBe(0)
        ->and(AiMessage::count())->toBe(0);
});

test('without an API key the endpoint refuses before streaming', function () {
    config(['services.gemini.key' => null]);
    Http::fake();

    $this->actingAs($this->guardian)
        ->postJson('/guardian/assistant/messages', ['message' => 'Find me a tutor'])
        ->assertStatus(503);

    Http::assertNothingSent();
});

test('a chat over its token budget must be restarted', function () {
    config(['services.llm.chat_token_budget' => 1000]);
    $conversation = AiConversation::create(['user_id' => $this->guardian->id, 'input_tokens' => 900, 'output_tokens' => 200]);
    Http::fake();

    $this->actingAs($this->guardian)
        ->postJson('/guardian/assistant/messages', ['message' => 'One more', 'conversation_id' => $conversation->id])
        ->assertStatus(422)
        ->assertJson(['budget_exceeded' => true]);

    Http::assertNothingSent();
});

test('guardians cannot continue or delete someone else\'s chat', function () {
    $other = AiConversation::create(['user_id' => User::factory()->create()->id]);
    Http::fake();

    $this->actingAs($this->guardian)
        ->postJson('/guardian/assistant/messages', ['message' => 'Hello there', 'conversation_id' => $other->id])
        ->assertNotFound();
    $this->actingAs($this->guardian)->delete('/guardian/assistant/'.$other->id)->assertNotFound();

    expect(AiConversation::find($other->id))->not->toBeNull();
});

test('guardians can delete their own chat', function () {
    $mine = AiConversation::create(['user_id' => $this->guardian->id]);
    $mine->messages()->create(['role' => 'user', 'content' => 'hi']);

    $this->actingAs($this->guardian)->delete('/guardian/assistant/'.$mine->id)->assertRedirect('/guardian/assistant');

    expect(AiConversation::count())->toBe(0)->and(AiMessage::count())->toBe(0);
});

test('messages are validated and rate limited', function () {
    Http::fake(['*streamGenerateContent*' => Http::response(chatTurn([['text' => 'ok']]))]);

    $this->actingAs($this->guardian)->postJson('/guardian/assistant/messages', ['message' => str_repeat('a', 1001)])->assertJsonValidationErrors('message');

    foreach (range(1, 7) as $i) { // the rejected message above counts too
        $this->actingAs($this->guardian)->post('/guardian/assistant/messages', ['message' => "Message {$i}"])->streamedContent();
    }

    $this->actingAs($this->guardian)->postJson('/guardian/assistant/messages', ['message' => 'One too many'])->assertStatus(429);
});

test('policy answers come from the published terms', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);

    $passages = app(PolicyKnowledge::class)->search('How much commission do I pay?');

    expect($passages[0]['section'])->toBe('Commission & Fees')
        ->and($passages[0]['source'])->toBe('Terms of Service')
        ->and($passages[0]['url'])->toBe('/terms');
});

test('policy search falls back to keywords without an API key', function () {
    config(['services.gemini.key' => null]);
    Http::fake();

    $passages = app(PolicyKnowledge::class)->search('Are tutor phone numbers shown on profiles?');

    expect($passages)->not->toBeEmpty()
        ->and(collect($passages)->pluck('section'))->toContain('Tutor Profiles');
    Http::assertNothingSent();
});
