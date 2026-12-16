<?php

namespace App\Services\Llm\Exceptions;

/** No API key (or no known provider) is configured, so no call was attempted. */
class LlmNotConfiguredException extends LlmException {}
