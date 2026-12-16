<?php

namespace App\Services\Ai;

use App\Models\TutorEmbedding;
use App\Models\User;
use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\LlmProvider;
use App\Support\Vector;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Log;

/**
 * Finds tutors in two stages.
 *
 * 1. Hard requirements (gender, subjects, area, class, group, medium) are
 *    plain SQL filters, so a tutor who does not meet them is never returned,
 *    whatever the model thinks.
 * 2. The remaining tutors are ranked by how close their profile is in
 *    meaning to the guardian's own words ("patient with weak students"),
 *    comparing stored embeddings with the query's embedding.
 *
 * Without a query, or when the model is unavailable, it falls back to
 * verified-first, most-experienced-first.
 */
class TutorSemanticSearch
{
    /** Most tutors compared by meaning per search; filters keep the real number far lower. */
    private const MAX_CANDIDATES = 3000;

    private const MAX_RESULTS = 10;

    public function __construct(private readonly LlmProvider $llm) {}

    /**
     * @param  array{query?: ?string, gender?: ?string, subject_ids?: list<int>, subdistrict_ids?: list<int>, district_ids?: list<int>, class_level?: ?string, academic_group?: ?string, medium?: ?string, limit?: int}  $criteria
     * @return array{ranked_by: 'meaning'|'experience', candidates: int, results: list<array<string, mixed>>}
     */
    public function search(array $criteria): array
    {
        $limit = max(1, min(self::MAX_RESULTS, (int) ($criteria['limit'] ?? 5)));
        $query = trim((string) ($criteria['query'] ?? ''));

        $candidates = $this->candidates($criteria)
            ->orderByDesc('tutor_profiles.is_verified')
            ->orderByDesc('tutor_profiles.experience_months')
            ->orderBy('users.id')
            ->limit(self::MAX_CANDIDATES)
            ->get(['users.id as user_id', 'tutor_profiles.id as profile_id']);

        $similarities = $query !== '' ? $this->similarities($query, $candidates->pluck('profile_id')->all()) : null;
        $rankedBy = $similarities !== null ? 'meaning' : 'experience';

        $order = $candidates->pluck('profile_id', 'user_id');

        if ($similarities !== null) {
            // Stable: equal scores keep the verified/experience order from SQL.
            $order = $order->sortByDesc(fn (int $profileId) => $similarities[$profileId] ?? -1.0);
        }

        $top = $order->take($limit);

        $tutors = User::query()
            ->whereIn('id', $top->keys())
            ->with(['tutorProfile.university:id,name', 'tutorProfile.subjects:id,name', 'tutorProfile.preferredLocations:id,name'])
            ->get(['id', 'name', 'gender'])
            ->keyBy('id');

        $results = $top->keys()
            ->map(fn (int $userId) => $this->present($tutors[$userId], $similarities[$top[$userId]] ?? null))
            ->values()
            ->all();

        return ['ranked_by' => $rankedBy, 'candidates' => $candidates->count(), 'results' => $results];
    }

    /**
     * One tutor's public profile with the full bio, or null if there is no such tutor.
     *
     * @return array<string, mixed>|null
     */
    public function profile(int $tutorId): ?array
    {
        $tutor = User::query()
            ->where('role', User::ROLE_TUTOR)
            ->whereHas('tutorProfile')
            ->with(['tutorProfile.university:id,name', 'tutorProfile.subjects:id,name', 'tutorProfile.preferredLocations:id,name'])
            ->find($tutorId, ['id', 'name', 'gender']);

        if ($tutor === null) {
            return null;
        }

        $profile = $tutor->tutorProfile;

        return [
            ...$this->present($tutor, null),
            'bio' => trim((string) $profile->bio),
            'areas' => $profile->preferredLocations->pluck('name')->values()->all(),
            'levels' => array_values((array) $profile->teachable_levels),
            'groups' => array_values((array) $profile->teachable_groups),
            'occupation' => trim(implode(' ', array_filter([$profile->occupation, $profile->job_title, $profile->job_organization ? "at {$profile->job_organization}" : null]))) ?: null,
        ];
    }

