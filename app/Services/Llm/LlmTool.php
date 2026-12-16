<?php

namespace App\Services\Llm;

use Closure;

/**
 * A function the model may call.
 *
 * A tool with a handler is executed by our code and its return value is sent
 * back to the model. A tool without a handler is terminal: when the model
 * calls it, the loop stops and its arguments become the final result. This is
 * how structured output is collected without relying on a provider's JSON
 * mode, which some providers do not allow together with function calling.
 */
final readonly class LlmTool
{
    /**
     * @param  array<string, mixed>  $parameters  JSON Schema (OpenAPI subset) for the arguments.
     * @param  (Closure(array<string, mixed>): array<string, mixed>)|null  $handler
     */
    public function __construct(
        public string $name,
        public string $description,
        public array $parameters,
        public ?Closure $handler = null,
    ) {}

    public function isTerminal(): bool
    {
        return $this->handler === null;
    }
}
