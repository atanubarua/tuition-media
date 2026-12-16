<?php

namespace App\Services\Llm\Exceptions;

use RuntimeException;

/** The model call failed: network error, provider error, blocked prompt or a runaway tool loop. */
class LlmException extends RuntimeException {}