    /**
     * @param  array<string, mixed>  $criteria
     */
    private function candidates(array $criteria): Builder
    {
        $subjectIds = array_values(array_filter((array) ($criteria['subject_ids'] ?? []), 'is_int'));
        $subdistrictIds = array_values(array_filter((array) ($criteria['subdistrict_ids'] ?? []), 'is_int'));
        $districtIds = array_values(array_filter((array) ($criteria['district_ids'] ?? []), 'is_int'));
        $classLevel = $criteria['class_level'] ?? null;
        $group = $criteria['academic_group'] ?? null;

        return User::query()
            ->join('tutor_profiles', 'tutor_profiles.user_id', '=', 'users.id')
            ->where('users.role', User::ROLE_TUTOR)
            ->when(in_array($criteria['gender'] ?? null, ['male', 'female'], true), fn ($q) => $q->where('users.gender', $criteria['gender']))
            ->when($subjectIds, fn ($q) => $q->whereExists(fn ($sub) => $sub->selectRaw('1')
                ->from('tutor_subjects')
                ->whereColumn('tutor_subjects.tutor_profile_id', 'tutor_profiles.id')
                ->whereIn('tutor_subjects.subject_id', $subjectIds)))
            ->when($subdistrictIds || $districtIds, fn ($q) => $q->whereExists(fn ($sub) => $sub->selectRaw('1')
                ->from('tutor_preferred_locations')
                ->join('subdistricts', 'subdistricts.id', '=', 'tutor_preferred_locations.subdistrict_id')
                ->whereColumn('tutor_preferred_locations.tutor_profile_id', 'tutor_profiles.id')
                ->where(fn ($area) => $area
                    ->whereIn('subdistricts.id', $subdistrictIds ?: [0])
                    ->orWhereIn('subdistricts.district_id', $districtIds ?: [0]))))
            ->when(is_string($classLevel) && $classLevel !== '', fn ($q) => $q->where(fn ($classes) => $classes
                ->whereJsonContains('tutor_profiles.teachable_classes', $classLevel)
                // Profiles saved before classes existed only list levels (the same mapping as the backfill migration).
                ->orWhere(fn ($legacy) => $legacy
                    ->where(fn ($empty) => $empty->whereNull('tutor_profiles.teachable_classes')->orWhereJsonLength('tutor_profiles.teachable_classes', 0))
                    ->whereJsonContains('tutor_profiles.teachable_levels', self::legacyLevel($classLevel) ?? '-'))))
            ->when(in_array($group, ['science', 'commerce', 'arts'], true), fn ($q) => $q->where(fn ($groups) => $groups
                ->whereJsonContains('tutor_profiles.teachable_groups', $group)
                ->orWhereNull('tutor_profiles.teachable_groups')
                ->orWhereJsonLength('tutor_profiles.teachable_groups', 0)))
            ->when(in_array($criteria['medium'] ?? null, ['bangla', 'english', 'madrasha', 'other'], true), fn ($q) => $q->whereJsonContains('tutor_profiles.teachable_mediums', $criteria['medium']));
    }

    private static function legacyLevel(string $classLevel): ?string
    {
        return match (true) {
            in_array($classLevel, ['nursery', 'kg', '1', '2', '3', '4', '5'], true) => 'primary',
            in_array($classLevel, ['6', '7', '8', '9', '10'], true) => 'high_school',
            in_array($classLevel, ['11', '12'], true) => 'college',
            default => null,
        };
    }

    /**
     * Cosine similarity of each candidate's profile to the query, or null
     * when the query cannot be embedded (the search then still works, ranked
     * by experience instead).
     *
     * @param  list<int>  $profileIds
     * @return array<int, float>|null
     */
    private function similarities(string $query, array $profileIds): ?array
    {
        if ($profileIds === [] || ! $this->llm->isConfigured()) {
            return null;
        }

        try {
            $queryVector = $this->llm->embed([mb_substr($query, 0, 500)], LlmProvider::EMBED_QUERY)[0];
        } catch (LlmException $e) {
            Log::warning('ai.tutor_search.embed_failed', ['message' => $e->getMessage()]);

            return null;
        }

        $similarities = [];

        foreach (array_chunk($profileIds, 500) as $chunk) {
            TutorEmbedding::query()
                ->whereIn('tutor_profile_id', $chunk)
                ->where('model', $this->llm->embeddingModel())
                ->toBase()
                ->get(['tutor_profile_id', 'vector'])
                ->each(function ($row) use (&$similarities, $queryVector): void {
                    $similarities[(int) $row->tutor_profile_id] = Vector::dot($queryVector, Vector::unpack($row->vector));
                });
        }

        return $similarities;
    }

    /**
     * Public profile fields only: never phone numbers or email addresses.
     *
     * @return array<string, mixed>
     */
    private function present(User $tutor, ?float $similarity): array
    {
        $profile = $tutor->tutorProfile;
        $months = (int) $profile?->experience_months;

        return [
            'tutor_id' => $tutor->id,
            'name' => $tutor->name,
            'gender' => $tutor->gender,
            'verified' => (bool) $profile?->is_verified,
            'university' => $profile?->university?->name,
            'department' => $profile?->department,
            'subjects' => $profile?->subjects->pluck('name')->values()->all() ?? [],
            'classes' => array_values((array) $profile?->teachable_classes),
            'mediums' => array_values((array) $profile?->teachable_mediums),
            'experience' => $months > 0 ? intdiv($months, 12).'y '.($months % 12).'m' : null,
            'areas' => $profile?->preferredLocations->pluck('name')->take(5)->values()->all() ?? [],
            'bio' => mb_strimwidth(trim((string) $profile?->bio), 0, 280, '…'),
            'match' => $similarity !== null ? round(max(0.0, $similarity), 3) : null,
            'profile_url' => route('tutors.show', $tutor->id, false),
        ];
    }
}
