<?php

namespace App\Console\Commands;

use App\Models\AiConversation;
use App\Models\User;
use App\Services\Ai\GuardianAssistant;
use App\Services\Llm\Exceptions\LlmException;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Runs scripted guardian messages through the real assistant and checks
 * what it did, not how it worded it: which tools it used, whether the tutors
 * it showed meet the guardian's requirements, whether it drafted a post,
 * and that it never shows a phone number.
 *
 * Calls the live API (several requests per case). Everything is rolled back,
 * so no chats are left behind.
 */
class EvalGuardianAssistant extends Command
{
    protected $signature = 'ai:eval-assistant
        {--case= : Run only the case whose name contains this text}
        {--delay=5 : Seconds between cases, to stay under free-tier rate limits}';

    protected $description = 'Check the guardian chat assistant against scripted conversations, using the live model';

    public function handle(GuardianAssistant $assistant): int
    {
        if (! $assistant->isAvailable()) {
            $this->error('No LLM is configured. Set GEMINI_API_KEY in .env first.');

            return self::FAILURE;
        }

        $guardian = User::query()->where('role', User::ROLE_GUARDIAN)->first();

        if ($guardian === null) {
            $this->error('Needs at least one guardian account in the database.');

            return self::FAILURE;
        }

        $cases = collect(json_decode((string) file_get_contents(base_path('tests/Evals/assistant-cases.json')), true))
            ->when($this->option('case'), fn ($c, $name) => $c->filter(fn ($case) => str_contains($case['name'], $name)))
            ->values();

        $passedChecks = 0;
        $totalChecks = 0;
        $rows = [];

        foreach ($cases as $index => $case) {
            if ($index > 0) {
                sleep((int) $this->option('delay'));
            }

            $started = microtime(true);
            $checks = [];

            DB::beginTransaction();

            try {
                $conversation = AiConversation::create(['user_id' => $guardian->id]);
                $reply = $assistant->reply($conversation, $case['message'], fn () => null);
                $checks = $this->check($case['expect'], $reply->content, $reply->meta ?? []);
                $detail = 'tools: '.implode(', ', $reply->meta['tools'] ?? ['none']);
            } catch (LlmException $e) {
                $checks = ['answered' => false];
                $detail = $e->getMessage();
            } finally {
                DB::rollBack();
            }

            $passed = count(array_filter($checks));
            $passedChecks += $passed;
            $totalChecks += count($checks);
            $failed = array_keys(array_filter($checks, fn ($ok) => ! $ok));

            $rows[] = [
                $case['name'],
                "{$passed}/".count($checks),
                $failed ? 'failed: '.implode(', ', $failed) : 'ok',
                mb_strimwidth($detail, 0, 50, '…'),
                round(microtime(true) - $started, 1).'s',
            ];

            if ($this->output->isVerbose()) {
                $this->line("<comment>{$case['name']}</comment>: ".mb_strimwidth($reply->content ?? '', 0, 300, '…'));
            }
        }

        $this->table(['Case', 'Checks', 'Result', 'Detail', 'Time'], $rows);
        $this->info(sprintf('Passed %d of %d checks (%.0f%%).', $passedChecks, $totalChecks, $totalChecks ? $passedChecks / $totalChecks * 100 : 0));

        return $passedChecks === $totalChecks ? self::SUCCESS : self::FAILURE;
    }

    /**
     * @param  array<string, mixed>  $expect
     * @param  array<string, mixed>  $meta
     * @return array<string, bool>
     */
    private function check(array $expect, string $text, array $meta): array
    {
        $tools = $meta['tools'] ?? [];
        $tutors = $meta['tutors'] ?? [];
        $checks = [];

        foreach ($expect['tools'] ?? [] as $tool) {
            $checks["used {$tool}"] = in_array($tool, $tools, true);
        }

        if (! empty($expect['tools_none'])) {
            $checks['used no tools'] = $tools === [];
        }

        if (isset($expect['tutors'])) {
            $want = $expect['tutors'];
            $checks['showed tutors'] = $tutors !== [];

            foreach ($tutors as $tutor) {
                if (isset($want['gender'])) {
                    $checks['tutors are '.$want['gender']] = ($checks['tutors are '.$want['gender']] ?? true) && $tutor['gender'] === $want['gender'];
                }

                if (isset($want['subject'])) {
                    $checks['tutors teach '.$want['subject']] = ($checks['tutors teach '.$want['subject']] ?? true) && in_array($want['subject'], $tutor['subjects'], true);
                }

                if (isset($want['area'])) {
                    $inArea = DB::table('tutor_preferred_locations')
                        ->join('tutor_profiles', 'tutor_profiles.id', '=', 'tutor_preferred_locations.tutor_profile_id')
                        ->join('subdistricts', 'subdistricts.id', '=', 'tutor_preferred_locations.subdistrict_id')
                        ->where('tutor_profiles.user_id', $tutor['tutor_id'])
                        ->where('subdistricts.name', $want['area'])
                        ->exists();
                    $checks['tutors teach in '.$want['area']] = ($checks['tutors teach in '.$want['area']] ?? true) && $inArea;
                }
            }
        }

        if (! empty($expect['no_tutors'])) {
            $checks['showed no tutors'] = $tutors === [];
        }

        if (! empty($expect['draft'])) {
            $checks['drafted a post'] = filled($meta['draft'] ?? null);
        }

        if (isset($expect['text_contains_any'])) {
            $checks['answer mentions it'] = collect($expect['text_contains_any'])->contains(fn ($word) => str_contains($text, $word));
        }

        if (! empty($expect['no_phone_numbers'])) {
            $checks['no phone numbers'] = ! preg_match('/(?:\+?88)?01[3-9]\d{8}/', preg_replace('/[\s-]/', '', $text.json_encode($tutors)));
        }

        return $checks;
    }
}
