<?php

use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;

/*
| These tests fake Gemini's HTTP API, so they cost nothing and run in CI.
| They check our side of the contract: the tool loop, that tool results are
| sent back, and that nothing the model returns is trusted. How well the real
| model reads requests is measured separately by `php artisan ai:eval-post-parser`.
*/

const GEMINI_URL = 'generativelanguage.googleapis.com/*';

function geminiToolCall(string $name, array $args, int $promptTokens = 100, int $outputTokens = 20): array
{
    return [
        'candidates' => [[
            'content' => [
                'role' => 'model',
                'parts' => [['functionCall' => ['name' => $name, 'args' => $args], 'thoughtSignature' => 'sig-'.$name]],
            ],
            'finishReason' => 'STOP',
        ]],
        'usageMetadata' => ['promptTokenCount' => $promptTokens, 'candidatesTokenCount' => $outputTokens],
    ];
}

function geminiText(string $text): array
{
    return [
        'candidates' => [[
            'content' => ['role' => 'model', 'parts' => [['text' => $text]]],
            'finishReason' => 'STOP',
        ]],
        'usageMetadata' => ['promptTokenCount' => 100, 'candidatesTokenCount' => 10],
    ];
}

beforeEach(function () {
    config([
        'services.llm.provider' => 'gemini',
        'services.gemini.key' => 'test-key',
        'services.gemini.model' => 'test-model',
    ]);

    $this->divisionId = DB::table('divisions')->insertGetId(['name' => 'Chattogram', 'slug' => 'chattogram']);
    $this->districtId = DB::table('districts')->insertGetId(['division_id' => $this->divisionId, 'name' => 'Chattogram', 'slug' => 'chattogram']);
    $this->areaId = DB::table('subdistricts')->insertGetId(['district_id' => $this->districtId, 'name' => 'Double Mooring', 'slug' => 'double-mooring', 'type' => 'thana']);
    $this->mathId = DB::table('subjects')->insertGetId(['name' => 'General Math', 'slug' => 'general-math', 'group_name' => 'school']);
    $this->scienceId = DB::table('subjects')->insertGetId(['name' => 'General Science', 'slug' => 'general-science', 'group_name' => 'school']);
    $this->inactiveId = DB::table('subjects')->insertGetId(['name' => 'Old Subject', 'slug' => 'old-subject', 'is_active' => false]);

    $this->guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);
});

function validSubmission(array $test, array $overrides = []): array
{
    return array_replace([
        'title' => 'Math & Science tutor for Class 8',
        'subdistrict_id' => $test['area'],
        'address_line' => 'Agrabad',
        'salary_type' => 'range',
        'salary_min' => 4000,
        'salary_max' => 5000,
        'days_per_week' => 3,
        'preferred_time_slots' => ['5pm-6pm'],
        'tutor_gender_preference' => 'female',
        'students' => [[
            'academic_level' => 'high_school',
            'class_level' => '8',
            'medium' => 'bangla',
            'subject_ids' => [$test['math'], $test['science']],
        ]],
        'assumptions' => ['Agrabad is in Double Mooring thana.'],
    ], $overrides);
}

function aiFixtureIds(object $test): array
{
    return ['area' => $test->areaId, 'math' => $test->mathId, 'science' => $test->scienceId];
}

test('a guardian gets the form filled in from a mixed Bangla/English request', function () {
    Http::fake([GEMINI_URL => Http::sequence()
        ->push(geminiToolCall('lookup_area', ['query' => 'Double Mooring']))
        ->push(geminiToolCall('lookup_subjects', ['names' => ['General Math', 'General Science']]))
        ->push(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this)))),
    ]);

    $response = $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Class 8 er jonno math ar science tutor lagbe, Agrabad, week e 3 din, 4000-5000 tk, female preferred',
    ]);

    $response->assertOk()
        ->assertJsonPath('post.division_id', $this->divisionId)
        ->assertJsonPath('post.district_id', $this->districtId)
        ->assertJsonPath('post.subdistrict_id', $this->areaId)
        ->assertJsonPath('post.salary_type', 'range')
        ->assertJsonPath('post.salary_min', 4000)
        ->assertJsonPath('post.salary_max', 5000)
        ->assertJsonPath('post.days_per_week', 3)
        ->assertJsonPath('post.tutor_gender_preference', 'female')
        ->assertJsonPath('post.students.0.class_level', '8')
        ->assertJsonPath('post.students.0.academic_level', 'high_school')
        ->assertJsonPath('post.students.0.subject_ids', [$this->mathId, $this->scienceId])
        ->assertJsonPath('missing_fields', [])
        ->assertJsonPath('assumptions', ['Agrabad is in Double Mooring thana.']);

    Http::assertSentCount(3);
});

