<?php

namespace App\Services\Ai;

use App\Models\TutorEmbedding;
use App\Models\TutorProfile;
use App\Services\Llm\Exceptions\LlmException;
use App\Services\Llm\LlmProvider;
use App\Support\Vector;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Keeps one embedding per tutor profile up to date.
 *
 * A profile is turned into a short text (what they teach, where, their
 * background and bio; never contact details), and only re-embedded when
 * that text or the embedding model changes.
 */
class TutorEmbedder
{
    public function __construct(private readonly LlmProvider $llm) {}

    public function isAvailable(): bool
    {
        return $this->llm->isConfigured();
    }

    /**
     * @param  iterable<int>  $profileIds
     * @return array{embedded: int, skipped: int}
     *
     * @throws LlmException
     */
    public function embed(iterable $profileIds): array
    {
        $profiles = TutorProfile::query()
            ->whereIn('id', collect($profileIds)->unique()->values())
            ->with(['user:id,gender', 'university:id,name', 'subjects:id,name', 'preferredLocations:id,name,district_id', 'embedding:id,tutor_profile_id,model,content_hash'])
            ->get();

        $districtNames = DB::table('districts')
            ->whereIn('id', $profiles->flatMap(fn (TutorProfile $p) => $p->preferredLocations->pluck('district_id'))->unique())
            ->pluck('name', 'id')
            ->all();

        $model = $this->llm->embeddingModel();
        $pending = $profiles
            ->map(fn (TutorProfile $profile) => ['profile' => $profile, 'text' => $text = self::document($profile, $districtNames), 'hash' => hash('sha256', $model."\n".$text)])
            ->reject(fn (array $item) => $item['profile']->embedding?->content_hash === $item['hash'])
            ->values();

        if ($pending->isEmpty()) {
            return ['embedded' => 0, 'skipped' => $profiles->count()];
        }

        $vectors = $this->llm->embed($pending->pluck('text')->all(), LlmProvider::EMBED_DOCUMENT);

        foreach ($pending as $index => $item) {
            TutorEmbedding::updateOrCreate(
                ['tutor_profile_id' => $item['profile']->id],
                ['model' => $model, 'content_hash' => $item['hash'], 'vector' => Vector::pack($vectors[$index])],
            );
        }

        return ['embedded' => $pending->count(), 'skipped' => $profiles->count() - $pending->count()];
    }

    /**
     * The text that represents a tutor in search. Contact details are deliberately left out.
     *
     * @param  array<int, string>  $districtNames  District id => name, for the preferred areas.
     */
    public static function document(TutorProfile $profile, array $districtNames = []): string
    {
        $join = fn (?array $values) => implode(', ', array_filter((array) $values));
        $months = (int) $profile->experience_months;

        $areas = $profile->preferredLocations
            ->map(fn ($area) => $area->name.(isset($districtNames[$area->district_id]) ? " ({$districtNames[$area->district_id]})" : ''))
            ->implode(', ');

        return collect([
            'Gender' => $profile->user?->gender,
            'Subjects' => $profile->subjects->pluck('name')->implode(', '),
            'Classes' => $join($profile->teachable_classes),
            'Levels' => $join($profile->teachable_levels),
            'Groups' => $join($profile->teachable_groups),
            'Mediums' => $join($profile->teachable_mediums),
            'Experience' => $months > 0 ? intdiv($months, 12).' years '.($months % 12).' months' : null,
            'University' => trim(($profile->university?->name ?? '').($profile->department ? ", {$profile->department}" : ''), ', '),
            'Occupation' => trim(implode(' ', array_filter([$profile->occupation, $profile->job_title, $profile->job_organization ? "at {$profile->job_organization}" : null]))),
            'Preferred areas' => $areas,
            'About' => trim((string) $profile->bio),
        ])
            ->filter(fn ($value) => filled($value))
            ->map(fn ($value, $label) => "{$label}: {$value}")
            ->implode("\n");
    }

    /**
     * Profiles that have no embedding yet, or one from another model.
     *
     * @return Collection<int, int>
     */
    public function staleProfileIds(?int $limit = null, ?int $districtId = null): Collection
    {
        return TutorProfile::query()
            ->leftJoin('tutor_embeddings', 'tutor_embeddings.tutor_profile_id', '=', 'tutor_profiles.id')
            ->where(fn ($q) => $q->whereNull('tutor_embeddings.id')->orWhere('tutor_embeddings.model', '!=', $this->llm->embeddingModel()))
            ->when($districtId, fn ($q, $districtId) => $q->whereExists(fn ($sub) => $sub->selectRaw('1')
                ->from('tutor_preferred_locations')
                ->join('subdistricts', 'subdistricts.id', '=', 'tutor_preferred_locations.subdistrict_id')
                ->whereColumn('tutor_preferred_locations.tutor_profile_id', 'tutor_profiles.id')
                ->where('subdistricts.district_id', $districtId)))
            ->orderBy('tutor_profiles.id')
            ->when($limit, fn ($q, $limit) => $q->limit($limit))
            ->pluck('tutor_profiles.id');
    }
}
