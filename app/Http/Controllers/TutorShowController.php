<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TutorShowController extends Controller
{
    public function __invoke(User $tutor): Response
    {
        $tutor->load([
            'tutorProfile' => fn ($q) => $q->select([
                'id',
                'user_id',
                'teachable_classes',
                'teachable_groups',
                'teachable_mediums',
                'experience_months',
                'profile_photo',
                'bio',
                'is_verified',
                'university_id',
                'department',
                'occupation',
                'job_title',
                'job_organization',
                'academic_year',
                'intake_year',
            ]),
            'tutorProfile.university:id,name',
            'tutorProfile.subjects:id,name',
            'tutorProfile.preferredLocations:id,name,type',
        ]);

        abort_unless($tutor->tutorProfile !== null, 404);

        return Inertia::render('tutors/show', [
            'tutor' => [
                'id' => $tutor->id,
                'name' => $tutor->name,
                'gender' => $tutor->gender,
                'tutor_profile' => [
                    'id' => $tutor->tutorProfile->id,
                    'teachable_classes' => $tutor->tutorProfile->teachable_classes,
                    'teachable_groups' => $tutor->tutorProfile->teachable_groups,
                    'teachable_mediums' => $tutor->tutorProfile->teachable_mediums,
                    'experience_months' => $tutor->tutorProfile->experience_months,
                    'profile_photo' => $tutor->tutorProfile->profile_photo,
                    'bio' => $tutor->tutorProfile->bio,
                    'is_verified' => (bool) $tutor->tutorProfile->is_verified,
                    'university' => $tutor->tutorProfile->university ? [
                        'id' => $tutor->tutorProfile->university->id,
                        'name' => $tutor->tutorProfile->university->name,
                    ] : null,
                    'department' => $tutor->tutorProfile->department,
                    'occupation' => $tutor->tutorProfile->occupation,
                    'job_title' => $tutor->tutorProfile->job_title,
                    'job_organization' => $tutor->tutorProfile->job_organization,
                    'academic_year' => $tutor->tutorProfile->academic_year,
                    'intake_year' => $tutor->tutorProfile->intake_year,
                    'subjects' => $tutor->tutorProfile->subjects->map(fn ($subject) => [
                        'id' => $subject->id,
                        'name' => $subject->name,
                    ])->values(),
                    'preferred_locations' => $tutor->tutorProfile->preferredLocations->map(fn ($location) => [
                        'id' => $location->id,
                        'name' => $location->name,
                        'type' => $location->type,
                    ])->values(),
                ],
            ],
            'divisions' => DB::table('divisions')->select('id', 'name')->orderBy('name')->get(),
            'districts' => DB::table('districts')->select('id', 'division_id', 'name')->orderBy('name')->get(),
            'subdistricts' => DB::table('subdistricts')->select('id', 'district_id', 'name', 'type')->orderBy('name')->get(),
            'locale' => app()->getLocale(),
            'translations' => trans(app()->getLocale()),
        ]);
    }
}
