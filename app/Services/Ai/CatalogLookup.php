<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\DB;

/**
 * Name-to-id lookups the model uses as tools, so it works with real areas
 * and subjects instead of inventing ids.
 */
class CatalogLookup
{
    /**
     * Areas (upazila/thana) and whole districts whose name contains the query.
     *
     * @return list<array{subdistrict_id: ?int, district_id: int, label: string}>
     */
    public function areas(string $query): array
    {
        $query = trim($query);

        if (mb_strlen($query) < 2) {
            return [];
        }

        $like = '%'.addcslashes($query, '%_\\').'%';

        $subdistricts = DB::table('subdistricts')
            ->join('districts', 'districts.id', '=', 'subdistricts.district_id')
            ->join('divisions', 'divisions.id', '=', 'districts.division_id')
            ->where('subdistricts.is_active', true)
            ->where(fn ($q) => $q->where('subdistricts.name', 'like', $like)->orWhere('districts.name', 'like', $like))
            ->orderByRaw('subdistricts.name like ? desc', [$like])
            ->limit(8)
            ->get(['subdistricts.id', 'subdistricts.name', 'subdistricts.type', 'districts.id as district_id', 'districts.name as district', 'divisions.name as division'])
            ->map(fn ($row) => [
                'subdistrict_id' => (int) $row->id,
                'district_id' => (int) $row->district_id,
                'label' => "{$row->name} ({$row->type}), {$row->district}, {$row->division}",
            ]);

        $districts = DB::table('districts')
            ->join('divisions', 'divisions.id', '=', 'districts.division_id')
            ->where('districts.name', 'like', $like)
            ->limit(3)
            ->get(['districts.id', 'districts.name', 'divisions.name as division'])
            ->map(fn ($row) => [
                'subdistrict_id' => null,
                'district_id' => (int) $row->id,
                'label' => "{$row->name} district, {$row->division} (whole district)",
            ]);

        return $subdistricts->concat($districts)->values()->all();
    }

    /**
     * @param  array<int, mixed>  $names
     * @return list<array{query: string, matches: list<array{id: int, name: string}>}>
     */
    public function subjects(array $names): array
    {
        return collect($names)
            ->filter(fn ($name) => is_string($name) && mb_strlen(trim($name)) >= 2)
            ->take(10)
            ->map(fn (string $name) => [
                'query' => $name,
                'matches' => DB::table('subjects')
                    ->where('is_active', true)
                    ->where('name', 'like', '%'.addcslashes(trim($name), '%_\\').'%')
                    ->limit(5)
                    ->get(['id', 'name'])
                    ->map(fn ($row) => ['id' => (int) $row->id, 'name' => $row->name])
                    ->all(),
            ])
            ->values()
            ->all();
    }
}
