<?php

namespace App\Jobs;

use App\Services\Ai\TutorEmbedder;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Re-embeds tutor profiles after they change, so search by meaning stays
 * current. Cheap when nothing relevant changed: unchanged text is skipped
 * without calling the API.
 */
class EmbedTutorProfiles implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @param  list<int>  $profileIds
     */
    public function __construct(public array $profileIds)
    {
        $this->afterCommit();
    }

    /** Wait longer after each failure: quotas reset by the minute. */
    public function backoff(): array
    {
        return [60, 300];
    }

    public function handle(TutorEmbedder $embedder): void
    {
        if (! $embedder->isAvailable()) {
            return;
        }

        try {
            $embedder->embed($this->profileIds);
        } catch (LlmRateLimitedException $e) {
            $this->release(120);
        }
    }
}
