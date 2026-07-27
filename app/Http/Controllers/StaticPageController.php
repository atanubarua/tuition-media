<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class StaticPageController extends Controller
{
    public function terms(): Response
    {
        return Inertia::render('static-page', ['slug' => 'terms']);
    }

    public function privacy(): Response
    {
        return Inertia::render('static-page', ['slug' => 'privacy']);
    }

    public function contact(): Response
    {
        return Inertia::render('static-page', [
            'slug' => 'contact',
            'contactEmail' => config('admin.email'),
            'contactPhone' => config('admin.phone'),
        ]);
    }
}
