<?php

use App\Http\Controllers\Admin\CommissionController as AdminCommissionController;
use App\Http\Controllers\Admin\ConversationController as AdminConversationController;
use App\Http\Controllers\Admin\GuardianController as AdminGuardianController;
use App\Http\Controllers\Admin\TuitionApplicationController as AdminTuitionApplicationController;
use App\Http\Controllers\Admin\TuitionPostController as AdminTuitionPostController;
use App\Http\Controllers\Admin\TutorController as AdminTutorController;
use App\Http\Controllers\Admin\TutorRequestController as AdminTutorRequestController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FindTutorController;
use App\Http\Controllers\Guardian\ApplicationsController as GuardianAllApplicationsController;
use App\Http\Controllers\Guardian\AssistantController as GuardianAssistantController;
use App\Http\Controllers\Guardian\TuitionApplicationController as GuardianApplicationController;
use App\Http\Controllers\Guardian\TuitionPostAiController;
use App\Http\Controllers\Guardian\TuitionPostController;
use App\Http\Controllers\Guardian\TutorRequestController as GuardianTutorRequestController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\LocationSuggestController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\StaticPageController;
use App\Http\Controllers\SubjectSuggestController;
use App\Http\Controllers\TuitionJobController;
use App\Http\Controllers\TuitionPostShowController;
use App\Http\Controllers\Tutor\ProfileController;
use App\Http\Controllers\Tutor\SavedTuitionPostController;
use App\Http\Controllers\Tutor\TuitionApplicationController;
use App\Http\Controllers\TutorShowController;
use App\Http\Controllers\UnreadCountController;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Bind 'tutor' route parameter to User model with role='tutor'
Route::bind('tutor', function ($value) {
    return User::where('id', $value)->where('role', 'tutor')->firstOrFail();
});

// Bind 'guardian' route parameter to User model with role='guardian'
Route::bind('guardian', function ($value) {
    return User::where('id', $value)->where('role', 'guardian')->firstOrFail();
});

Route::get('/', HomeController::class)->name('home');
Route::post('/lang', function (Request $request) {
    $locale = $request->input('locale');
    if (in_array($locale, ['en', 'bn'], true)) {
        session(['locale' => $locale]);
    }

    return back();
})->name('lang.switch');
// Dev-only design-token reference. Guarded so the route (and its Wayfinder
// helper) never exists in production; reference it as a literal string only.
if (app()->environment('local')) {
    Route::get('/design-system', fn () => Inertia::render('design-system'));
}

Route::get('/terms', [StaticPageController::class, 'terms'])->name('terms');
Route::get('/privacy', [StaticPageController::class, 'privacy'])->name('privacy');
Route::get('/contact', [StaticPageController::class, 'contact'])->name('contact');

