<?php

use App\Jobs\EmbedTutorProfiles;
use App\Models\TutorEmbedding;
use App\Models\User;
use App\Services\Ai\TutorEmbedder;
use App\Services\Ai\TutorSemanticSearch;
use App\Services\Llm\LlmProvider;
use App\Support\Vector;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

/*
| Embeddings are faked with keywordVector() (see tests/Pest.php): one
| dimension per keyword, so ranking by meaning is predictable here. How well
| real embeddings rank tutors is measured by `php artisan ai:eval-tutor-search`.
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
    $this->districtId = DB::table('districts')->insertGetId(['division_id' => $divisionId, 'name' => 'Chattogram', 'slug' => 'chattogram']);
    $this->panchlaish = DB::table('subdistricts')->insertGetId(['district_id' => $this->districtId, 'name' => 'Panchlaish', 'slug' => 'panchlaish', 'type' => 'thana']);
    $this->mirpur = DB::table('subdistricts')->insertGetId(['district_id' => $this->districtId, 'name' => 'Far Away', 'slug' => 'far-away', 'type' => 'thana']);
    $this->math = DB::table('subjects')->insertGetId(['name' => 'General Math', 'slug' => 'general-math', 'group_name' => 'school']);
    $this->physics = DB::table('subjects')->insertGetId(['name' => 'Physics', 'slug' => 'physics', 'group_name' => 'school']);
});

function embedAll(): void
{
    app(TutorEmbedder::class)->embed(DB::table('tutor_profiles')->pluck('id'));
}

test('profiles are embedded once and skipped until their text changes', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);
    $tutor = makeTutor(['bio' => 'Patient with weak students.'], [$this->math], [$this->panchlaish]);

    expect(app(TutorEmbedder::class)->embed([$tutor->tutorProfile->id]))->toBe(['embedded' => 1, 'skipped' => 0]);
    expect(app(TutorEmbedder::class)->embed([$tutor->tutorProfile->id]))->toBe(['embedded' => 0, 'skipped' => 1]);
    Http::assertSentCount(1);

    $tutor->tutorProfile->update(['bio' => 'I prepare students for board exams.']);
    expect(app(TutorEmbedder::class)->embed([$tutor->tutorProfile->id]))->toBe(['embedded' => 1, 'skipped' => 0]);

    $embedding = TutorEmbedding::sole();
    expect($embedding->model)->toBe('gemini/test-embedding/5')
        ->and(Vector::unpack($embedding->vector)[1])->toBeGreaterThan(0.9); // the "exam" dimension, unit length
});

test('documents sent for embedding describe the tutor but never include contact details', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);
    $tutor = makeTutor(['bio' => 'Patient tutor.'], [$this->math], [$this->panchlaish]);

    embedAll();

    Http::assertSent(function (Request $request) use ($tutor) {
        $text = data_get($request->data(), 'requests.0.content.parts.0.text');

        return data_get($request->data(), 'requests.0.taskType') === 'RETRIEVAL_DOCUMENT'
            && str_contains($text, 'Subjects: General Math')
            && str_contains($text, 'Preferred areas: Panchlaish (Chattogram)')
            && str_contains($text, 'About: Patient tutor.')
            && ! str_contains($text, $tutor->phone)
            && ! str_contains($text, (string) $tutor->email)
            && ! str_contains($text, $tutor->name);
    });
});

test('search keeps hard filters and ranks the rest by meaning', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);

    $patient = makeTutor(['bio' => 'Very patient with slow learners.', 'experience_months' => 6], [$this->math], [$this->panchlaish]);
    $exam = makeTutor(['bio' => 'Strict, focused on board exam results.', 'experience_months' => 60], [$this->math], [$this->panchlaish]);
    makeTutor(['bio' => 'Patient and kind.'], [$this->math], [$this->panchlaish], gender: 'male');   // wrong gender
    makeTutor(['bio' => 'Patient and kind.'], [$this->physics], [$this->panchlaish]);                 // wrong subject
    makeTutor(['bio' => 'Patient and kind.'], [$this->math], [$this->mirpur]);                         // wrong area
    makeTutor(['bio' => 'Patient and kind.', 'teachable_classes' => ['3']], [$this->math], [$this->panchlaish]); // wrong class
    embedAll();

    $found = app(TutorSemanticSearch::class)->search([
        'query' => 'a patient teacher',
        'gender' => 'female',
        'subject_ids' => [$this->math],
        'subdistrict_ids' => [$this->panchlaish],
        'class_level' => '8',
    ]);

    expect($found['ranked_by'])->toBe('meaning')
        ->and($found['candidates'])->toBe(2)
        ->and(array_column($found['results'], 'tutor_id'))->toBe([$patient->id, $exam->id])
        ->and($found['results'][0]['match'])->toBeGreaterThan($found['results'][1]['match']);

    Http::assertSent(fn (Request $r) => data_get($r->data(), 'requests.0.taskType') === 'RETRIEVAL_QUERY');
});

test('tutors saved before class lists existed are matched by their level', function () {
    Http::fake();
    $highSchool = makeTutor(['teachable_classes' => null, 'teachable_levels' => ['high_school']], [$this->math], [$this->panchlaish]);
    makeTutor(['teachable_classes' => null, 'teachable_levels' => ['primary']], [$this->math], [$this->panchlaish]);
    makeTutor(['teachable_classes' => ['3'], 'teachable_levels' => ['high_school']], [$this->math], [$this->panchlaish]); // has classes: they win

    $found = app(TutorSemanticSearch::class)->search(['class_level' => '8', 'academic_group' => 'science']);

    expect(array_column($found['results'], 'tutor_id'))->toBe([$highSchool->id]);
});

test('a whole district matches tutors in any of its areas', function () {
    Http::fake();
    $tutor = makeTutor([], [$this->math], [$this->mirpur]);

    $found = app(TutorSemanticSearch::class)->search(['district_ids' => [$this->districtId]]);

    expect(array_column($found['results'], 'tutor_id'))->toBe([$tutor->id]);
});

test('without a query, or when embedding fails, results are verified and experienced first', function () {
    $junior = makeTutor(['experience_months' => 6], [$this->math], [$this->panchlaish]);
    $senior = makeTutor(['experience_months' => 60], [$this->math], [$this->panchlaish]);
    $verified = makeTutor(['experience_months' => 1, 'is_verified' => true], [$this->math], [$this->panchlaish]);

    Http::fake(['*' => Http::response(['error' => ['message' => 'down']], 500)]);
    $found = app(TutorSemanticSearch::class)->search(['query' => 'patient']);

    expect($found['ranked_by'])->toBe('experience')
        ->and(array_column($found['results'], 'tutor_id'))->toBe([$verified->id, $senior->id, $junior->id]);
});

test('search results never include phone numbers or email addresses', function () {
    Http::fake();
    $tutor = makeTutor([], [$this->math], [$this->panchlaish]);

    $results = json_encode(app(TutorSemanticSearch::class)->search([]));
    $profile = json_encode(app(TutorSemanticSearch::class)->profile($tutor->id));

    expect($results)->not->toContain(substr($tutor->phone, 3))->not->toContain((string) $tutor->email)
        ->and($profile)->not->toContain(substr($tutor->phone, 3))->not->toContain((string) $tutor->email);
});

test('get profile only returns tutors', function () {
    $guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);

    expect(app(TutorSemanticSearch::class)->profile($guardian->id))->toBeNull();
});

test('saving a tutor profile queues it for embedding', function () {
    Queue::fake();
    $tutor = makeTutor([], [$this->math], [$this->panchlaish]);
    $universityId = DB::table('universities')->insertGetId(['name' => 'University of Chittagong', 'slug' => 'cu', 'type' => 'public']);

    $this->actingAs($tutor)->put('/tutor/profile', [
        'occupation' => 'student',
        'university_id' => $universityId,
        'department' => 'Physics',
        'academic_year' => 3,
        'intake_year' => 2023,
        'teachable_classes' => ['8'],
        'teachable_mediums' => ['bangla'],
        'subject_ids' => [$this->math],
        'preferred_location_ids' => [$this->panchlaish],
        'bio' => 'Updated bio.',
    ]);

    Queue::assertPushed(EmbedTutorProfiles::class, fn ($job) => $job->profileIds === [$tutor->tutorProfile->id]);
});

test('the embedding job does nothing without an API key', function () {
    config(['services.gemini.key' => null]);
    Http::fake();
    $tutor = makeTutor([], [$this->math], [$this->panchlaish]);

    (new EmbedTutorProfiles([$tutor->tutorProfile->id]))->handle(app(TutorEmbedder::class));

    Http::assertNothingSent();
    expect(TutorEmbedding::count())->toBe(0);
});

test('the backfill command embeds profiles that have no embedding', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);
    makeTutor([], [$this->math], [$this->panchlaish]);
    makeTutor([], [$this->math], [$this->mirpur]);

    $this->artisan('ai:embed-tutors', ['--sleep' => 0])->expectsOutputToContain('Embedded 2 profiles')->assertSuccessful();
    $this->artisan('ai:embed-tutors')->expectsOutputToContain('already has a current embedding')->assertSuccessful();
});

test('the backfill command stops cleanly when rate limited', function () {
    Http::fake(['*' => Http::response([], 429)]);
    makeTutor([], [$this->math], [$this->panchlaish]);

    $this->artisan('ai:embed-tutors', ['--retry-wait' => 0])->expectsOutputToContain('rate limited')->assertFailed();
});

test('gemini embeddings are requested in batches and returned unit length', function () {
    Http::fake(['*batchEmbedContents' => fn (Request $r) => fakeGeminiEmbeddings($r)]);

    $vectors = app(LlmProvider::class)->embed(array_fill(0, 150, 'patient exam'), LlmProvider::EMBED_DOCUMENT);

    expect($vectors)->toHaveCount(150)
        ->and(array_sum(array_map(fn ($v) => $v * $v, $vectors[0])))->toEqualWithDelta(1.0, 0.0001);
    Http::assertSentCount(2);
    Http::assertSent(fn (Request $r) => data_get($r->data(), 'requests.0.outputDimensionality') === 5);
});
