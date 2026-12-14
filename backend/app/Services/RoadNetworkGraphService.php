<?php

namespace App\Services;

use App\Models\Road;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Builds the expanded road graph (list + linked parents + child branches)
 * for the network map in a single backend round-trip.
 */
class RoadNetworkGraphService
{
    public const MAX_SEED = 100;

    public const MAX_GRAPH = 500;

    public function buildGraph(Builder $filteredQuery): Collection
    {
        $seed = (clone $filteredQuery)
            ->orderByDesc('created_at')
            ->limit(self::MAX_SEED)
            ->get();

        $byId = $seed->keyBy('id');

        $this->attachMissingParents($byId);
        $this->attachChildBranches($byId);

        $graph = $byId->values()->take(self::MAX_GRAPH);
        self::attachBatchGeometryWkt($graph);

        return $graph;
    }

    private function attachMissingParents(Collection $byId): void
    {
        while (true) {
            $missing = $byId->pluck('parent_road_id')
                ->filter()
                ->unique()
                ->reject(fn ($id) => $byId->has($id))
                ->values();

            if ($missing->isEmpty()) {
                break;
            }

            Road::query()
                ->whereIn('id', $missing->all())
                ->get()
                ->each(fn (Road $road) => $byId->put($road->id, $road));

            if ($byId->count() >= self::MAX_GRAPH) {
                break;
            }
        }
    }

    private function attachChildBranches(Collection $byId): void
    {
        $parentIds = $byId->flatMap(function (Road $road) {
            return $road->parent_road_id ? [$road->parent_road_id] : [$road->id];
        })->unique()->values();

        if ($parentIds->isEmpty()) {
            return;
        }

        Road::query()
            ->whereIn('parent_road_id', $parentIds->all())
            ->orderBy('id')
            ->limit(max(0, self::MAX_GRAPH - $byId->count()))
            ->get()
            ->each(fn (Road $road) => $byId->put($road->id, $road));
    }

    /** Batch-load spatial WKT for many roads (one query instead of N ST_AsText calls). */
    public static function attachBatchGeometryWkt(iterable $roads): void
    {
        $collection = $roads instanceof Collection ? $roads : collect($roads);
        $ids = $collection->pluck('id')->filter()->unique()->values();

        if ($ids->isEmpty()) {
            return;
        }

        try {
            $placeholders = implode(',', array_fill(0, $ids->count(), '?'));
            $rows = DB::select(
                "SELECT id, ST_AsText(road_geometry) AS wkt FROM roads WHERE id IN ({$placeholders})",
                $ids->all()
            );

            $wktById = collect($rows)->keyBy('id');

            foreach ($collection as $road) {
                $wkt = $wktById->get($road->id)?->wkt;
                if ($wkt) {
                    $road->setAttribute('geometry_wkt', $wkt);
                }
            }
        } catch (\Throwable) {
            // Spatial column unavailable — keep text geometry_wkt from the row.
        }
    }
}