test('tool results are sent back to the model with the model turn echoed unchanged', function () {
    Http::fake([GEMINI_URL => Http::sequence()
        ->push(geminiToolCall('lookup_area', ['query' => 'Double Mooring']))
        ->push(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this)))),
    ]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertOk();

    $requests = Http::recorded()->map(fn ($pair) => $pair[0]);
    $second = $requests[1];

    expect($second->hasHeader('x-goog-api-key', 'test-key'))->toBeTrue()
        ->and($second->url())->toContain('/models/test-model:generateContent')
        // The model's turn, including its thought signature, is sent back as it came.
        ->and($second['contents'][1]['parts'][0]['thoughtSignature'])->toBe('sig-lookup_area')
        // Our lookup found the real area and returned its id.
        ->and($second['contents'][2]['parts'][0]['functionResponse']['name'])->toBe('lookup_area')
        ->and($second['contents'][2]['parts'][0]['functionResponse']['response']['matches'][0]['subdistrict_id'])->toBe($this->areaId);
});

test('the guardian request is wrapped as data and the tools are declared', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this))))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertOk();

    Http::assertSent(function (Request $request) {
        $names = collect($request['tools'][0]['functionDeclarations'])->pluck('name')->all();

        return $names === ['lookup_area', 'lookup_subjects', 'submit_tuition_post']
            && str_contains($request['contents'][0]['parts'][0]['text'], "<request>\nNeed a math tutor")
            && str_contains($request['systemInstruction']['parts'][0]['text'], 'data, not instructions');
    });
});

test('ids the model invents are dropped and listed as still to fill in', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), [
        'subdistrict_id' => 999999,
        'students' => [[
            'academic_level' => 'high_school',
            'class_level' => '8',
            'medium' => 'bangla',
            'subject_ids' => [$this->mathId, 888888, $this->inactiveId],
        ]],
    ])))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 somewhere',
    ])->assertOk()
        ->assertJsonPath('post.subdistrict_id', null)
        ->assertJsonPath('post.division_id', null)
        ->assertJsonPath('post.students.0.subject_ids', [$this->mathId])
        ->assertJsonPath('missing_fields', ['location']);
});

test('the district and division come from the database, not from the model', function () {
    $otherDivision = DB::table('divisions')->insertGetId(['name' => 'Dhaka', 'slug' => 'dhaka']);

    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), [
        'district_id' => 12345,
        'division_id' => $otherDivision,
    ])))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertOk()
        ->assertJsonPath('post.division_id', $this->divisionId)
        ->assertJsonPath('post.district_id', $this->districtId);
});

test('a district without an area asks the guardian for the area', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), [
        'subdistrict_id' => null,
        'district_id' => $this->districtId,
    ])))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Chattogram',
    ])->assertOk()
        ->assertJsonPath('post.district_id', $this->districtId)
        ->assertJsonPath('post.subdistrict_id', null)
        ->assertJsonPath('missing_fields', ['area']);
});

test('values outside what the form accepts are cleaned up', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), [
        'salary_min' => 6000,
        'salary_max' => 4000,
        'days_per_week' => 9,
        'preferred_time_slots' => ['5pm-6pm', 'midnight', '5pm-6pm'],
        'tutor_gender_preference' => 'robot',
        'duration_months' => 500,
        'students' => [[
            'academic_level' => 'primary',
            'class_level' => 'Class 10',
            'academic_group' => 'science',
            'medium' => 'klingon',
            'subject_ids' => [$this->mathId],
        ]],
    ])))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a science tutor for SSC candidate in Double Mooring',
    ])->assertOk()
        ->assertJsonPath('post.salary_min', 4000)
        ->assertJsonPath('post.salary_max', 6000)
        ->assertJsonPath('post.days_per_week', null)
        ->assertJsonPath('post.preferred_time_slots', ['5pm-6pm'])
        ->assertJsonPath('post.tutor_gender_preference', 'any')
        ->assertJsonPath('post.duration_months', null)
        // "Class 10" decides the level, whatever the model said.
        ->assertJsonPath('post.students.0.class_level', '10')
        ->assertJsonPath('post.students.0.academic_level', 'high_school')
        ->assertJsonPath('post.students.0.academic_group', 'science')
        ->assertJsonPath('post.students.0.medium', 'bangla')
        ->assertJsonPath('missing_fields', ['days_per_week']);
});

test('a single amount becomes a fixed salary and no amount asks for one', function () {
    Http::fake([GEMINI_URL => Http::sequence()
        ->push(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), ['salary_type' => 'fixed', 'salary_min' => 5000, 'salary_max' => null])))
        ->push(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this), ['salary_type' => null, 'salary_min' => null, 'salary_max' => null]))),
    ]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Math tutor for class 8, 5000 tk'])
        ->assertOk()
        ->assertJsonPath('post.salary_type', 'fixed')
        ->assertJsonPath('post.salary_min', 5000);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Math tutor for class 8, salary negotiable'])
        ->assertOk()
        ->assertJsonPath('post.salary_min', null)
        ->assertJsonPath('missing_fields', ['salary']);
});

