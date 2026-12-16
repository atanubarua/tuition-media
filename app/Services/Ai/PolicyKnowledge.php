<?php

namespace App\Services\Ai;

use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\LlmProvider;
use App\Support\Vector;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Retrieval over the site's own Terms of Service and Privacy Policy, so the
 * assistant answers questions about commission, fees, privacy and how hiring
 * works from the published text instead of from the model's guesses.
 *
 * Each section is one passage. Passage vectors are cached until the text or
 * the embedding model changes; only the question is embedded per call. When
 * embeddings are unavailable it falls back to keyword overlap.
 */
class PolicyKnowledge
{
    private const SOURCES = [
        'terms' => ['title' => 'Terms of Service', 'key' => 'en.static_pages.terms_sections', 'url' => '/terms'],
        'privacy' => ['title' => 'Privacy Policy', 'key' => 'en.static_pages.privacy_sections', 'url' => '/privacy'],
    ];

    public function __construct(private readonly LlmProvider $llm) {}

    /**
     * @return list<array{source: string, section: string, url: string, text: string, score: float}>
     */
    public function search(string $question, int $limit = 3): array
    {
        $passages = $this->passages();

        if ($passages === [] || trim($question) === '') {
            return [];
        }

        $scores = $this->semanticScores($question, $passages) ?? $this->keywordScores($question, $passages);
        arsort($scores);

        return collect(array_slice($scores, 0, $limit, true))
            ->map(fn (float $score, int $index) => [...$passages[$index], 'score' => round($score, 3)])
            ->values()
            ->all();
    }

    /**
     * @return list<array{source: string, section: string, url: string, text: string}>
     */
    public function passages(): array
    {
        $passages = [];

        foreach (self::SOURCES as $source) {
            foreach ((array) trans($source['key'], [], 'en') as $section) {
                if (! is_array($section) || empty($section['heading'])) {
                    continue;
                }

                $lines = [...(array) ($section['body'] ?? []), ...array_map(fn ($item) => "- {$item}", (array) ($section['list'] ?? []))];

                $passages[] = [
                    'source' => $source['title'],
                    'section' => (string) $section['heading'],
                    'url' => $source['url'],
                    'text' => implode("\n", $lines),
                ];
            }
        }

        return $passages;
    }

    /**
     * @param  list<array{source: string, section: string, url: string, text: string}>  $passages
     * @return array<int, float>|null
     */
    private function semanticScores(string $question, array $passages): ?array
    {
        if (! $this->llm->isConfigured()) {
            return null;
        }

        try {
            $documents = array_map(fn ($p) => "{$p['source']} - {$p['section']}\n{$p['text']}", $passages);
            $key = 'ai.policy_vectors.'.hash('sha256', $this->llm->embeddingModel()."\n".implode("\n\n", $documents));

            $packed = Cache::rememberForever($key, fn () => array_map(
                fn (array $vector) => base64_encode(Vector::pack($vector)),
                $this->llm->embed($documents, LlmProvider::EMBED_DOCUMENT),
            ));

            $query = $this->llm->embed([mb_substr($question, 0, 500)], LlmProvider::EMBED_QUERY)[0];

            return array_map(fn (string $vector) => Vector::dot($query, Vector::unpack(base64_decode($vector))), $packed);
        } catch (LlmException $e) {
            Log::warning('ai.policy_search.embed_failed', ['message' => $e->getMessage()]);

            return null;
        }
    }

    /**
     * Share of the question's words that appear in each passage.
     *
     * @param  list<array{source: string, section: string, url: string, text: string}>  $passages
     * @return array<int, float>
     */
    private function keywordScores(string $question, array $passages): array
    {
        $words = fn (string $text) => array_unique(array_filter(
            preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($text)) ?: [],
            fn (string $word) => mb_strlen($word) > 3,
        ));

        $questionWords = $words($question);

        return array_map(function (array $passage) use ($words, $questionWords) {
            if ($questionWords === []) {
                return 0.0;
            }

            $passageWords = $words($passage['section'].' '.$passage['text']);

            return count(array_intersect($questionWords, $passageWords)) / count($questionWords);
        }, $passages);
    }
}
