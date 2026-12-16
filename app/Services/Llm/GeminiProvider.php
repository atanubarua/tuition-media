<?php

namespace App\Services\Llm;

use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\Exceptions\LlmNotConfiguredException;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Google Gemini over its REST API (generateContent with function calling).
 *
 * The model's own turn is appended to the conversation exactly as returned,
 * never rebuilt from parsed fields: newer Gemini models attach a
 * "thoughtSignature" to function-call parts and reject the next request if it
 * is missing.
 */
class GeminiProvider implements LlmProvider
{
    public function __construct(
        private readonly ?string $apiKey,
        private readonly string $model,
        private readonly string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta',
        private readonly int $timeoutSeconds = 20,
    ) {}

    public function name(): string
    {
        return 'gemini';
    }

    public function isConfigured(): bool
    {
        return filled($this->apiKey) && filled($this->model);
    }

    public function runWithTools(LlmToolRequest $request): LlmToolResult
    {
        if (! $this->isConfigured()) {
            throw new LlmNotConfiguredException('Gemini API key or model is not configured.');
        }

        $contents = [
            ['role' => 'user', 'parts' => [['text' => $request->prompt]]],
        ];
        $toolCalls = [];
        $inputTokens = 0;
        $outputTokens = 0;

        for ($step = 1; $step <= $request->maxSteps; $step++) {
            $body = $this->send($request, $contents);

            $inputTokens += (int) data_get($body, 'usageMetadata.promptTokenCount', 0);
            $outputTokens += (int) data_get($body, 'usageMetadata.candidatesTokenCount', 0);

            $content = data_get($body, 'candidates.0.content');

            if (! is_array($content)) {
                $reason = data_get($body, 'promptFeedback.blockReason')
                    ?? data_get($body, 'candidates.0.finishReason')
                    ?? 'no candidates';

                throw new LlmException("Gemini returned no content ({$reason}).");
            }

            $parts = $content['parts'] ?? [];
            $calls = array_values(array_filter($parts, fn ($part) => isset($part['functionCall'])));

            if ($calls === []) {
                return new LlmToolResult(
                    finalTool: null,
                    finalArguments: null,
                    text: $this->text($parts),
                    toolCalls: $toolCalls,
                    steps: $step,
                    inputTokens: $inputTokens,
                    outputTokens: $outputTokens,
                );
            }

            $contents[] = $content;
            $responses = [];

            foreach ($calls as $part) {
                $call = $part['functionCall'];
                $name = (string) ($call['name'] ?? '');
                $arguments = is_array($call['args'] ?? null) ? $call['args'] : [];
                $tool = $request->tool($name);

                if ($tool?->isTerminal()) {
                    return new LlmToolResult(
                        finalTool: $name,
                        finalArguments: $arguments,
                        text: $this->text($parts),
                        toolCalls: $toolCalls,
                        steps: $step,
                        inputTokens: $inputTokens,
                        outputTokens: $outputTokens,
                    );
                }

                $toolCalls[] = $name;
                $response = ['name' => $name, 'response' => $this->execute($tool, $name, $arguments)];

                if (isset($call['id'])) {
                    $response['id'] = $call['id'];
                }

                $responses[] = ['functionResponse' => $response];
            }

            $contents[] = ['role' => 'user', 'parts' => $responses];
        }

        throw new LlmException("Gemini did not finish within {$request->maxSteps} steps.");
    }

    /**
     * @param  list<array<string, mixed>>  $contents
     * @return array<string, mixed>
     */
    private function send(LlmToolRequest $request, array $contents): array
    {
        $payload = [
            'systemInstruction' => ['parts' => [['text' => $request->system]]],
            'contents' => $contents,
            'generationConfig' => ['temperature' => $request->temperature],
        ];

        if ($request->tools !== []) {
            $payload['tools'] = [[
                'functionDeclarations' => array_map(fn (LlmTool $tool) => [
                    'name' => $tool->name,
                    'description' => $tool->description,
                    'parameters' => $tool->parameters,
                ], $request->tools),
            ]];
        }

        try {
            $response = Http::withHeaders(['x-goog-api-key' => (string) $this->apiKey])
                ->acceptJson()
                ->timeout($this->timeoutSeconds)
                ->post(rtrim($this->baseUrl, '/')."/models/{$this->model}:generateContent", $payload);
        } catch (ConnectionException $e) {
            throw new LlmException('Could not reach Gemini: '.$e->getMessage(), previous: $e);
        }

        $this->guard($response);

        return $response->json() ?? [];
    }

    private function guard(Response $response): void
    {
        if ($response->status() === 429) {
            throw new LlmRateLimitedException('Gemini quota exceeded (429).');
        }

        if ($response->failed()) {
            // The status and Google's error message only: never the request, which holds user text.
            $message = (string) data_get($response->json(), 'error.message', 'unknown error');

            throw new LlmException("Gemini request failed ({$response->status()}): {$message}");
        }
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    private function execute(?LlmTool $tool, string $name, array $arguments): array
    {
        if ($tool === null) {
            return ['error' => "Unknown tool \"{$name}\"."];
        }

        try {
            return ($tool->handler)($arguments);
        } catch (Throwable $e) {
            report($e);

            return ['error' => 'The tool failed. Continue without it.'];
        }
    }

    /**
     * @param  list<array<string, mixed>>  $parts
     */
    private function text(array $parts): string
    {
        return trim(implode("\n", array_map(
            fn ($part) => (string) $part['text'],
            array_filter($parts, fn ($part) => isset($part['text']) && empty($part['thought'])),
        )));
    }
}
