<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Models\User;
use App\Support\BangladeshPhoneNumber;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
        Fortify::authenticateUsing(function (Request $request) {
            $phone = BangladeshPhoneNumber::normalize($request->input('phone'));

            if ($phone === null) {
                throw ValidationException::withMessages([
                    'phone' => __('Please enter a valid Bangladesh mobile number.'),
                ]);
            }

            $user = User::query()
                ->whereIn('phone', BangladeshPhoneNumber::variants($phone))
                ->first();

            if (! $user || ! password_verify($request->string('password')->toString(), $user->password)) {
                return null;
            }

            return $user;
        });

        Fortify::redirects('login', function () {
            return match (request()->user()->role) {
                User::ROLE_ADMIN => '/dashboard',
                User::ROLE_TUTOR => '/',
                default => '/dashboard',
            };
        });

        Fortify::redirects('register', function () {
            return match (request()->user()->role) {
                User::ROLE_ADMIN => '/dashboard',
                User::ROLE_TUTOR => '/',
                default => '/dashboard',
            };
        });
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(function (Request $request) {
            if ($redirect = $request->query('redirect')) {
                session(['url.intended' => $redirect]);
            }

            return Inertia::render('auth/login', [
                'canResetPassword' => Features::enabled(Features::resetPasswords()),
                'canRegister' => Features::enabled(Features::registration()),
                'status' => $request->session()->get('status'),
            ]);
        });

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::registerView(function (Request $request) {
            if ($redirect = $request->query('redirect')) {
                session(['url.intended' => $redirect]);
            }

            return Inertia::render('auth/register');
        });

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        RateLimiter::for('login', function (Request $request) {
            $phone = BangladeshPhoneNumber::normalize($request->input(Fortify::username()));
            $identifier = $phone ?? $request->input(Fortify::username());
            $throttleKey = Str::transliterate(Str::lower($identifier.'|'.$request->ip()));

            return Limit::perMinute(5)->by($throttleKey);
        });
    }
}
