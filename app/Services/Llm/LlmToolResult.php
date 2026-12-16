<?php

namespace App\Services\Llm;

final readonly class LlmToolResult
{
    /**
     * @param  array<string, mixed>|null  $finalArguments  Arguments of the terminal tool call, if the model made one.
     * @param  list<string>  $toolCalls  Names of the non-terminal tools called, in order.
     */
    public function __construct(
        public ?string $finalTool,
        public ?array $finalArguments,
        public string $text,
        public array $toolCalls,
        public int $steps,
        public int $inputTokens,
        public int $outputTokens,
    ) {}

    public function calledTerminalTool(string $name): bool
    {
        return $this->finalTool === $name && is_array($this->finalArguments);
    }
}
