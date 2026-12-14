/**
 * Overview map + list of roads administered by or passing through a jurisdiction.
 * Powered by the central SpatialMapEngine with full multi-engine basemap support.
 */
import * as React from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ChevronRight, Loader2, Route } from "lucide-react";
import { SpatialMapEngine, type SpatialMapEngineMarker } from "@/components/gis";
import { useJurisdictionRoads } from "../../../../hooks/useJurisdictions";
import { useJurisdictionBoundary } from "@/hooks/useJurisdictionBoundary";
import type { JurisdictionRoadSummary } from "../../../../api/jurisdictions";
import { buildRoadPathFromRecord, roadHasMapGeometry } from "@/lib/roadGeometry";

interface Props {
  jurisdictionId: number;
  jurisdictionName: string;
}

function RoadListSection({
  title,
  roads,
  emptyHint,
  selectedId,
  onSelect,
}: {
  title: string;
  roads: JurisdictionRoadSummary[];
  emptyHint: string;
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
        {title} ({roads.length})
      </p>
      {roads.length === 0 ? (
        <p className="text-[11px] text-slate-400 italic py-2">{emptyHint}</p>
      ) : (
        <ul className="space-y-1">
          {roads.map((road) => {
            const hasGeom = roadHasMapGeometry(road);
            return (
              <li key={road.id}>
                <button
                  type="button"
                  onClick={() => onSelect(road.id)}
                  className={`w-full text-left px-3 py-2 border transition-colors flex items-center gap-2 cursor-pointer ${
                    selectedId === road.id
                      ? "border-app-accent bg-red-50/80"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white shadow-xs"
                    style={{ background: road.type_color ?? "#64748b" }}
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[12px] font-bold text-app-dark truncate">{road.name}</span>
                    <span className="block text-[10px] text-slate-500 font-semibold truncate">
                      {road.code ? <span className="font-mono mr-1.5">{road.code}</span> : null}
                      {road.type_label}
                      {!hasGeom && <span className="ml-1.5 text-amber-600">· no path</span>}
                      {road.primary_jurisdiction && (
                        <span className="ml-1.5">· via {road.primary_jurisdiction.name}</span>
                      )}
                    </span>
                  </span>
                  <Link
                    to={`/la/dashboard/roads/${road.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 text-slate-400 hover:text-app-accent shrink-0"
                    title="Open road detail"
                  >
                    <ChevronRight size={14} />
                  </Link>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function JurisdictionRoadsOverviewPanel({ jurisdictionId, jurisdictionName }: Props) {
  const [selectedId, setSelectedId] = React.useState<number | null>(null);

  const { data, isLoading } = useJurisdictionRoads(jurisdictionId);
  const { boundary } = useJurisdictionBoundary(jurisdictionId);

  const administered = data?.administered ?? [];
  const passingThrough = data?.passing_through ?? [];
  const uniqueRoads = React.useMemo(() => {
    const byId = new Map<number, JurisdictionRoadSummary>();
    for (const road of administered) byId.set(road.id, road);
    for (const road of passingThrough) {
      if (!byId.has(road.id)) byId.set(road.id, road);
    }
    return [...byId.values()];
  }, [administered, passingThrough]);
  const total = data?.total ?? uniqueRoads.length;
  const roadsWithGeometry = React.useMemo(
    () => uniqueRoads.filter(roadHasMapGeometry),
    [uniqueRoads]
  );
  const withGeometry = roadsWithGeometry.length;

  const selectedRoad = React.useMemo(
    () => (selectedId != null ? uniqueRoads.find((road) => road.id === selectedId) : undefined),
    [uniqueRoads, selectedId]
  );

  const selectedPath = React.useMemo(
    () => (selectedRoad ? buildRoadPathFromRecord(selectedRoad) : []),
    [selectedRoad]
  );

  const mapCenter: [number, number] = boundary.point
    ? [boundary.point.lng, boundary.point.lat]
    : roadsWithGeometry[0]
      ? buildRoadPathFromRecord(roadsWithGeometry[0])[0]
      : [38.7578, 8.9806];

  const mapMarkers = React.useMemo((): SpatialMapEngineMarker[] => {
    if (selectedPath.length < 2) return [];
    return [
      {
        id: "start-point",
        position: selectedPath[0],
        label: `${selectedRoad?.name || "Road"} (Start)`,
        color: "#16a34a",
        size: 22,
      },
      {
        id: "end-point",
        position: selectedPath[selectedPath.length - 1],
        label: `${selectedRoad?.name || "Road"} (End)`,
        color: "#C1121F",
        size: 22,
      },
    ];
  }, [selectedPath, selectedRoad?.name]);

  return (
    <div className="bg-white shadow-xs rounded-none overflow-hidden border border-app-muted/20 font-sans">
      <div className="px-6 py-4 border-b border-[#edf2f4] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-[3.5px] h-4 bg-app-dark" />
          <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
            Roads in {jurisdictionName}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-bold text-slate-500">
          <span>{total} road{total !== 1 ? "s" : ""}</span>
          <span className="text-slate-300">|</span>
          <span>{withGeometry} with map path</span>
          <span className="inline-flex items-center gap-1">
            <span className="w-4 h-0.5 bg-slate-700 inline-block" />
            Administered
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-4 h-0 border-t-2 border-dashed border-slate-500 inline-block" />
            Passing through
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-[12px] font-semibold">Loading roads…</span>
        </div>
      ) : total === 0 ? (
        <div className="px-6 py-10 flex flex-col items-center text-center gap-3 bg-slate-50">
          <AlertCircle size={22} className="text-slate-400" />
          <p className="text-[12px] font-bold text-app-dark">No roads linked to this jurisdiction</p>
          <p className="text-[11px] text-slate-500 max-w-md leading-relaxed">
            Roads appear here when they are administered by this jurisdiction or assigned as served
            jurisdictions on a road record.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-[#edf2f4]">
          <div className="xl:col-span-7 relative bg-slate-100 border-t xl:border-t-0 border-[#edf2f4]">
            <SpatialMapEngine
              context="jurisdiction-detail"
              initialCenter={mapCenter}
              initialZoom={13}
              mode="view"
              valueGeoJson={boundary.geojson}
              canonicalRoads={roadsWithGeometry}
              routePoints={selectedPath}
              routeColor="#f59e0b"
              routeWidth={6}
              markers={mapMarkers}
              onSelectFeature={(feat) => setSelectedId(feat.id)}
              height="h-[420px]"
            />
          </div>

          <div className="xl:col-span-5 p-4 space-y-4 max-h-[420px] xl:max-h-[420px] overflow-y-auto border-t xl:border-t-0 border-[#edf2f4]">
            <RoadListSection
              title="Administered"
              roads={administered}
              emptyHint="No roads owned by this jurisdiction."
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <RoadListSection
              title="Passing through"
              roads={passingThrough}
              emptyHint="No external roads serve this jurisdiction via the road network."
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <Link
              to={`/la/dashboard/roads?jurisdiction_id=${jurisdictionId}`}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-app-accent hover:underline pt-1"
            >
              <Route size={12} />
              Open full roads list
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
