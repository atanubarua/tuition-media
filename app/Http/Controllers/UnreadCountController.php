<?php

namespace App\Http\Controllers;

use App\Support\UnreadCounts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Lightweight JSON endpoint the client polls for live badge counts. Deliberately
 * avoids the Inertia round-trip (shared props, translations, serialization) so it
 * stays cheap under frequent polling from many users.
 */
class UnreadCountController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'messages' => UnreadCounts::messagesFor($user),
            'notifications' => UnreadCounts::notificationsFor($user),
        ]);
    }
}