Route::get('/find-tutors', [FindTutorController::class, 'index'])->name('find-tutors');
Route::get('/tuition-jobs', [TuitionJobController::class, 'index'])->name('tuition-jobs.index');
Route::get('/api/locations', LocationSuggestController::class)->name('api.locations');
Route::get('/api/subjects', SubjectSuggestController::class)->name('api.subjects');
Route::get('/tuition-posts/{tuitionPost}', TuitionPostShowController::class)->name('tuition-posts.show');
Route::get('/tutors/{tutor}', TutorShowController::class)->name('tutors.show');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('admin/tuition-posts', [AdminTuitionPostController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tuition-posts.index');
    Route::get('admin/tuition-posts/{tuitionPost}', [AdminTuitionPostController::class, 'show'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tuition-posts.show');
    Route::get('admin/applications', [AdminTuitionApplicationController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.applications.index');
    Route::get('admin/applications/best-match', [AdminTuitionApplicationController::class, 'bestMatch'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.applications.best-match');
    Route::patch('admin/applications/{application}/contact-status', [AdminTuitionApplicationController::class, 'updateContactStatus'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.applications.contact-status');
    Route::patch('admin/applications/{application}/commission-payment-status', [AdminTuitionApplicationController::class, 'updateCommissionPaymentStatus'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.applications.commission-payment-status');
    Route::patch('admin/applications/{application}/hire', [AdminTuitionApplicationController::class, 'hire'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.applications.hire');
    Route::get('admin/commissions', [AdminCommissionController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.commissions.index');
    Route::patch('admin/commissions/{application}/payment', [AdminCommissionController::class, 'updatePayment'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.commissions.payment');
    Route::get('admin/tutors', [AdminTutorController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutors.index');
    Route::get('admin/tutors/search', [AdminTutorController::class, 'search'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutors.search');
    Route::get('admin/tutors/{tutor}', [AdminTutorController::class, 'show'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutors.show');
    Route::get('admin/tutor-requests', [AdminTutorRequestController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutor-requests.index');
    Route::patch('admin/tutor-requests/{tutorRequest}', [AdminTutorRequestController::class, 'update'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutor-requests.update');
    Route::patch('admin/tutor-requests/{tutorRequest}/assign', [AdminTutorRequestController::class, 'assign'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.tutor-requests.assign');
    Route::get('admin/guardians', [AdminGuardianController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.guardians.index');
    Route::post('admin/guardians', [AdminGuardianController::class, 'store'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.guardians.store');
    Route::put('admin/guardians/{guardian}', [AdminGuardianController::class, 'update'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.guardians.update');
    Route::delete('admin/guardians/{guardian}', [AdminGuardianController::class, 'destroy'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.guardians.destroy');

    Route::get('guardian/assistant', [GuardianAssistantController::class, 'index'])->name('guardian.assistant.index');
    Route::post('guardian/assistant/messages', [GuardianAssistantController::class, 'send'])
        ->middleware('throttle:ai-chat')
        ->name('guardian.assistant.send');
    Route::delete('guardian/assistant/{conversation}', [GuardianAssistantController::class, 'destroy'])->name('guardian.assistant.destroy');
    Route::post('guardian/tuition-posts/ai-parse', TuitionPostAiController::class)
        ->middleware('throttle:ai-post-parse')
        ->name('guardian.tuition-posts.ai-parse');
    Route::resource('guardian/tuition-posts', TuitionPostController::class)
        ->names('guardian.tuition-posts');

    Route::get('guardian/applications', GuardianAllApplicationsController::class)->name('guardian.applications.all');
    Route::get('guardian/tuition-posts/{tuitionPost}/applications', [GuardianApplicationController::class, 'index'])->name('guardian.applications.index');
    Route::patch('guardian/tuition-posts/{tuitionPost}/applications/{application}', [GuardianApplicationController::class, 'updateStatus'])->name('guardian.applications.update');

    Route::get('tutor/profile/edit', [ProfileController::class, 'edit'])->name('tutor.profile.edit');
    Route::put('tutor/profile', [ProfileController::class, 'update'])->name('tutor.profile.update');

    Route::post('tuition-posts/{tuitionPost}/apply', [TuitionApplicationController::class, 'store'])->name('tuition-posts.apply');
    Route::post('tuition-posts/{tuitionPost}/save', [SavedTuitionPostController::class, 'store'])->name('tutor.saved-posts.store');
    Route::delete('tuition-posts/{tuitionPost}/save', [SavedTuitionPostController::class, 'destroy'])->name('tutor.saved-posts.destroy');
    Route::get('tutor/applications', [TuitionApplicationController::class, 'index'])->name('tutor.applications.index');
    Route::get('guardian/tutor-requests', [GuardianTutorRequestController::class, 'index'])->name('guardian.tutor-requests.index');
    Route::post('guardian/tutor-requests', [GuardianTutorRequestController::class, 'store'])->name('guardian.tutor-requests.store');

    // Lightweight JSON poll for live badge counts (avoids full Inertia reloads).
    Route::get('unread-counts', UnreadCountController::class)->name('unread-counts');

    // Messaging: guardians/tutors have one support thread; admins share an inbox.
    Route::get('messages', [MessageController::class, 'show'])->name('messages.show');
    Route::post('messages', [MessageController::class, 'store'])->name('messages.store');

    Route::get('admin/messages', [AdminConversationController::class, 'index'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.messages.index');
    Route::get('admin/messages/search-users', [AdminConversationController::class, 'searchUsers'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.messages.search-users');
    Route::post('admin/messages/start', [AdminConversationController::class, 'start'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.messages.start');
    Route::get('admin/messages/{conversation}', [AdminConversationController::class, 'show'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.messages.show');
    Route::post('admin/messages/{conversation}', [AdminConversationController::class, 'reply'])
        ->middleware(EnsureUserIsAdmin::class)
        ->name('admin.messages.reply');

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('notifications/mark-read', [NotificationController::class, 'markRead'])->name('notifications.mark-read');
    Route::get('notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');

    Route::post('push/subscribe', [PushSubscriptionController::class, 'store'])->name('push.subscribe');
    Route::delete('push/subscribe', [PushSubscriptionController::class, 'destroy'])->name('push.unsubscribe');
});

require __DIR__.'/settings.php';
