<?php

namespace App\Providers;

use App\Models\Notification;
use App\Services\Llm\GeminiProvider;
use App\Services\Llm\LlmProvider;
use App\Services\Llm\UnconfiguredProvider;
use App\Support\UnreadCounts;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use PHPUnit\Framework\TestCase;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(LlmProvider::class, function (): LlmProvider {
            return match (config('services.llm.provider')) {
                'gemini' => new GeminiProvider(
                    apiKey: config('services.gemini.key'),
                    model: (string) config('services.gemini.model'),
                    baseUrl: (string) config('services.gemini.base_url'),
                    timeoutSeconds: (int) config('services.gemini.timeout'),
                    embeddingModelName: (string) config('services.gemini.embedding_model'),
                    embeddingDimensions: (int) config('services.gemini.embedding_dimensions'),
                ),
                // An unknown name disables the AI features instead of breaking every page that resolves them.
                default => new UnconfiguredProvider((string) config('services.llm.provider')),
            };
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // Each "Fill with AI" call costs quota (free tiers allow only so many requests a day).
        RateLimiter::for('ai-post-parse', fn (Request $request) => [
            Limit::perMinute(5)->by('ai-post-parse:minute:'.$request->user()?->id),
            Limit::perDay(30)->by('ai-post-parse:day:'.$request->user()?->id),
        ]);

        RateLimiter::for('ai-chat', fn (Request $request) => [
            Limit::perMinute(8)->by('ai-chat:minute:'.$request->user()?->id),
            Limit::perDay(60)->by('ai-chat:day:'.$request->user()?->id),
        ]);

        Inertia::share('unread_notifications_count', function () {
            $user = auth()->user();

            return $user ? UnreadCounts::notificationsFor($user) : 0;
        });

        Inertia::share('unread_messages_count', function () {
            $user = auth()->user();

            return $user ? UnreadCounts::messagesFor($user) : 0;
        });

        Inertia::share('vapid_public_key', fn () => config('webpush.public_key'));

        Inertia::share('locale', function () {
            return session('locale', config('app.locale'));
        });

        Inertia::share('translations', function () {
            $locale = session('locale', config('app.locale'));

            return trans($locale);
        });

        Inertia::share('latest_notifications', function () {
            $user = auth()->user();

            if (! $user) {
                return [];
            }

            return Notification::where('user_id', $user->id)
                ->latest()
                ->limit(5)
                ->get(['id', 'title', 'message', 'link', 'read_at', 'created_at']);
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        $this->guardTestDatabase();

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Refuse to run the test suite against a database that is not a test
     * database.
     *
     * The suite uses RefreshDatabase, which runs migrate:fresh and therefore
     * drops every table before it starts. If the connection happens to point
     * at the development database, that data is gone with no warning and no
     * confirmation prompt.
     *
     * This is not hypothetical — `php artisan test --env=local` does exactly
     * that. The flag makes Laravel load .env instead of the testing
     * environment, .env points DB_DATABASE at the development database, and
     * the whole thing is wiped before the first assertion runs. .env.testing
     * fixes the default path but cannot defend against an explicit --env
     * override, so this check is the actual backstop.
     *
     * The rule is deliberately blunt: while running tests, the database name
     * must contain "test". Failing loudly on an oddly-named test database is
     * a far better outcome than silently destroying a real one.
     *
     * Detection deliberately does NOT use $app->runningUnitTests(), which is
     * only a check for APP_ENV === 'testing'. Under --env=local it returns
     * false while PHPUnit is very much running, which is precisely the case
     * that needs catching. Checking whether PHPUnit's TestCase is already
     * loaded (autoload disabled) identifies the test process itself, whatever
     * the environment claims to be.
     */
    protected function guardTestDatabase(): void
    {
        $runningTests = class_exists(TestCase::class, false)
            || defined('PHPUNIT_COMPOSER_INSTALL');

        if (! $runningTests) {
            return;
        }

        $connection = config('database.default');
        $driver = config("database.connections.{$connection}.driver");

        // In-memory sqlite has nothing to lose.
        if ($driver === 'sqlite' && config("database.connections.{$connection}.database") === ':memory:') {
            return;
        }

        $database = (string) config("database.connections.{$connection}.database");

        if (str_contains(strtolower($database), 'test')) {
            return;
        }

        throw new RuntimeException(
            "Refusing to run tests against the database [{$database}] on connection [{$connection}]: "
            .'the name does not contain "test", so this is probably the development or production database, '
            .'and the test suite would drop every table in it. '
            .'Run the suite with an explicit test database instead, for example: '
            .'DB_DATABASE=tuition-media-test php artisan test'
        );
    }
}
