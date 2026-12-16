<?php

namespace App\Services\Llm;

use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\Exceptions\LlmNotConfiguredException;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Closure;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Google Gemini over its REST API (generateContent with function calling,
 * streamGenerateContent for streamed answers, batchEmbedContents for search).
 *
 * The model's own turn is appended to the conversation as returned, never
 * rebuilt from parsed fields: newer Gemini models attach a "thoughtSignature"
 * to parts and reject the next request if it is missing.
 */
class GeminiProvider implements LlmProvider
{
    private const EMBED_BATCH_SIZE = 100;

    public function __construct(
        private readonly ?string $apiKey,
        private readonly string $model,
        private readonly string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta',
        private readonly int $timeoutSeconds = 30,
        private readonly string $embeddingModelName = 'gemini-embedding-001',
        private readonly int $embeddingDimensions = 768,
    ) {}

    public function name(): string
    {
        return 'gemini';
    }

    public function isConfigured(): bool
    {
        return filled($this->apiKey) && filled($this->model);
    }

    public function embeddingModel(): string
    {
        return "gemini/{$this->embeddingModelName}/{$this->embeddingDimensions}";
    }

    public function runWithTools(LlmToolRequest $request): LlmToolResult
    {
        return $this->loop($request, null);
    }

    public function streamWithTools(LlmToolRequest $request, Closure $onEvent): LlmToolResult
    {
        return $this->loop($request, $onEvent);
    }

    public function embed(array $texts, string $purpose): array
    {
        $this->ensureConfigured();

        if ($texts === []) {
            return [];
        }

        $taskType = $purpose === self::EMBED_QUERY ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT';
        $vectors = [];

        foreach (array_chunk(array_values($texts), self::EMBED_BATCH_SIZE) as $chunk) {
            $response = $this->post("models/{$this->embeddingModelName}:batchEmbedContents", [
                'requests' => array_map(fn (string $text) => [
                    'model' => "models/{$this->embeddingModelName}",
                    'content' => ['parts' => [['text' => $text]]],
                    'taskType' => $taskType,
                    'outputDimensionality' => $this->embeddingDimensions,
                ], $chunk),
            ]);

            $embeddings = $response->json('embeddings');

            if (! is_array($embeddings) || count($embeddings) !== count($chunk)) {
                throw new LlmException('Gemini returned the wrong number of embeddings.');
            }

            foreach ($embeddings as $embedding) {
                $vectors[] = $this->normalize(array_map('floatval', (array) ($embedding['values'] ?? [])));
            }
        }

        return $vectors;
    }

