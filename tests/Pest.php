<?php

use App\Models\TutorProfile;
use App\Models\User;
use GuzzleHttp\Promise\PromiseInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

function something()
{
    // ..
}

/*
|--------------------------------------------------------------------------
| AI test helpers
|--------------------------------------------------------------------------
|
| Fakes for Gemini's API, so AI tests cost nothing and run in CI.
|
*/

/**
 * A tiny, predictable stand-in for real embeddings: one dimension per
 * keyword, so "patient" queries land near "patient" profiles.
 *
 * @return list<float>
 */
function keywordVector(string $text): array
{
    $text = mb_strtolower($text);

    return [
        str_contains($text, 'patient') ? 1.0 : 0.0,
        str_contains($text, 'exam') ? 1.0 : 0.0,
        str_contains($text, 'coding') || str_contains($text, 'programming') ? 1.0 : 0.0,
        str_contains($text, 'commission') ? 1.0 : 0.0,
        0.1,
    ];
}

/** A Gemini batchEmbedContents response built from the request's own texts. */
function fakeGeminiEmbeddings(Request $request): Response|PromiseInterface
{
    return Http::response([
        'embeddings' => array_map(
            fn (array $item) => ['values' => keywordVector((string) data_get($item, 'content.parts.0.text'))],
            (array) $request['requests'],
        ),
    ]);
}

/**
 * A streamed (server-sent events) Gemini response, split into chunks the way
 * the real API sends them.
 *
 * @param  list<array<string, mixed>>  $parts
 */
function geminiStream(array $parts, int $promptTokens = 100, int $outputTokens = 20): string
{
    return collect($parts)
        ->map(fn (array $part, int $i) => 'data: '.json_encode([
            'candidates' => [['content' => ['role' => 'model', 'parts' => [$part]]]],
            'usageMetadata' => $i === count($parts) - 1 ? ['promptTokenCount' => $promptTokens, 'candidatesTokenCount' => $outputTokens] : null,
        ])."\r\n\r\n")
        ->implode('');
}

/**
 * @param  array<string, mixed>  $profile
 * @param  list<int>  $subjectIds
 * @param  list<int>  $subdistrictIds
 */
function makeTutor(array $profile = [], array $subjectIds = [], array $subdistrictIds = [], string $gender = 'female'): User
{
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR, 'gender' => $gender]);

    $tutorProfile = TutorProfile::create([
        'user_id' => $tutor->id,
        'teachable_levels' => ['high_school'],
        'teachable_classes' => ['8'],
        'teachable_mediums' => ['bangla'],
        'experience_months' => 24,
        'bio' => 'I teach students.',
        ...$profile,
    ]);

    $tutorProfile->subjects()->sync($subjectIds);
    $tutorProfile->preferredLocations()->sync($subdistrictIds);

    return $tutor;
}
