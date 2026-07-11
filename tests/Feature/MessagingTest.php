<?php

use App\Jobs\SendWebPushNotification;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

test('guardian opening messages auto-creates their support thread', function () {
    $guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);

    $this->actingAs($guardian)->get('/messages')->assertOk();

    $this->assertDatabaseHas('conversations', [
        'user_id' => $guardian->id,
        'participant_role' => 'guardian',
    ]);
});

test('tutor can send a message to support', function () {
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    $this->actingAs($tutor)->post('/messages', ['body' => 'Hello support'])->assertRedirect();

    $conversation = Conversation::where('user_id', $tutor->id)->firstOrFail();
    expect($conversation->messages()->count())->toBe(1);
    expect($conversation->admin_unread_count)->toBe(1);
});

test('a user message notifies every admin', function () {
    Queue::fake();

    $admin1 = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $admin2 = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);

    $this->actingAs($guardian)->post('/messages', ['body' => 'Need help']);

    expect(Notification::where('type', 'new_message')->where('user_id', $admin1->id)->exists())->toBeTrue();
    expect(Notification::where('type', 'new_message')->where('user_id', $admin2->id)->exists())->toBeTrue();

    // new_message is in the webpush emergency map for admins, so push is queued.
    Queue::assertPushed(SendWebPushNotification::class);
});

test('a non-admin cannot access the admin inbox', function () {
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    $this->actingAs($tutor)->get('/admin/messages')->assertForbidden();
});

test('admin can see all threads and reply', function () {
    $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);

    $conversation = Conversation::forUser($guardian);
    $conversation->messages()->create([
        'sender_id' => $guardian->id,
        'sender_role' => User::ROLE_GUARDIAN,
        'body' => 'Question',
    ]);

    $this->actingAs($admin)->get('/admin/messages')->assertOk();

    // Opening the thread marks the admin side read.
    $this->actingAs($admin)->get("/admin/messages/{$conversation->id}")->assertOk();
    expect($conversation->fresh()->admin_unread_count)->toBe(0);

    // Replying creates an admin message and bumps the user unread counter.
    $this->actingAs($admin)->post("/admin/messages/{$conversation->id}", ['body' => 'Here to help'])->assertRedirect();
    expect($conversation->fresh()->user_unread_count)->toBe(1);
});

test('admin can start a new thread with a chosen user', function () {
    $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    $this->actingAs($admin)
        ->post('/admin/messages/start', ['user_id' => $tutor->id, 'body' => 'Welcome aboard'])
        ->assertRedirect();

    $conversation = Conversation::where('user_id', $tutor->id)->firstOrFail();
    expect($conversation->messages()->where('sender_role', User::ROLE_ADMIN)->count())->toBe(1);
    expect($conversation->user_unread_count)->toBe(1);
});

test('opening the thread marks the user side read', function () {
    $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    $conversation = Conversation::forUser($tutor);
    $conversation->messages()->create([
        'sender_id' => $admin->id,
        'sender_role' => User::ROLE_ADMIN,
        'body' => 'Hi there',
    ]);
    expect($conversation->fresh()->user_unread_count)->toBe(1);

    $this->actingAs($tutor)->get('/messages')->assertOk();

    expect($conversation->fresh()->user_unread_count)->toBe(0);
    expect(Message::where('conversation_id', $conversation->id)->whereNull('read_at')->count())->toBe(0);
});

test('unread-counts endpoint returns live badge counts as json', function () {
    $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
    $tutor = User::factory()->create(['role' => User::ROLE_TUTOR]);

    // Tutor with one unread admin message + one unread notification.
    $conversation = Conversation::forUser($tutor);
    $conversation->messages()->create([
        'sender_id' => $admin->id,
        'sender_role' => User::ROLE_ADMIN,
        'body' => 'Hello',
    ]);

    $this->actingAs($tutor)
        ->getJson('/unread-counts')
        ->assertOk()
        ->assertJson(['messages' => 1, 'notifications' => 1]);

    // Admin sees the tutor's message as unread on their side.
    $this->actingAs($admin)
        ->getJson('/unread-counts')
        ->assertOk()
        ->assertJson(['messages' => 0]);
});

test('user-facing thread never exposes the admin identity', function () {
    $admin = User::factory()->create(['role' => User::ROLE_ADMIN, 'name' => 'Secret Admin']);
    $guardian = User::factory()->create(['role' => User::ROLE_GUARDIAN]);

    $conversation = Conversation::forUser($guardian);
    $conversation->messages()->create([
        'sender_id' => $admin->id,
        'sender_role' => User::ROLE_ADMIN,
        'body' => 'Reply from support',
    ]);

    $this->actingAs($guardian)
        ->get('/messages')
        ->assertInertia(fn ($page) => $page
            ->where('messages.0.from_support', true)
            ->missing('messages.0.sender_id')
        )
        ->assertDontSee('Secret Admin');
});
