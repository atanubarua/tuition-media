<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    /**
     * Locales the application ships translations for.
     *
     * @var list<string>
     */
    public const SUPPORTED = ['en', 'bn'];

    /**
     * Resolve the request locale from ?lang, then the session, then config.
     *
     * This used to be duplicated inline in the four public controllers, which
     * meant every other page — dashboards, settings, auth — rendered with the
     * config default and emitted <html lang="en"> even for a session that had
     * chosen Bangla.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $locale = $request->query('lang');

        if (! is_string($locale) || ! in_array($locale, self::SUPPORTED, true)) {
            $locale = $request->session()->get('locale', config('app.locale'));
        }

        if (! is_string($locale) || ! in_array($locale, self::SUPPORTED, true)) {
            $locale = config('app.fallback_locale');
        }

        app()->setLocale($locale);

        if ($request->hasSession()) {
            $request->session()->put('locale', $locale);
        }

        return $next($request);
    }
}
