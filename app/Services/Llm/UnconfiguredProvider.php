<?php

namespace App\Services\Llm;

use App\Services\Llm\Exceptions\LlmNotConfiguredException;

/** Stands in when LLM_PROVIDER names a provider we have not implemented. */
class UnconfiguredProvider implements LlmProvider
{
    public function __construct(private readonly string $requested) {}

    public function name(): string
    {
        return $this->requested ?: 'none';
    }

    public function isConfigured(): bool
    {
        return false;
    }

    public function runWithTools(LlmToolRequest $request): LlmToolResult
    {
        throw new LlmNotConfiguredException("Unknown LLM_PROVIDER \"{$this->requested}\".");
    }
}