    /**
     * @param  (Closure(string, string): void)|null  $onEvent  Null for a plain request, a listener to stream.
     */
    private function loop(LlmToolRequest $request, ?Closure $onEvent): LlmToolResult
    {
        $this->ensureConfigured();

        $contents = [];

        foreach ($request->history as $turn) {
            $contents[] = [
                'role' => $turn['role'] === 'assistant' ? 'model' : 'user',
                'parts' => [['text' => $turn['text']]],
            ];
        }

        $contents[] = ['role' => 'user', 'parts' => [['text' => $request->prompt]]];
        $toolCalls = [];
        $inputTokens = 0;
        $outputTokens = 0;
        $text = '';

        for ($step = 1; $step <= $request->maxSteps; $step++) {
            ['content' => $content, 'usage' => $usage, 'reason' => $reason] = $onEvent
                ? $this->streamStep($request, $contents, $onEvent)
                : $this->step($request, $contents);

            $inputTokens += (int) ($usage['promptTokenCount'] ?? 0);
            $outputTokens += (int) ($usage['candidatesTokenCount'] ?? 0);

            if ($content === null) {
                throw new LlmException("Gemini returned no content ({$reason}).");
            }

            $parts = $content['parts'] ?? [];
            $text .= ($text !== '' && $this->text($parts) !== '' ? "\n" : '').$this->text($parts);
            $calls = array_values(array_filter($parts, fn ($part) => isset($part['functionCall'])));

            if ($calls === []) {
                return new LlmToolResult(null, null, $text, $toolCalls, $step, $inputTokens, $outputTokens);
            }

            $contents[] = $content;
            $responses = [];

            foreach ($calls as $part) {
                $call = $part['functionCall'];
                $name = (string) ($call['name'] ?? '');
                $arguments = is_array($call['args'] ?? null) ? $call['args'] : [];
                $tool = $request->tool($name);

                if ($tool?->isTerminal()) {
                    return new LlmToolResult($name, $arguments, $text, $toolCalls, $step, $inputTokens, $outputTokens);
                }

                $toolCalls[] = $name;

                if ($onEvent) {
                    $onEvent('tool', $name);
                }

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
     * @return array{content: ?array<string, mixed>, usage: array<string, mixed>, reason: string}
     */
    private function step(LlmToolRequest $request, array $contents): array
    {
        $body = $this->post("models/{$this->model}:generateContent", $this->payload($request, $contents))->json() ?? [];
        $content = data_get($body, 'candidates.0.content');

        return [
            'content' => is_array($content) ? $content : null,
            'usage' => (array) ($body['usageMetadata'] ?? []),
            'reason' => (string) (data_get($body, 'promptFeedback.blockReason') ?? data_get($body, 'candidates.0.finishReason') ?? 'no candidates'),
        ];
    }

    /**
     * Reads one streamed step (server-sent events) and puts its pieces back
     * together: text is sent to the listener as it arrives and merged into
     * one part; function calls are kept exactly as received.
     *
     * @param  list<array<string, mixed>>  $contents
     * @param  Closure(string, string): void  $onEvent
     * @return array{content: ?array<string, mixed>, usage: array<string, mixed>, reason: string}
     */
    private function streamStep(LlmToolRequest $request, array $contents, Closure $onEvent): array
    {
        $buffer = '';
        $text = '';
        $textSignature = null;
        $calls = [];
        $usage = [];
        $reason = 'no candidates';
        $sawContent = false;

        $handle = function (string $line) use (&$text, &$textSignature, &$calls, &$usage, &$reason, &$sawContent, $onEvent): void {
            $line = trim($line);

            if (! str_starts_with($line, 'data:')) {
                return;
            }

            $chunk = json_decode(trim(substr($line, 5)), true);

            if (! is_array($chunk)) {
                return;
            }

            $usage = (array) ($chunk['usageMetadata'] ?? $usage);
            $reason = (string) (data_get($chunk, 'promptFeedback.blockReason') ?? data_get($chunk, 'candidates.0.finishReason') ?? $reason);

            foreach ((array) data_get($chunk, 'candidates.0.content.parts', []) as $part) {
                $sawContent = true;

                if (isset($part['functionCall'])) {
                    $calls[] = $part;
                } elseif (isset($part['text']) && empty($part['thought'])) {
                    $text .= $part['text'];
                    $textSignature = $part['thoughtSignature'] ?? $textSignature;

                    if ($part['text'] !== '') {
                        $onEvent('text', $part['text']);
                    }
                }
            }
        };

        $feed = function (string $chunk) use (&$buffer, $handle): void {
            $buffer .= $chunk;

            while (($newline = strpos($buffer, "\n")) !== false) {
                $handle(substr($buffer, 0, $newline));
                $buffer = substr($buffer, $newline + 1);
            }
        };

        $sink = new CallbackSink($feed);
        $response = $this->post("models/{$this->model}:streamGenerateContent?alt=sse", $this->payload($request, $contents), $sink);

        // Faked responses (tests) do not write to the sink.
        if (! $sink->received()) {
            $feed($response->body());
        }

        $handle($buffer);

        if (! $sawContent) {
            return ['content' => null, 'usage' => $usage, 'reason' => $reason];
        }

        $parts = [];

        if ($text !== '') {
            $parts[] = array_filter(['text' => $text, 'thoughtSignature' => $textSignature], fn ($value) => $value !== null);
        }

        return ['content' => ['role' => 'model', 'parts' => [...$parts, ...$calls]], 'usage' => $usage, 'reason' => $reason];
    }

    /**
     * @param  list<array<string, mixed>>  $contents
     * @return array<string, mixed>
     */
    private function payload(LlmToolRequest $request, array $contents): array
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

        return $payload;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function post(string $path, array $payload, ?CallbackSink $sink = null): Response
    {
        try {
            $pending = Http::withHeaders(['x-goog-api-key' => (string) $this->apiKey])
                ->acceptJson()
                ->timeout($this->timeoutSeconds)
                // Overload (503) and internal (500) errors are usually gone a second later.
                ->retry([1000, 2500], when: fn ($e) => $e instanceof RequestException && in_array($e->response->status(), [500, 503], true), throw: false);

            if ($sink !== null) {
                $pending = $pending->withOptions(['sink' => $sink]);
            }

            $response = $pending->post(rtrim($this->baseUrl, '/').'/'.$path, $payload);
        } catch (ConnectionException $e) {
            throw new LlmException('Could not reach Gemini: '.$e->getMessage(), previous: $e);
        }

        if ($response->status() === 429) {
            throw new LlmRateLimitedException('Gemini quota exceeded (429).');
        }

        if ($response->failed()) {
            // The status and Google's error message only: never the request, which holds user text.
            $message = (string) data_get($response->json(), 'error.message', 'unknown error');

            throw new LlmException("Gemini request failed ({$response->status()}): {$message}");
        }

        return $response;
    }

    private function ensureConfigured(): void
    {
        if (! $this->isConfigured()) {
            throw new LlmNotConfiguredException('Gemini API key or model is not configured.');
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

    /**
     * @param  list<float>  $vector
     * @return list<float>
     */
    private function normalize(array $vector): array
    {
        $length = sqrt(array_sum(array_map(fn (float $value) => $value * $value, $vector)));

        return $length > 0 ? array_map(fn (float $value) => $value / $length, $vector) : $vector;
    }
}
