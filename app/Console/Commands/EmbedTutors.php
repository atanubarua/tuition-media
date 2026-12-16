<?php

namespace App\Console\Commands;

use App\Services\Ai\TutorEmbedder;
use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Illuminate\Console\Command;

/**
 * Embeds tutor profiles that have no embedding yet (or one from another
 * model). New and edited profiles are embedded by a queued job; this is for
 * existing data and for switching embedding models.
 */
class EmbedTutors extends Command
{
    protected $signature = 'ai:embed-tutors
        {--limit= : Embed at most this many profiles}
        {--district= : Only tutors who teach in this district (id), e.g. to cover one city first}
        {--batch=20 : Profiles per API request (the free tier refuses large batches)}
        {--sleep=15 : Seconds to wait between requests}
        {--retry-wait=65 : Seconds to wait when rate limited before trying again (0 to stop instead)}';

    protected $description = 'Create search embeddings for tutor profiles that do not have one';

    public function handle(TutorEmbedder $embedder): int
    {
        if (! $embedder->isAvailable()) {
            $this->error('No LLM is configured. Set GEMINI_API_KEY in .env first.');

            return self::FAILURE;
        }

        $limit = $this->option('limit') !== null ? (int) $this->option('limit') : null;
        $district = $this->option('district') !== null ? (int) $this->option('district') : null;
        $ids = $embedder->staleProfileIds($limit, $district);

        if ($ids->isEmpty()) {
            $this->info('Every tutor profile already has a current embedding.');

            return self::SUCCESS;
        }

        $this->info("Embedding {$ids->count()} tutor profiles...");
        $bar = $this->output->createProgressBar($ids->count());
        $embedded = 0;

        foreach ($ids->chunk(max(1, (int) $this->option('batch'))) as $index => $chunk) {
            if ($index > 0) {
                sleep((int) $this->option('sleep'));
            }

            try {
                $embedded += $this->embedWithRetry($embedder, $chunk->all());
            } catch (LlmRateLimitedException) {
                $bar->finish();
                $this->newLine();
                $this->warn("Still rate limited after {$embedded} profiles; the daily quota may be used up. Run the command again later to continue.");

                return self::FAILURE;
            } catch (LlmException $e) {
                $bar->finish();
                $this->newLine();
                $this->error($e->getMessage());

                return self::FAILURE;
            }

            $bar->advance($chunk->count());
        }

        $bar->finish();
        $this->newLine();
        $this->info("Embedded {$embedded} profiles.");

        return self::SUCCESS;
    }

    /**
     * Free-tier quotas are counted per minute, so a 429 usually clears after
     * a short wait. Gives up after a few tries (likely the daily quota).
     *
     * @param  list<int>  $ids
     *
     * @throws LlmException
     */
    private function embedWithRetry(TutorEmbedder $embedder, array $ids): int
    {
        $wait = (int) $this->option('retry-wait');

        for ($attempt = 1; ; $attempt++) {
            try {
                return $embedder->embed($ids)['embedded'];
            } catch (LlmRateLimitedException $e) {
                if ($attempt >= 3 || $wait <= 0) {
                    throw $e;
                }

                $this->output->write(" <comment>rate limited, waiting {$wait}s</comment>");
                sleep($wait);
            }
        }
    }
}