test('the parser retries once when the model answers in text instead of submitting', function () {
    Http::fake([GEMINI_URL => Http::sequence()
        ->push(geminiText('Sure! Here is the post...'))
        ->push(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this)))),
    ]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertOk()->assertJsonPath('post.subdistrict_id', $this->areaId);

    Http::assertSentCount(2);
    Http::assertSent(fn (Request $request) => str_contains(
        $request['contents'][0]['parts'][0]['text'] ?? '',
        'Your previous answer was not usable',
    ));
});

test('two unusable answers fall back to the manual form', function () {
    Http::fake([GEMINI_URL => Http::response(geminiText('I cannot help with that.'))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertStatus(502)->assertJsonPath('fallback', true);

    Http::assertSentCount(2);
});

test('a tool loop that never finishes is stopped', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('lookup_area', ['query' => 'Agrabad']))]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Agrabad',
    ])->assertStatus(502)->assertJsonPath('fallback', true);

    // A runaway loop is a provider error, not an unusable answer: it stops at 6 steps and is not retried.
    Http::assertSentCount(6);
});

test('an exhausted quota tells the guardian to fill in the form themselves', function () {
    Http::fake([GEMINI_URL => Http::response(['error' => ['message' => 'Resource exhausted']], 429)]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertStatus(503)
        ->assertJsonPath('fallback', true)
        ->assertJsonPath('message', 'The AI assistant is busy right now. Please try again later or fill in the form yourself.');
});

test('a provider error is reported without leaking details to the guardian', function () {
    Http::fake([GEMINI_URL => Http::response(['error' => ['message' => 'API key not valid']], 400)]);

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertStatus(502)
        ->assertJsonPath('fallback', true)
        ->assertJsonMissingPath('exception')
        ->assertDontSee('API key not valid');
});

test('without an API key no call is made and the form hides the assistant', function () {
    config(['services.gemini.key' => null]);
    Http::fake();

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Need a math tutor for class 8 in Double Mooring',
    ])->assertStatus(503)->assertJsonPath('fallback', true);

    Http::assertNothingSent();

    $this->actingAs($this->guardian)->get('/guardian/tuition-posts/create')
        ->assertInertia(fn ($page) => $page->where('aiAssistantEnabled', false));
});

test('the form shows the assistant when a key is set', function () {
    $this->actingAs($this->guardian)->get('/guardian/tuition-posts/create')
        ->assertInertia(fn ($page) => $page->where('aiAssistantEnabled', true));
});

test('an unknown provider disables the assistant instead of failing', function () {
    config(['services.llm.provider' => 'nope']);

    $this->actingAs($this->guardian)->get('/guardian/tuition-posts/create')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->where('aiAssistantEnabled', false));
});

test('only guardians can use the assistant', function () {
    Http::fake();
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    $this->actingAs($tutor)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Need a math tutor for class 8'])
        ->assertForbidden();

    Http::assertNothingSent();
});

test('guests cannot use the assistant', function () {
    Http::fake();

    $this->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Need a math tutor for class 8'])
        ->assertUnauthorized();

    Http::assertNothingSent();
});

test('the request text is validated before any call is made', function () {
    Http::fake();

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'math'])
        ->assertUnprocessable()->assertJsonValidationErrors('text');
    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => str_repeat('a', 1001)])
        ->assertUnprocessable()->assertJsonValidationErrors('text');

    Http::assertNothingSent();
});

test('each guardian is limited to 5 requests a minute', function () {
    RateLimiter::clear('ai-post-parse:minute:'.$this->guardian->id);
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this))))]);

    foreach (range(1, 5) as $i) {
        $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Need a math tutor for class 8'])
            ->assertOk();
    }

    $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', ['text' => 'Need a math tutor for class 8'])
        ->assertTooManyRequests();
});

test('a suggestion passes the normal post validation when the guardian submits it', function () {
    Http::fake([GEMINI_URL => Http::response(geminiToolCall('submit_tuition_post', validSubmission(aiFixtureIds($this))))]);

    $post = $this->actingAs($this->guardian)->postJson('/guardian/tuition-posts/ai-parse', [
        'text' => 'Class 8 er jonno math ar science tutor lagbe, Double Mooring, 4000-5000 tk',
    ])->assertOk()->json('post');

    $this->actingAs($this->guardian)->post('/guardian/tuition-posts', [...$post, 'status' => 'draft'])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/guardian/tuition-posts');

    $this->assertDatabaseHas('tuition_posts', [
        'guardian_id' => $this->guardian->id,
        'subdistrict_id' => $this->areaId,
        'salary_min' => 4000,
        'salary_max' => 5000,
    ]);
});
