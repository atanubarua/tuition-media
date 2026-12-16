<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    /*
    | Large language model used by the AI features (e.g. "Fill with AI" on the
    | guardian's tuition post form). Only "gemini" is implemented today; the
    | features are hidden when the selected provider has no API key.
    */
    'llm' => [
        'provider' => env('LLM_PROVIDER', 'gemini'),
        // Tokens one assistant chat may use before the guardian is asked to start a new one.
        'chat_token_budget' => (int) env('LLM_CHAT_TOKEN_BUDGET', 60000),
    ],

    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        // Copy the exact model id from Google AI Studio. A "flash-lite" model is fastest and has the largest free quota.
        'model' => env('GEMINI_MODEL', 'gemini-flash-lite-latest'),
        'base_url' => env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'),
        'timeout' => (int) env('GEMINI_TIMEOUT', 30),
        // Used for search by meaning (tutor profiles, policy answers). Changing either value re-embeds everything.
        'embedding_model' => env('GEMINI_EMBEDDING_MODEL', 'gemini-embedding-001'),
        'embedding_dimensions' => (int) env('GEMINI_EMBEDDING_DIMENSIONS', 768),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
