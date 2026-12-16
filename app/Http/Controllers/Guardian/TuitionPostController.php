<?php

namespace App\Http\Controllers\Guardian;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\Subject;
use App\Models\TuitionPost;
use App\Models\University;
use App\Models\User;
use App\Services\Ai\TuitionPostParser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TuitionPostController extends Controller
{
    public function index(Request $request): Response
    {
        $this->ensureGuardian($request);

        $filterStatuses = ['draft', 'published', 'shortlisted', 'assigned', 'completed', 'closed', 'cancelled'];

        $filters = $request->validate([
            'tuition_code' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'string', 'in:'.implode(',', $filterStatuses)],
        ]);

        $posts = TuitionPost::query()
            ->where('guardian_id', $request->user()->id)
            ->when($filters['tuition_code'] ?? null, function ($query, $tuitionCode): void {
                $query->where('tuition_code', 'like', '%'.trim($tuitionCode).'%');
            })
            ->when($filters['status'] ?? null, function ($query, $status): void {
                $query->where('status', $status);
            })
            ->withCount(['students', 'applications'])
            ->latest()
            ->get();

        return Inertia::render('guardian/tuition-posts/index', [
            'posts' => $posts,
            'filters' => [
                'tuition_code' => $filters['tuition_code'] ?? '',
                'status' => $filters['status'] ?? '',
            ],
            'statuses' => $filterStatuses,
        ]);
    }

    public function create(Request $request, TuitionPostParser $parser): Response
    {
        $this->ensureGuardian($request);

        return Inertia::render('guardian/tuition-posts/form', [
            ...$this->formProps(),
            'aiAssistantEnabled' => $parser->isAvailable(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->ensureGuardian($request);
        $validated = $this->validatePayload($request);

        $post = DB::transaction(function () use ($request, $validated): TuitionPost {
            $post = TuitionPost::create([
                'guardian_id' => $request->user()->id,
                ...$this->extractPostData($validated),
                'published_at' => $validated['status'] === 'published' ? now() : null,
            ]);

            $this->syncStudents($post, $validated['students']);
            $post->preferredUniversities()->sync($validated['preferred_university_ids'] ?? []);

            return $post;
        });

        // Notify admins of a newly published tuition post (emergency push event).
        if ($post->status === 'published') {
            $adminIds = User::query()->where('role', User::ROLE_ADMIN)->pluck('id');

            foreach ($adminIds as $adminId) {
                Notification::create([
                    'user_id' => $adminId,
                    'type' => 'new_tuition_post',
                    'title' => 'New tuition post published',
                    'message' => $request->user()->name.' posted "'.($post->title ?? $post->tuition_code).'".',
                    'link' => '/admin/tuition-posts',
                ]);
            }
        }

        return to_route('guardian.tuition-posts.index')->with('toast', [
            'type' => 'success',
            'message' => 'Tuition post created successfully.',
        ]);
    }

    public function show(Request $request, TuitionPost $tuitionPost): Response
    {
        $this->ensureOwner($request, $tuitionPost);

        $tuitionPost->load([
            'students.subjects:id,name',
            'preferredUniversities:id,name',
        ]);

        $applicationCounts = $tuitionPost->applications()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $location = collect([
            DB::table('subdistricts')->where('id', $tuitionPost->subdistrict_id)->value('name'),
            DB::table('districts')->where('id', $tuitionPost->district_id)->value('name'),
            DB::table('divisions')->where('id', $tuitionPost->division_id)->value('name'),
        ])->filter()->implode(', ');

        return Inertia::render('guardian/tuition-posts/show', [
            'post' => [
                'id' => $tuitionPost->id,
                'tuition_code' => $tuitionPost->tuition_code,
                'title' => $tuitionPost->title,
                'status' => $tuitionPost->status,
                'location' => $location ?: null,
                'address_line' => $tuitionPost->address_line,
                'salary_type' => $tuitionPost->salary_type,
                'salary_min' => $tuitionPost->salary_min,
                'salary_max' => $tuitionPost->salary_max,
                'days_per_week' => $tuitionPost->days_per_week,
                'preferred_time_slots' => $tuitionPost->preferred_time_slots ?? [],
                'duration_months' => $tuitionPost->duration_months,
                'tutor_gender_preference' => $tuitionPost->tutor_gender_preference,
                'required_experience_months' => $tuitionPost->required_experience_months,
                'special_requirements' => $tuitionPost->special_requirements,
                'published_at' => $tuitionPost->published_at?->toDateString(),
                'created_at' => $tuitionPost->created_at->toDateString(),
                'preferred_universities' => $tuitionPost->preferredUniversities->map(fn ($u) => $u->name)->values(),
                'application_counts' => $applicationCounts,
                'students' => $tuitionPost->students->map(fn ($s) => [
                    'id' => $s->id,
                    'student_name' => $s->student_name,
                    'academic_level' => $s->academic_level,
                    'class_level' => $s->class_level,
                    'academic_group' => $s->academic_group,
                    'honors_subject' => $s->honors_subject,
                    'medium' => $s->medium,
                    'subjects' => $s->subjects->pluck('name')->values(),
                ])->values(),
            ],
        ]);
    }

    public function edit(Request $request, TuitionPost $tuitionPost): Response
    {
        $this->ensureOwner($request, $tuitionPost);

        $tuitionPost->load(['students.subjects:id,name', 'preferredUniversities:id,name']);

        return Inertia::render('guardian/tuition-posts/form', [
            ...$this->formProps(),
            'post' => [
                ...$tuitionPost->toArray(),
                'preferred_university_ids' => $tuitionPost->preferredUniversities->pluck('id')->values(),
                'students' => $tuitionPost->students->map(fn ($student) => [
                    ...$student->toArray(),
                    'subject_ids' => $student->subjects->pluck('id')->values(),
                ]),
            ],
        ]);
    }

    public function update(Request $request, TuitionPost $tuitionPost): RedirectResponse
    {
        $this->ensureOwner($request, $tuitionPost);
        $validated = $this->validatePayload($request);

        DB::transaction(function () use ($tuitionPost, $validated): void {
            $tuitionPost->update([
                ...$this->extractPostData($validated),
                'published_at' => $validated['status'] === 'published'
                    ? ($tuitionPost->published_at ?? now())
                    : null,
            ]);

            $tuitionPost->students()->delete();
            $this->syncStudents($tuitionPost, $validated['students']);
            $tuitionPost->preferredUniversities()->sync($validated['preferred_university_ids'] ?? []);
        });

        return to_route('guardian.tuition-posts.index')->with('toast', [
            'type' => 'success',
            'message' => 'Tuition post updated successfully.',
        ]);
    }

    public function destroy(Request $request, TuitionPost $tuitionPost): RedirectResponse
    {
        $this->ensureOwner($request, $tuitionPost);
        $tuitionPost->delete();

        return to_route('guardian.tuition-posts.index')->with('toast', [
            'type' => 'success',
            'message' => 'Tuition post deleted successfully.',
        ]);
    }

    private function formProps(): array
    {
        $universities = University::query()
            ->select('id', 'name', 'type', 'is_active')
            ->orderBy('name')
            ->get();

        return [
            'divisions' => DB::table('divisions')->select('id', 'name')->orderBy('name')->get(),
            'districts' => DB::table('districts')->select('id', 'division_id', 'name')->orderBy('name')->get(),
            'subdistricts' => DB::table('subdistricts')->select('id', 'district_id', 'name', 'type')->orderBy('name')->get(),
            'universities' => ($universities->where('is_active', true)->isNotEmpty()
                ? $universities->where('is_active', true)
                : $universities)->values()->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'type' => $u->type,
                ]),
            'subjects' => Subject::query()->where('is_active', true)->select('id', 'name', 'group_name')->orderBy('name')->get(),
            'academicLevels' => ['primary', 'high_school', 'college', 'honors'],
            'mediums' => ['bangla', 'english', 'madrasha', 'other'],
            'statuses' => ['draft', 'published'],
        ];
    }

    private function validatePayload(Request $request): array
    {
        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:255'],
            'division_id' => ['required', 'exists:divisions,id'],
            'district_id' => ['required', 'exists:districts,id'],
            'subdistrict_id' => ['required', 'exists:subdistricts,id'],
            'address_line' => ['nullable', 'string', 'max:255'],
            'salary_type' => ['required', 'in:fixed,range,negotiable'],
            'salary_min' => ['nullable', 'integer', 'min:0'],
            'salary_max' => ['nullable', 'integer', 'min:0'],
            'days_per_week' => ['required', 'integer', 'between:1,7'],
            'preferred_time_slots' => ['nullable', 'array'],
            'preferred_time_slots.*' => ['string'],
            'duration_months' => ['nullable', 'integer', 'between:1,60'],
            'tutor_gender_preference' => ['required', 'in:male,female,any'],
            'required_experience_months' => ['nullable', 'integer', 'min:0', 'max:600'],
            'special_requirements' => ['nullable', 'string'],
            'status' => ['required', 'in:draft,published'],
            'preferred_university_ids' => ['array'],
            'preferred_university_ids.*' => ['integer', 'exists:universities,id'],
            'students' => ['required', 'array', 'min:1'],
            'students.*.student_name' => ['nullable', 'string', 'max:255'],
            'students.*.academic_level' => ['required', 'in:primary,high_school,college,honors'],
            'students.*.class_level' => ['nullable', 'string', 'max:20'],
            'students.*.academic_group' => ['nullable', 'in:science,commerce,arts'],
            'students.*.honors_subject' => ['nullable', 'string', 'max:255'],
            'students.*.medium' => ['required', 'in:bangla,english,madrasha,other'],
            'students.*.subject_ids' => ['required', 'array', 'min:1'],
            'students.*.subject_ids.*' => ['integer', 'exists:subjects,id'],
        ], [
            'division_id.required' => 'Please select a division.',
            'division_id.exists' => 'Please select a valid division.',
            'district_id.required' => 'Please select a district.',
            'district_id.exists' => 'Please select a valid district.',
            'subdistrict_id.required' => 'Please select an area (upazila/thana).',
            'subdistrict_id.exists' => 'Please select a valid area.',
            'salary_type.required' => 'Please select a salary type.',
            'salary_type.in' => 'Please select a valid salary type.',
            'days_per_week.required' => 'Please select how many days per week.',
            'days_per_week.between' => 'Days per week must be between 1 and 7.',
            'tutor_gender_preference.required' => 'Please select a tutor gender preference.',
            'tutor_gender_preference.in' => 'Please select a valid gender preference.',
            'status.required' => 'Please select a status.',
            'status.in' => 'Please select a valid status.',
            'students.required' => 'Please add at least one student.',
            'students.min' => 'Please add at least one student.',
            'students.*.student_name.max' => 'Student name must not exceed 255 characters.',
            'students.*.academic_level.required' => 'Please select an academic level for the student.',
            'students.*.academic_level.in' => 'Please select a valid academic level.',
            'students.*.medium.required' => 'Please select a medium for the student.',
            'students.*.medium.in' => 'Please select a valid medium.',
            'students.*.subject_ids.required' => 'Please select at least one subject for the student.',
            'students.*.subject_ids.min' => 'Please select at least one subject for the student.',
            'students.*.subject_ids.*.exists' => 'One or more selected subjects are invalid.',
            'preferred_university_ids.*.exists' => 'One or more selected universities are invalid.',
        ]);

        if ($validated['salary_type'] === 'fixed' && empty($validated['salary_min'])) {
            throw ValidationException::withMessages([
                'salary_min' => 'Salary amount is required.',
            ]);
        }

        if ($validated['salary_type'] === 'range') {
            if (empty($validated['salary_min']) && empty($validated['salary_max'])) {
                throw ValidationException::withMessages([
                    'salary_min' => 'Salary range requires both minimum and maximum.',
                    'salary_max' => 'Salary range requires both minimum and maximum.',
                ]);
            }

            if (empty($validated['salary_min'])) {
                throw ValidationException::withMessages([
                    'salary_min' => 'Salary range requires both minimum and maximum.',
                ]);
            }

            if (empty($validated['salary_max'])) {
                throw ValidationException::withMessages([
                    'salary_max' => 'Salary range requires both minimum and maximum.',
                ]);
            }

            if ($validated['salary_max'] < $validated['salary_min']) {
                throw ValidationException::withMessages([
                    'salary_max' => 'Maximum salary must be greater than or equal to minimum salary.',
                ]);
            }
        }

        foreach ($validated['students'] as $index => $student) {
            if ($student['academic_level'] === 'honors' && empty($student['honors_subject'])) {
                throw ValidationException::withMessages([
                    "students.{$index}.honors_subject" => 'Honors subject is required for honors level.',
                ]);
            }

            if (
                $student['academic_level'] !== 'honors'
                && blank($student['class_level'] ?? null)
            ) {
                throw ValidationException::withMessages([
                    "students.{$index}.class_level" => 'Class level is required for this academic level.',
                ]);
            }

            if (in_array($student['class_level'] ?? null, ['9', '10', '11', '12'], true) && blank($student['academic_group'] ?? null)) {
                throw ValidationException::withMessages([
                    "students.{$index}.academic_group" => 'Group is required for class 9 to 12.',
                ]);
            }
        }

        return $validated;
    }

    private function extractPostData(array $validated): array
    {
        return collect($validated)->only([
            'title',
            'division_id',
            'district_id',
            'subdistrict_id',
            'address_line',
            'salary_type',
            'salary_min',
            'salary_max',
            'days_per_week',
            'preferred_time_slots',
            'duration_months',
            'tutor_gender_preference',
            'required_experience_months',
            'special_requirements',
            'status',
        ])->all();
    }

    private function syncStudents(TuitionPost $post, array $students): void
    {
        foreach ($students as $studentData) {
            $student = $post->students()->create([
                'student_name' => $studentData['student_name'] ?? '',
                'academic_level' => $studentData['academic_level'],
                'class_level' => $studentData['class_level'] ?? null,
                'academic_group' => $studentData['academic_group'] ?? null,
                'honors_subject' => $studentData['honors_subject'] ?? null,
                'medium' => $studentData['medium'],
            ]);

            $student->subjects()->sync($studentData['subject_ids']);
        }
    }

    private function ensureGuardian(Request $request): void
    {
        abort_unless($request->user()?->role === 'guardian', 403);
    }

    private function ensureOwner(Request $request, TuitionPost $post): void
    {
        $this->ensureGuardian($request);
        abort_unless($post->guardian_id === $request->user()->id, 403);
    }
}
