<?php

namespace App\Console\Commands;

use App\Services\Ai\TutorSemanticSearch;
use App\Services\Llm\LlmProvider;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Measures search by meaning against real embeddings.
 *
 * Each case is a guardian's wish in their own words, and the bio phrases
 * that would satisfy it. The wording deliberately avoids the bio's words
 * ("recite the holy book" for "Quran"), so a hit means the model understood
 * the meaning, not that words matched. Each case is scored against the
 * ranking without meaning (verified, then most experienced first), on the
 * same filtered tutors.
 *
 * Calls the live API (one embedding per case). Needs embedded tutors: run
 * `php artisan ai:embed-tutors --district=<id>` for the district first.
 */
class EvalTutorSearch extends Command
{
    protected $signature = 'ai:eval-tutor-search
        {--district= : District id to search in (defaults to the district with the most embedded tutors)}
        {--k=5 : Results scored per case}
        {--delay=1 : Seconds between cases}';

    protected $description = 'Score tutor search by meaning against a baseline, using the live embedding model';

    public function handle(TutorSemanticSearch $search, LlmProvider $llm): int
    {
        if (! $llm->isConfigured()) {
            $this->error('No LLM is configured. Set GEMINI_API_KEY in .env first.');

            return self::FAILURE;
        }

        $district = $this->option('district') !== null ? (int) $this->option('district') : $this->busiestDistrict($llm);

        if ($district === null) {
            $this->error('No tutor embeddings yet. Run php artisan ai:embed-tutors first.');

            return self::FAILURE;
        }

        $cases = json_decode((string) file_get_contents(base_path('tests/Evals/tutor-search-cases.json')), true);
        $k = max(1, (int) $this->option('k'));
        $rows = [];
        $totals = ['meaning_p' => 0.0, 'base_p' => 0.0, 'meaning_hit' => 0, 'base_hit' => 0];

        $baseline = $search->search(['district_ids' => [$district], 'limit' => $k]);

        foreach ($cases as $index => $case) {
            if ($index > 0) {
                sleep((int) $this->option('delay'));
            }

            $found = $search->search(['query' => $case['query'], 'district_ids' => [$district], 'limit' => $k]);

            if ($found['ranked_by'] !== 'meaning') {
                $this->error('The query could not be embedded (rate limit or API error). Try again in a minute.');

                return self::FAILURE;
            }

            $relevant = fn (array $tutor) => collect($case['relevant'])->contains(fn (string $phrase) => stripos($tutor['bio'], $phrase) !== false);
            $meaning = array_map($relevant, $found['results']);
            $base = array_map($relevant, $baseline['results']);

            $meaningP = count(array_filter($meaning)) / $k;
            $baseP = count(array_filter($base)) / $k;
            $meaningHit = in_array(true, array_slice($meaning, 0, 3), true);
            $baseHit = in_array(true, array_slice($base, 0, 3), true);

            $totals['meaning_p'] += $meaningP;
            $totals['base_p'] += $baseP;
            $totals['meaning_hit'] += (int) $meaningHit;
            $totals['base_hit'] += (int) $baseHit;

            $rows[] = [
                mb_strimwidth($case['query'], 0, 60, '…'),
                sprintf('%d/%d', count(array_filter($meaning)), $k),
                sprintf('%d/%d', count(array_filter($base)), $k),
                $meaningHit ? 'yes' : 'NO',
            ];
        }

        $n = count($cases);
        $this->table(['Guardian asks', "Relevant in top {$k}", 'Baseline', 'Hit in top 3'], $rows);
        $this->newLine();
        $this->info(sprintf(
            'Search by meaning: precision@%d %.0f%%, hit@3 %d/%d (%.0f%%).',
            $k, $totals['meaning_p'] / $n * 100, $totals['meaning_hit'], $n, $totals['meaning_hit'] / $n * 100,
        ));
        $this->line(sprintf(
            'Baseline (verified, most experienced first): precision@%d %.0f%%, hit@3 %d/%d (%.0f%%).',
            $k, $totals['base_p'] / $n * 100, $totals['base_hit'], $n, $totals['base_hit'] / $n * 100,
        ));
        $this->line("Searched {$baseline['candidates']} tutors in district {$district}.");

        return self::SUCCESS;
    }

    private function busiestDistrict(LlmProvider $llm): ?int
    {
        $row = DB::table('tutor_embeddings')
            ->join('tutor_preferred_locations', 'tutor_preferred_locations.tutor_profile_id', '=', 'tutor_embeddings.tutor_profile_id')
            ->join('subdistricts', 'subdistricts.id', '=', 'tutor_preferred_locations.subdistrict_id')
            ->where('tutor_embeddings.model', $llm->embeddingModel())
            ->groupBy('subdistricts.district_id')
            ->orderByRaw('count(distinct tutor_embeddings.tutor_profile_id) desc')
            ->first(['subdistricts.district_id']);

        return $row ? (int) $row->district_id : null;
    }
}
