<?php

namespace App\Http\Controllers\Guardian;

use App\Http\Controllers\Controller;
use App\Services\Ai\TuitionPostParser;
use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\Exceptions\LlmNotConfiguredException;
use App\Services\Llm\Exceptions\LlmRateLimitedException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * "Fill with AI": returns suggested form values for a free-text request.
 * Nothing is saved here; the guardian reviews the values in the form and
 * submits it as usual, through the normal validation.
 */
class TuitionPostAiController extends Controller
{
    public function __invoke(Request $request, TuitionPostParser $parser): JsonResponse
    {
        abort_unless($request->user()?->role === 'guardian', 403);

        $validated = $request->validate([
            'text' => ['required', 'string', 'min:10', 'max:'.TuitionPostParser::MAX_INPUT_LENGTH],
        ], [
            'text.required' => 'Describe the tuition you need.',
            'text.min' => 'Add a little more detail, for example class, subjects and area.',
            'text.max' => 'Please keep it under '.TuitionPostParser::MAX_INPUT_LENGTH.' characters.',
        ]);

        try {
            return response()->json($parser->parse($validated['text']));
        } catch (LlmNotConfiguredException) {
            return $this->unavailable('The AI assistant is not set up. Please fill in the form yourself.', 503);
        } catch (LlmRateLimitedException) {
            return $this->unavailable('The AI assistant is busy right now. Please try again later or fill in the form yourself.', 503);
        } catch (LlmException $e) {
            report($e);

            return $this->unavailable('The AI assistant could not read that request. Please try rewording it or fill in the form yourself.', 502);
        }
    }

    private function unavailable(string $message, int $status): JsonResponse
    {
        return response()->json(['message' => $message, 'fallback' => true], $status);
    }
}
