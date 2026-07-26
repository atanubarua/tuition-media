<?php

namespace App\Http\Controllers;

use App\Models\TuitionPost;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

class HomeController extends Controller
{
    public function __invoke(): Response
    {
        $posts = TuitionPost::query()
            ->whereIn('status', ['published', 'shortlisted'])
            ->with([
                'students.subjects:id,name',
                'guardian:id,name',
            ])
            ->join('districts', 'tuition_posts.district_id', '=', 'districts.id')
            ->join('subdistricts', 'tuition_posts.subdistrict_id', '=', 'subdistricts.id')
            ->select('tuition_posts.*', 'districts.name as district_name', 'subdistricts.name as subdistrict_name')
            ->latest('tuition_posts.published_at')
            ->limit(6)
            ->get();

        $stats = [
            'total_posts' => TuitionPost::whereIn('status', ['published', 'shortlisted'])->count(),
            'total_tutors' => DB::table('tutor_profiles')->count(),
            'total_hired' => DB::table('tuition_applications')->where('status', 'hired')->count(),
            'districts_covered' => DB::table('districts')->count(),
        ];

        return Inertia::render('welcome', [
            'canRegister' => Features::enabled(Features::registration()),
            'posts' => $posts,
            'stats' => $stats,
            'locale' => app()->getLocale(),
        ]);
    }
}
