<?php

namespace App\Services\Llm;

final readonly class LlmToolRequest
{
    /**
     * @param  list<LlmTool>  $tools
     */
    public function __construct(
        public string $system,
        public string $prompt,
        public array $tools,
        public int $maxSteps = 6,
        public float $temperature = 0.1,
    ) {}

    public function tool(string $name): ?LlmTool
    {
        foreach ($this->tools as $tool) {
            if ($tool->name === $name) {
                return $tool;
            }
        }

        return null;
    }
}
