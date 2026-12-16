<?php

namespace App\Console\Commands;

use App\Services\Ai\TuitionPostParser;
use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Measures how well the real model fills in the tuition post form.
 *
 * Runs every request in tests/Evals/tuition-post-cases.json through the live
 * provider and checks each expected field. It calls the real API, so it uses
 * quota and is not part of the CI test suite; run it by hand after changing
 * the prompt, the tools or the model. It needs the real location and subject
 * data, so run it against your local database, not the test one.
 */
class EvalTuitionPostParser extends Command
{
    protected $signature = 'ai:eval-post-parser
        {--case= : Run only the case with this id}
        {--delay=4 : Seconds to wait between cases, to stay under free-tier rate limits}';

    protected $description = 'Run the tuition post parser against sample requests with the live model and score the results';

    public function handle(TuitionPostParser $parser): int
    {
        if (! $parser->isAvailable()) {
            $this->error('No LLM is configured. Set GEMINI_API_KEY (and GEMINI_MODEL) in .env first.');

            return self::FAILURE;
        }

        $cases = collect(json_decode((string) file_get_contents(base_path('tests/Evals/tuition-post-cases.json')), true, flags: JSON_THROW_ON_ERROR))
            ->when($this->option('case'), fn ($cases, $id) => $cases->where('id', $id))
            ->values();

        if ($cases->isEmpty()) {
            $this->error('No matching cases.');

            return self::FAILURE;
        }

        $rows = [];
        $passed = 0;
        $total = 0;

        foreach ($cases as $index => $case) {
            if ($index > 0) {
                sleep((int) $this->option('delay'));
            }

            try {
                $result = $parser->parse($case['text']);
            } catch (LlmRateLimitedException) {
                $this->error("Rate limited at case {$case['id']}. Try again later or raise --delay.");

                return self::FAILURE;
            } catch (LlmException $e) {
                $checks = count($this->checks($case['expect'], null));
                $total += $checks;
                $rows[] = [$case['id'], "0/{$checks}", 'ERROR: '.$e->getMessage()];

                continue;
            }

            $checks = $this->checks($case['expect'], $result);
            $failures = array_keys(array_filter($checks, fn ($ok) => ! $ok));
            $passed += count($checks) - count($failures);
            $total += count($checks);

            $rows[] = [
                $case['id'],
                (count($checks) - count($failures)).'/'.count($checks),
                $failures === [] ? 'ok' : 'wrong: '.implode(', ', $failures),
            ];
        }

        $this->table(['Case', 'Checks', 'Result'], $rows);

        $score = $total > 0 ? round($passed / $total * 100, 1) : 0;
        $this->info("Field accuracy: {$passed}/{$total} ({$score}%)");

        return self::SUCCESS;
    }

    /**
     * One boolean per expected field: true when the parser got it right.
     *
     * @param  array<string, mixed>  $expect
     * @param  array{post: array<string, mixed>, missing_fields: list<string>, assumptions: list<string>}|null  $result
     * @return array<string, bool>
     */
    private function checks(array $expect, ?array $result): array
    {
        $post = $result['post'] ?? [];
        $checks = [];

        foreach ($expect as $key => $expected) {
            match ($key) {
                'area' => $checks['area'] = in_array($this->name('subdistricts', $post['subdistrict_id'] ?? null), $expected, true),
                'district' => $checks['district'] = $this->name('districts', $post['district_id'] ?? null) === $expected,
                'student_count' => $checks['student_count'] = count($post['students'] ?? []) === $expected,
                'missing_includes' => $checks['missing_fields'] = array_diff($expected, $result['missing_fields'] ?? []) === [],
                'preferred_time_slots' => $checks[$key] = $this->sameSet($post[$key] ?? [], $expected),
                'students' => null,
                default => $checks[$key] = ($post[$key] ?? null) === $expected,
            };
        }

        foreach ($expect['students'] ?? [] as $i => $student) {
            $actual = $post['students'][$i] ?? [];

            foreach ($student as $key => $expected) {
                $label = "students.{$i}.{$key}";

                $checks[$label] = match ($key) {
                    'subjects' => $this->sameSet($this->subjectNames($actual['subject_ids'] ?? []), $expected),
                    'honors_subject_filled' => filled($actual['honors_subject'] ?? null) === $expected,
                    default => ($actual[$key] ?? null) === $expected,
                };
            }
        }

        return $checks;
    }

    private function name(string $table, mixed $id): ?string
    {
        return $id ? DB::table($table)->where('id', $id)->value('name') : null;
    }

    /**
     * @param  list<int>  $ids
     * @return list<string>
     */
    private function subjectNames(array $ids): array
    {
        return $ids === [] ? [] : DB::table('subjects')->whereIn('id', $ids)->pluck('name')->all();
    }

    /**
     * @param  list<string>  $a
     * @param  list<string>  $b
     */
    private function sameSet(array $a, array $b): bool
    {
        sort($a);
        sort($b);

        return $a === $b;
    }
}
