<?php

namespace App\Services\Llm;

use App\Services\Llm\Exceptions\LlmException;
use Closure;

/**
 * A large language model behind a provider-neutral interface.
 *
 * Each implementation owns its own wire format (message shapes, tool-call
 * encoding, provider-specific fields that must be echoed back between turns),
 * so callers only describe the task and the tools, and get back a neutral
 * result. Swap providers with LLM_PROVIDER in .env.
 */
interface LlmProvider
{
    public const EMBED_DOCUMENT = 'document';

    public const EMBED_QUERY = 'query';

    /** Short identifier used in logs, e.g. "gemini". */
    public function name(): string;

    /** Whether the provider has the credentials it needs to make calls. */
    public function isConfigured(): bool;

    /**
     * Run a tool-use loop: send the prompt, execute the tools the model asks
     * for, feed their results back, and stop when the model calls a terminal
     * tool (one without a handler), answers in plain text, or the step limit
     * is reached.
     *
     * @throws LlmException
     */
    public function runWithTools(LlmToolRequest $request): LlmToolResult;

    /**
     * The same loop, streaming the model's text as it is written.
     *
     * $onEvent receives ('text', string $delta) for each piece of the answer
     * and ('tool', string $name) before each tool runs.
     *
     * @param  Closure(string, string): void  $onEvent
     *
     * @throws LlmException
     */
    public function streamWithTools(LlmToolRequest $request, Closure $onEvent): LlmToolResult;

    /**
     * Embed texts for semantic search. Vectors are returned unit-length, so
     * the dot product of two of them is their cosine similarity.
     *
     * @param  list<string>  $texts
     * @param  self::EMBED_*  $purpose  Documents to be searched, or the search query.
     * @return list<list<float>>
     *
     * @throws LlmException
     */
    public function embed(array $texts, string $purpose): array;

    /** Identifies the embedding model, so vectors from different models are never compared. */
    public function embeddingModel(): string;
}
