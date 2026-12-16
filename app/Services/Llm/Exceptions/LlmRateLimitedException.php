<?php

namespace App\Services\Llm\Exceptions;

/** The provider answered 429: our quota (e.g. a free-tier daily limit) is used up for now. */
class LlmRateLimitedException extends LlmException {}
