<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Models\QrScan;
use App\Models\Road;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PropertyRegistryStatsController extends Controller
{
    use ApiResponse;

    public function __construct(
        protected JurisdictionRegistryClient $registryClient
    ) {}

    /**
     * GET /api/admin/property-registry/stats
     *
     * Returns all dashboard statistics in a single query-optimised call.
     * All counts use aggregate DB queries — no in-memory collection operations.
     */
    public function index(): JsonResponse
    {
        // ── Property counts by status ─────────────────────────────────────
        $propertyCounts = Property::query()
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $totalProperties        = array_sum($propertyCounts);
        $activeProperties       = $propertyCounts['active']             ?? 0;
        $pendingProperties      = $propertyCounts['pending']            ?? 0;
        $constructionProperties = $propertyCounts['under_construction'] ?? 0;
        $vacantProperties       = $propertyCounts['vacant']             ?? 0;
        $demolishedProperties   = $propertyCounts['demolished']         ?? 0;
        $disputedProperties     = $propertyCounts['disputed']           ?? 0;

        // ── Property counts by category ───────────────────────────────────
        $countsByCategory = Property::query()
            ->join('property_types', 'properties.property_type_id', '=', 'property_types.id')
            ->join('property_categories', 'property_types.property_category_id', '=', 'property_categories.id')
            ->select('property_categories.code', 'property_categories.name', DB::raw('count(*) as total'))
            ->groupBy('property_categories.id', 'property_categories.code', 'property_categories.name')
            ->get()
            ->map(fn ($row) => [
                'code'  => $row->code,
                'name'  => $row->name,
                'total' => (int) $row->total,
            ]);

        // ── Top 10 property types by count ────────────────────────────────
        $topTypes = Property::query()
            ->join('property_types', 'properties.property_type_id', '=', 'property_types.id')
            ->select('property_types.code', 'property_types.name', DB::raw('count(*) as total'))
            ->groupBy('property_types.id', 'property_types.code', 'property_types.name')
            ->orderByDesc('total')
            ->limit(10)
            ->get()
            ->map(fn ($row) => [
                'code'  => $row->code,
                'name'  => $row->name,
                'total' => (int) $row->total,
            ]);

        // ── Properties registered in last 30 days ─────────────────────────
        $recentRegistrations = Property::where('created_at', '>=', now()->subDays(30))->count();

        // ── 7-Day Real Intake Timeline ────────────────────────────────────
        $intakeTimeline = [];
        for ($i = 6; $i >= 0; $i--) {
            $dayDate = now()->subDays($i)->format('Y-m-d');
            $dayLabel = now()->subDays($i)->format('M d');
            $dailyCount = Property::whereDate('created_at', $dayDate)->count();
            $cumulativeCount = Property::whereDate('created_at', '<=', $dayDate)->count();
            $intakeTimeline[] = [
                'date'       => $dayDate,
                'label'      => $dayLabel,
                'count'      => (int) $dailyCount,
                'cumulative' => (int) $cumulativeCount,
            ];
        }

        // ── Property counts grouped by jurisdiction_public_id (internal to Property domain) ──
        $propertyTerminalStats = Property::query()
            ->select(
                'jurisdiction_public_id',
                DB::raw('count(*) as total'),
                DB::raw("sum(case when status = 'active' then 1 else 0 end) as active"),
                DB::raw("sum(case when status = 'pending' then 1 else 0 end) as pending")
            )
            ->whereNotNull('jurisdiction_public_id')
            ->groupBy('jurisdiction_public_id')
            ->get()
            ->keyBy('jurisdiction_public_id');

        // ── Terminal Jurisdiction stats via Registry Client (published DTOs) ──
        $terminalSummary = $this->registryClient->getTerminalSummary();
        $totalTerminals = $terminalSummary['total'];
        $terminalsWithProps = count(array_filter(
            $terminalSummary['terminals'],
            fn ($t) => isset($propertyTerminalStats[$t['public_id']])
        ));
        $emptyTerminals = max(0, $totalTerminals - $terminalsWithProps);

        // ── Road stats ────────────────────────────────────────────────────
        $totalRoads  = Road::count();
        $roadsByType = Road::query()
            ->select('road_type', DB::raw('count(*) as total'))
            ->groupBy('road_type')
            ->pluck('total', 'road_type')
            ->toArray();

        $roadsMatrix = Road::query()
            ->select('road_type', DB::raw('count(*) as total'))
            ->groupBy('road_type')
            ->get()
            ->map(fn ($r) => [
                'type'  => $r->road_type,
                'total' => (int) $r->total,
            ]);

        // ── Jurisdiction hierarchy stats via Registry Client ──────────────
        $hierarchyStats = $this->registryClient->getJurisdictionHierarchyStats();
        $totalJurisdictions  = $hierarchyStats['total'];
        $jurisdictionsByType = $hierarchyStats['by_type'];
        $rootJurisdictionId  = $hierarchyStats['root_id'];

        // Setup completeness
        $hasWoredas    = ($jurisdictionsByType['woreda'] ?? 0) > 0;
        $hasRoads      = $totalRoads > 0;
        $hasTerminals  = $totalTerminals > 0;
        $hasProperties = $totalProperties > 0;
        $setupComplete = $hasWoredas && $hasRoads && $hasProperties;

        // ── QR scan stats ─────────────────────────────────────────────────
        $totalScans      = QrScan::count();
        $scansLast30Days = QrScan::where('scanned_at', '>=', now()->subDays(30))->count();
        $scansToday      = QrScan::whereDate('scanned_at', today())->count();
        $scansThisWeek   = QrScan::where('scanned_at', '>=', now()->startOfWeek())->count();

        // ── User stats ────────────────────────────────────────────────────
        $totalUsers  = User::count();
        $activeUsers = User::where('is_active', true)->count();

        // ── Real 4-Period Trajectory (Genesis, 30d, 7d, Current) ───────────
        $growthTrajectory = [
            'titles' => [
                'genesis' => Property::where('created_at', '<=', now()->subDays(60))->count(),
                'month'   => Property::where('created_at', '<=', now()->subDays(30))->count(),
                'week'    => Property::where('created_at', '<=', now()->subDays(7))->count(),
                'current' => $totalProperties,
            ],
            'active' => [
                'genesis' => Property::where('status', 'active')->where('created_at', '<=', now()->subDays(60))->count(),
                'month'   => Property::where('status', 'active')->where('created_at', '<=', now()->subDays(30))->count(),
                'week'    => Property::where('status', 'active')->where('created_at', '<=', now()->subDays(7))->count(),
                'current' => $activeProperties,
            ],
            'scans' => [
                'genesis' => QrScan::where('scanned_at', '<=', now()->subDays(60))->count(),
                'month'   => QrScan::where('scanned_at', '<=', now()->subDays(30))->count(),
                'week'    => QrScan::where('scanned_at', '<=', now()->subDays(7))->count(),
                'current' => $totalScans,
            ],
        ];

        // ── Recent properties (last 8) ────────────────────────────────────
        $recentProperties = Property::with(['propertyType.category', 'registeredBy'])
            ->orderByDesc('created_at')
            ->limit(8)
            ->get()
            ->map(function ($p) {
                $statusVal = is_object($p->status) ? $p->status->value : (string) $p->status;
                $statusLbl = is_object($p->status) && method_exists($p->status, 'label')
                    ? $p->status->label()
                    : ucfirst($statusVal);

                $termName = $p->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null;

                return [
                    'id'              => $p->id,
                    'full_code'       => $p->full_code,
                    'property_number' => $p->formatted_property_number ?? str_pad((string) $p->property_number, 6, '0', STR_PAD_LEFT),
                    'property_type'   => $p->propertyType?->name,
                    'category'        => $p->propertyType?->category?->name,
                    'status'          => $statusVal,
                    'status_label'    => $statusLbl,
                    'terminal_name'   => $termName,
                    'block_name'      => $termName,
                    'registered_by'   => $p->registeredBy?->name,
                    'created_at'      => $p->created_at ? $p->created_at->toDateTimeString() : '',
                ];
            });

        // ── Pending properties (oldest first — needs attention) ───────────
        $pendingList = Property::with(['propertyType'])
            ->where('status', 'pending')
            ->orderBy('created_at')
            ->limit(5)
            ->get()
            ->map(function ($p) {
                $termName = $p->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null;
                return [
                    'id'            => $p->id,
                    'full_code'     => $p->full_code,
                    'property_type' => $p->propertyType?->name,
                    'terminal_name' => $termName,
                    'block_name'    => $termName,
                    'created_at'    => $p->created_at->toDateTimeString(),
                ];
            });

        // ── Terminal Jurisdiction coverage list with property counts (pure DTO aggregation) ─────
        $terminalCoverage = array_map(function ($j) use ($propertyTerminalStats) {
            $stats = $propertyTerminalStats->get($j['public_id']);
            return [
                'id'               => $j['id'],
                'name'             => $j['name'],
                'code'             => $j['code'],
                'full_path_code'   => $j['full_path_code'],
                'properties_count' => (int) ($stats?->total ?? 0),
                'active_count'     => (int) ($stats?->active ?? 0),
                'pending_count'    => (int) ($stats?->pending ?? 0),
                'jurisdiction'     => $j['parent_name'],
            ];
        }, $terminalSummary['terminals']);

        // ── Spatial Jurisdictions breakdown with live property counts ────
        $spatialJurisdictions = array_map(function ($j) use ($propertyTerminalStats) {
            $stats = $propertyTerminalStats->get($j['public_id']);
            return [
                'id'               => $j['id'],
                'name'             => $j['name'],
                'code'             => $j['code'],
                'type'             => $j['type'],
                'properties_count' => (int) ($stats?->total ?? 0),
            ];
        }, $hierarchyStats['spatial_list']);

        $terminalsPayload = [
            'total'           => $totalTerminals,
            'with_properties' => $terminalsWithProps,
            'empty'           => $emptyTerminals,
            'coverage_pct'    => $totalTerminals > 0
                ? round(($terminalsWithProps / $totalTerminals) * 100, 1)
                : 0,
        ];

        return $this->sendResponse([
            'properties' => [
                'total'              => $totalProperties,
                'active'             => $activeProperties,
                'pending'            => $pendingProperties,
                'under_construction' => $constructionProperties,
                'vacant'             => $vacantProperties,
                'demolished'         => $demolishedProperties,
                'disputed'           => $disputedProperties,
                'by_status'          => $propertyCounts,
                'by_category'        => $countsByCategory,
                'top_types'          => $topTypes,
                'registered_last_30_days' => $recentRegistrations,
                'intake_timeline'    => $intakeTimeline,
                'growth_trajectory'  => $growthTrajectory,
            ],
            'terminals'       => $terminalsPayload,
            'roads' => [
                'total'   => $totalRoads,
                'by_type' => $roadsByType,
                'matrix'  => $roadsMatrix,
            ],
            'jurisdictions' => [
                'total'            => $totalJurisdictions,
                'by_type'          => $jurisdictionsByType,
                'root_id'          => $rootJurisdictionId,
                'regions'          => $jurisdictionsByType['region']          ?? 0,
                'chartered_cities' => $jurisdictionsByType['chartered_city']  ?? 0,
                'zones'            => $jurisdictionsByType['zone']            ?? 0,
                'cities'           => $jurisdictionsByType['city']            ?? 0,
                'sub_cities'       => $jurisdictionsByType['sub_city']        ?? 0,
                'woredas'          => $jurisdictionsByType['woreda']          ?? 0,
                'kebeles'          => $jurisdictionsByType['kebele']          ?? 0,
                'spatial_list'     => $spatialJurisdictions,
            ],
            'setup' => [
                'complete'            => $setupComplete,
                'has_woredas'         => $hasWoredas,
                'has_roads'           => $hasRoads,
                'has_terminals'       => $hasTerminals,
                'has_properties'      => $hasProperties,
                'woreda_count'        => $jurisdictionsByType['woreda'] ?? 0,
                'road_count'          => $totalRoads,
                'terminal_count'      => $totalTerminals,
                'property_count'      => $totalProperties,
                'empty_terminals'     => $emptyTerminals,
                'disputed_properties' => $disputedProperties,
            ],
            'qr_scans' => [
                'total'          => $totalScans,
                'today'          => $scansToday,
                'this_week'      => $scansThisWeek,
                'last_30_days'   => $scansLast30Days,
            ],
            'users' => [
                'total'  => $totalUsers,
                'active' => $activeUsers,
            ],
            'recent_properties' => $recentProperties,
            'pending_list'      => $pendingList,
            'terminal_coverage' => $terminalCoverage,
            'block_coverage'    => $terminalCoverage,
        ], 'Property registry statistics retrieved successfully');
    }
}
