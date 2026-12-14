import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  RefreshCcw,
  Route,
  X,
  Trash2,
  CheckCircle2,
  MapPin,
  Check,
  RotateCcw,
  MousePointer2,
  Waypoints,
  ArrowLeftRight,
  FileCode,
  Upload,
  Compass,
} from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import maplibregl from "maplibre-gl";
import { Map, MapMarker, MapRoute, useMap } from "@/components/ui/map";
import { MapFullscreenButton, MapFullscreenFrame, useMapFullscreen } from "@/components/ui/MapFullscreenButton";
import {
  BASEMAP_PROVIDERS,
  type BasemapProviderId,
} from "@/lib/mapProviders";
import {
  useRoad,
  useCreateRoad,
  useUpdateRoad,
  useParentRoadCandidates,
  usePreviewRoadJurisdictions,
} from "../../../../hooks/useRoads";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";
import { useJurisdictions } from "../../../../hooks/useJurisdictions";
import JurisdictionBoundaryOverlays from "./JurisdictionBoundaryOverlays";
import type { Road, RoadType, IntersectingJurisdictionPreview } from "../../../../api/roads";
import type { Jurisdiction } from "../../../../api/jurisdictions";
import { resolveJurisdictionBoundary, wktToFeatureGeoJson } from "@/lib/jurisdictionBoundary";
import JurisdictionSearchSelect from "@/components/common/JurisdictionSearchSelect";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/common/forms";
import { useRoadTypes, useRoadTypeConfig } from "../../../../hooks/useRoadTypes";

// ── Form Values ───────────────────────────────────────────────────────────────
interface FormValues {
  name: string;
  code: string;
  road_type: RoadType | "";
  jurisdiction_id?: string;
  jurisdiction_public_id?: string;
  parent_road_id: string;
  description: string;
  is_active: boolean;
  start_latitude?: number | null;
  start_longitude?: number | null;
  end_latitude?: number | null;
  end_longitude?: number | null;
  distance_meters?: number | null;
  direction?: string | null;
  geometry_wkt?: string | null;
}

// ── Geography Utilities ───────────────────────────────────────────────────────
async function calculateOSRMNearest(lat: number, lng: number) {
  const url = `https://router.project-osrm.org/nearest/v1/driving/${lng},${lat}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === "Ok" && data.waypoints?.length > 0) {
      return data.waypoints[0].location as [number, number]; // [lng, lat]
    }
  } catch (e) {
    console.error("OSRM Nearest failed", e);
  }
  return null;
}

async function calculateOSRMRoute(sLat: number, sLng: number, eLat: number, eLng: number) {
  const url = `https://router.project-osrm.org/route/v1/driving/${sLng},${sLat};${eLng},${eLat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.code !== "Ok") throw new Error("OSRM routing failed");
  
  const route = data.routes[0];
  return {
    distance: route.distance, // meters
    geometry: route.geometry.coordinates as [number, number][], // [[lng, lat], ...]
  };
}

function calculateCardinalDirection(lat1: number, lng1: number, lat2: number, lng2: number): string {
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const y = Math.sin(dLng) * Math.cos(lat2 * (Math.PI / 180));
  const x = Math.cos(lat1 * (Math.PI / 180)) * Math.sin(lat2 * (Math.PI / 180)) -
            Math.sin(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.cos(dLng);
  let brng = Math.atan2(y, x) * (180 / Math.PI);
  brng = (brng + 360) % 360;

  const directions = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  return directions[Math.round(brng / 45) % 8];
}

function buildRoadPathFromRecord(road: Pick<Road, "geometry_wkt" | "start_latitude" | "start_longitude" | "end_latitude" | "end_longitude">): [number, number][] {
  const fromWkt = parseWKTLineString(road.geometry_wkt);
  if (fromWkt.length >= 2) return fromWkt;

  const { start_latitude, start_longitude, end_latitude, end_longitude } = road;
  if (
    start_latitude != null && start_longitude != null &&
    end_latitude != null && end_longitude != null
  ) {
    return [
      [start_longitude, start_latitude],
      [end_longitude, end_latitude],
    ];
  }

  return [];
}

function parseWktCoordPairs(coordsStr: string): [number, number][] {
  try {
    return coordsStr
      .split(",")
      .map((pair) => {
        const parts = pair.trim().split(/\s+/).map(Number);
        return [parts[0], parts[1]] as [number, number];
      })
      .filter(([lng, lat]) => !Number.isNaN(lng) && !Number.isNaN(lat));
  } catch {
    return [];
  }
}

function parseWKTLineString(wkt: string | null | undefined): [number, number][] {
  if (!wkt) return [];
  const normalized = wkt.trim().replace(/\s+/g, " ");

  const lineMatch = normalized.match(/^LINESTRING\s*(?:Z|M|ZM)?\s*\((.+)\)$/i);
  if (lineMatch) {
    return parseWktCoordPairs(lineMatch[1]);
  }

  const multiMatch = normalized.match(/^MULTILINESTRING\s*(?:Z|M|ZM)?\s*\((.+)\)$/i);
  if (multiMatch) {
    const segments = multiMatch[1]
      .split(/\)\s*,\s*\(/)
      .map((segment) => parseWktCoordPairs(segment.replace(/^\(|\)$/g, "")));
    return segments.reduce(
      (longest, segment) => (segment.length > longest.length ? segment : longest),
      [] as [number, number][]
    );
  }

  return [];
}

/** Universal parser for WKT, GeoJSON, or Raw Coordinate table/list */
function parseAnyRoadCoordinates(input: string): [number, number][] {
  const raw = input.trim();
  if (!raw) return [];

  // 1. Try WKT LineString / MultiLineString
  if (/^LINESTRING|^MULTILINESTRING/i.test(raw)) {
    const fromWkt = parseWKTLineString(raw);
    if (fromWkt.length >= 2) return fromWkt;
  }

  // 2. Try JSON / GeoJSON
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (parsed.length >= 2 && typeof parsed[0][0] === "number") {
          return parsed as [number, number][];
        }
      } else if (parsed.type === "Feature" && parsed.geometry) {
        if (parsed.geometry.type === "LineString" && Array.isArray(parsed.geometry.coordinates)) {
          return parsed.geometry.coordinates;
        }
      } else if (parsed.type === "LineString" && Array.isArray(parsed.coordinates)) {
        return parsed.coordinates;
      } else if (parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
        const line = parsed.features.find((f: any) => f.geometry?.type === "LineString");
        if (line && Array.isArray(line.geometry.coordinates)) {
          return line.geometry.coordinates;
        }
      }
    } catch {
      // Not JSON, continue to raw text parsing
    }
  }

  // 3. Try Line-by-line or Comma coordinate pairs (e.g. "38.75 8.98" or "8.98, 38.75")
  const lines = raw.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);
  const points: [number, number][] = [];

  for (const line of lines) {
    const parts = line.split(/[\s,]+/).map(Number).filter(n => !Number.isNaN(n));
    if (parts.length >= 2) {
      const p1 = parts[0];
      const p2 = parts[1];
      // Ethiopia / General heuristic: Lat is around 3 - 15, Lng is around 33 - 48
      if (p1 < 20 && p2 > 30) {
        points.push([p2, p1]);
      } else {
        points.push([p1, p2]);
      }
    }
  }

  return points.length >= 2 ? points : [];
}

function getClosestPointOnSegment(p: [number, number], a: [number, number], b: [number, number]): [number, number] {
  const atob = { x: b[0] - a[0], y: b[1] - a[1] };
  const atop = { x: p[0] - a[0], y: p[1] - a[1] };
  const len = atob.x * atob.x + atob.y * atob.y;
  if (len === 0) return a;
  const dot = atop.x * atob.x + atop.y * atob.y;
  const t = Math.min( 1, Math.max( 0, dot / len ) );
  return [a[0] + atob.x * t, a[1] + atob.y * t];
}

function getDistanceSquared(p1: [number, number], p2: [number, number]) {
  const dx = p1[0] - p2[0];
  const dy = p1[1] - p2[1];
  return dx * dx + dy * dy; 
}

function snapToPolyline(point: [number, number], polyline: [number, number][]): [number, number] {
  if (polyline.length === 0) return point;
  if (polyline.length === 1) return polyline[0];
  
  let minDistance = Infinity;
  let closestPoint = point;

  for (let i = 0; i < polyline.length - 1; i++) {
    const pt = getClosestPointOnSegment(point, polyline[i], polyline[i+1]);
    const dist = getDistanceSquared(point, pt);
    if (dist < minDistance) {
      minDistance = dist;
      closestPoint = pt;
    }
  }
  return closestPoint;
}

function buildLineStringWkt(path: [number, number][]): string | null {
  if (path.length < 2) return null;
  return `LINESTRING(${path.map((p) => `${p[0]} ${p[1]}`).join(", ")})`;
}

// ── Coordinate / WKT / GeoJSON Import Modal ───────────────────────────────────
function RoadCoordinateImportModal({
  open,
  onClose,
  onApplyCoordinates,
}: {
  open: boolean;
  onClose: () => void;
  onApplyCoordinates: (coords: [number, number][]) => void;
}) {
  const [textInput, setTextInput] = React.useState("");
  const [parsedPoints, setParsedPoints] = React.useState<[number, number][]>([]);

  React.useEffect(() => {
    if (textInput.trim()) {
      const pts = parseAnyRoadCoordinates(textInput);
      setParsedPoints(pts);
    } else {
      setParsedPoints([]);
    }
  }, [textInput]);

  const handleApply = () => {
    if (parsedPoints.length < 2) {
      toast.error("Please provide at least 2 valid coordinate points");
      return;
    }
    onApplyCoordinates(parsedPoints);
    toast.success(`Imported road path with ${parsedPoints.length} points`);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setTextInput(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="import-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.div
            key="import-modal"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="w-full max-w-2xl bg-white border border-slate-300 shadow-2xl pointer-events-auto flex flex-col max-h-[85vh] rounded-none overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 bg-app-dark text-white flex items-center justify-between border-b border-app-muted/30">
                <div className="flex items-center gap-2.5">
                  <FileCode size={18} className="text-app-accent" />
                  <div>
                    <h3 className="text-[14px] font-bold text-white uppercase tracking-wider">
                      Import Road Coordinates & Geometry
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Paste WKT, GeoJSON LineString, or Surveyor Coordinate Table
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white rounded-none cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 space-y-4 overflow-y-auto flex-1 bg-slate-50">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-bold text-app-dark uppercase tracking-wide">
                    Paste WKT / GeoJSON / GPS Points
                  </label>
                  <label className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-app-dark bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer rounded-none">
                    <Upload size={12} className="text-app-accent" /> Upload (.geojson / .txt / .kml)
                    <input type="file" accept=".geojson,.json,.txt,.csv,.kml" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>

                <textarea
                  rows={8}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={`Examples:\n1) LINESTRING(38.835 8.852, 38.841 8.859, 38.849 8.864)\n2) {"type": "LineString", "coordinates": [[38.835, 8.852], [38.841, 8.859]]}\n3) 38.835 8.852\n   38.841 8.859\n   38.849 8.864`}
                  className="w-full p-3 font-mono text-[12px] border border-slate-300 bg-white focus:outline-none focus:border-app-accent rounded-none resize-none leading-relaxed"
                />

                {/* Live Preview Stats */}
                <div className="p-3 bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5 font-bold text-app-dark">
                      <Route size={14} className="text-app-accent" />
                      Detected Points: <span className="font-mono text-app-accent">{parsedPoints.length}</span>
                    </span>
                    {parsedPoints.length >= 2 && (
                      <span className="text-slate-600">
                        Start: <strong className="font-mono">{parsedPoints[0][1].toFixed(5)}, {parsedPoints[0][0].toFixed(5)}</strong>
                      </span>
                    )}
                  </div>
                  {parsedPoints.length >= 2 && (
                    <span className="px-2 py-0.5 bg-app-success/10 text-app-success border border-app-success/30 font-bold uppercase text-[10.5px]">
                      ✓ Valid Road LineString
                    </span>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setTextInput("")}
                  className="px-3 py-1.5 text-[11.5px] font-bold text-slate-500 hover:text-app-dark cursor-pointer"
                >
                  Clear Input
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-1.5 border border-slate-300 text-[12px] font-semibold text-slate-600 hover:bg-slate-100 rounded-none cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={parsedPoints.length < 2}
                    className="flex items-center gap-1.5 px-5 py-1.5 bg-app-accent text-white font-bold text-[12px] hover:bg-app-accent-dark disabled:opacity-50 disabled:cursor-not-allowed rounded-none cursor-pointer uppercase tracking-wider"
                  >
                    <Check size={14} /> Apply to Road Map
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/**
 * MapJurisdictionFocus
 * Map child controller that smoothly flies / fits the map viewport
 * to the selected jurisdiction's authentic boundary or centroid.
 */
function MapJurisdictionFocus({
  jurisdiction,
  focusTrigger,
}: {
  jurisdiction?: Jurisdiction | null;
  focusTrigger?: number;
}) {
  const { map } = useMap();

  React.useEffect(() => {
    if (!map || !jurisdiction) return;

    const boundary = resolveJurisdictionBoundary(jurisdiction);

    // 1. If authentic boundary polygon/GeoJSON/WKT exists, fit bounds to that polygon
    if (boundary.geojson || boundary.wkt) {
      const geo = boundary.geojson || (boundary.wkt ? wktToFeatureGeoJson(boundary.wkt) : null);
      if (geo) {
        const bounds = new maplibregl.LngLatBounds();
        const walk = (c: unknown) => {
          if (!Array.isArray(c) || c.length === 0) return;
          if (typeof c[0] === "number" && typeof c[1] === "number") {
            bounds.extend(c as [number, number]);
          } else {
            c.forEach(walk);
          }
        };

        if ((geo as any).type === "FeatureCollection") {
          (((geo as any).features) ?? []).forEach((f: any) => walk(f.geometry?.coordinates));
        } else if ((geo as any).type === "Feature") {
          walk((geo as any).geometry?.coordinates);
        } else {
          walk((geo as any).coordinates);
        }

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 800 });
          return;
        }
      }
    }

    // 2. Centroid fallback with dynamic zoom based on administrative level
    const lat = Number(jurisdiction.latitude ?? jurisdiction.profile?.centroid_lat ?? boundary.point?.lat);
    const lng = Number(jurisdiction.longitude ?? jurisdiction.profile?.centroid_lng ?? boundary.point?.lng);

    if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0) {
      let zoom = 14;
      switch (jurisdiction.type) {
        case "country":
          zoom = 6;
          break;
        case "region":
          zoom = 9;
          break;
        case "chartered_city":
        case "city":
          zoom = 12;
          break;
        case "sub_city":
        case "zone":
          zoom = 13.5;
          break;
        case "woreda":
        case "sector_zone":
          zoom = 15;
          break;
        case "kebele":
        case "got":
        case "garee":
        case "blokii":
        case "block":
          zoom = 16.5;
          break;
        default:
          zoom = 14;
      }
      map.flyTo({ center: [lng, lat], zoom, duration: 800 });
    }
  }, [map, jurisdiction, focusTrigger]);

  return null;
}

export default function RoadFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const editId = id ? Number(id) : undefined;
  
  const { data: existingRoad, isLoading: isRoadLoading } = useRoad(editId);
  
  const createMut = useCreateRoad();
  const updateMut = useUpdateRoad();
  const isPending = createMut.isPending || updateMut.isPending;
  const { isFullscreen, toggleFullscreen } = useMapFullscreen();

  const { data: systemRoot } = useSystemRoot();
  const { data: jurisdictionsListRes } = useJurisdictions({ all: true, per_page: 1000 });
  const allJurisdictions = React.useMemo(() => jurisdictionsListRes?.data || [], [jurisdictionsListRes]);

  const { data: roadTypes = [] } = useRoadTypes();
  const { getConfig: getRoadTypeConfig } = useRoadTypeConfig(roadTypes);

  // Basemap switcher state (4 Map Switch: Satellite, Streets, OSM, Gebeta)
  const [activeBasemapId, setActiveBasemapId] = React.useState<BasemapProviderId>(() => {
    return (localStorage.getItem("preferred_gis_basemap") as BasemapProviderId) || "streets";
  });

  const previewJurisdictionsMut = usePreviewRoadJurisdictions();
  const [detectedJurisdictions, setDetectedJurisdictions] = React.useState<IntersectingJurisdictionPreview[]>([]);
  const [primaryJurisdictionPublicId, setPrimaryJurisdictionPublicId] = React.useState<string>("");
  const [selectedJurisdictionObj, setSelectedJurisdictionObj] = React.useState<Jurisdiction | null>(null);
  const [jurisdictionFocusTrigger, setJurisdictionFocusTrigger] = React.useState<number>(0);
  const [importModalOpen, setImportModalOpen] = React.useState(false);
  const [showManualOverride, setShowManualOverride] = React.useState(false);

  // Drawing Modes: "freehand" (Point-by-point vertex), "vector" (2-point straight), "snap" (OSRM Smart Snapping)
  const [drawingMode, setDrawingMode] = React.useState<"snap" | "freehand" | "vector">("freehand");
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [isCalculating, setIsCalculating] = React.useState(false);
  const [routePath, setRoutePath] = React.useState<[number, number][]>([]);
  const [previewEnd, setPreviewEnd] = React.useState<{lat: number, lng: number} | null>(null);
  const [geometryInitialized, setGeometryInitialized] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { is_active: true },
  });

  // Trigger spatial detection of traversed jurisdictions from WKT centerline
  const triggerJurisdictionDetection = React.useCallback((wkt: string) => {
    if (!wkt || wkt.length < 15) return;
    previewJurisdictionsMut.mutate(wkt, {
      onSuccess: (data: IntersectingJurisdictionPreview[]) => {
        setDetectedJurisdictions(data);
        if (data.length > 0) {
          const primary = data.find((d: IntersectingJurisdictionPreview) => d.is_primary) ?? data[0];
          setPrimaryJurisdictionPublicId(primary.public_id);
          setValue("jurisdiction_public_id", primary.public_id, { shouldValidate: true });
          toast.success(`Auto-resolved ${data.length} jurisdiction${data.length > 1 ? "s" : ""} from geometry`);
        } else {
          toast("No intersecting jurisdiction boundaries detected for this geometry", { icon: "ℹ️" });
        }
      },
      onError: () => {
        toast.error("Spatial jurisdiction resolution failed");
      },
    });
  }, [previewJurisdictionsMut, setValue]);

  // Load existing data when editing
  React.useEffect(() => {
    if (isEdit && existingRoad) {
      reset({
        name: existingRoad.name || "",
        code: existingRoad.code || "",
        road_type: existingRoad.road_type || "",
        jurisdiction_id: existingRoad.jurisdiction_id ? String(existingRoad.jurisdiction_id) : "",
        jurisdiction_public_id: existingRoad.jurisdiction_public_id || "",
        parent_road_id: existingRoad.parent_road_id ? String(existingRoad.parent_road_id) : "",
        description: existingRoad.description || "",
        is_active: existingRoad.is_active ?? true,
        start_latitude: existingRoad.start_latitude,
        start_longitude: existingRoad.start_longitude,
        end_latitude: existingRoad.end_latitude,
        end_longitude: existingRoad.end_longitude,
        distance_meters: existingRoad.distance_meters,
        direction: existingRoad.direction,
        geometry_wkt: existingRoad.geometry_wkt,
      });
      if (existingRoad.jurisdiction_public_id) {
        setPrimaryJurisdictionPublicId(existingRoad.jurisdiction_public_id);
      }
      if (existingRoad.geometry_wkt) {
        triggerJurisdictionDetection(existingRoad.geometry_wkt);
      }
    }
  }, [existingRoad, isEdit, reset, triggerJurisdictionDetection]);

  const editRoad = existingRoad;

  const onSubmit = async (values: FormValues) => {
    const primaryId = primaryJurisdictionPublicId || (detectedJurisdictions[0]?.public_id) || values.jurisdiction_public_id;
    if (!primaryId) {
      toast.error("Please draw the road centerline on the map to auto-resolve its administrative jurisdiction.");
      return;
    }
    const { jurisdiction_id, ...restValues } = values;
    const payload: import("../../../../api/roads").CreateRoadPayload = {
      ...restValues,
      jurisdiction_public_id: primaryId,
      intersecting_jurisdiction_public_ids: detectedJurisdictions.map(d => d.public_id),
      parent_road_id: values.parent_road_id ? Number(values.parent_road_id) : null,
    };
    try {
      if (isEdit && editId) {
        await updateMut.mutateAsync({ id: editId, payload });
        toast.success("Road updated successfully");
        navigate("/la/dashboard/roads");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Road created successfully");
        navigate("/la/dashboard/roads");
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to save road");
    }
  };

  const onClose = () => navigate("/la/dashboard/roads");

  // Set initial default jurisdiction if systemRoot is available
  React.useEffect(() => {
    if (systemRoot && !primaryJurisdictionPublicId && !isEdit) {
      if (systemRoot.public_id) {
        setValue("jurisdiction_public_id", systemRoot.public_id);
        setPrimaryJurisdictionPublicId(systemRoot.public_id);
      }
      if (systemRoot.id) {
        setValue("jurisdiction_id", String(systemRoot.id));
      }
    }
  }, [systemRoot, primaryJurisdictionPublicId, isEdit, setValue]);

  // Sync selectedJurisdictionObj when existing road or systemRoot loads
  React.useEffect(() => {
    const curJurId = watch("jurisdiction_id");
    const curPubId = primaryJurisdictionPublicId || watch("jurisdiction_public_id");

    if (allJurisdictions.length > 0) {
      if (curJurId) {
        const found = allJurisdictions.find((j) => String(j.id) === String(curJurId));
        if (found && found.id !== selectedJurisdictionObj?.id) {
          setSelectedJurisdictionObj(found);
        }
      } else if (curPubId) {
        const found = allJurisdictions.find((j) => j.public_id === curPubId);
        if (found && found.public_id !== selectedJurisdictionObj?.public_id) {
          setSelectedJurisdictionObj(found);
        }
      }
    }
  }, [allJurisdictions, watch("jurisdiction_id"), primaryJurisdictionPublicId, watch("jurisdiction_public_id"), selectedJurisdictionObj]);

  React.useEffect(() => {
    setGeometryInitialized(false);
    setRoutePath([]);
    setPreviewEnd(null);
    setIsDrawing(false);
  }, [editRoad?.id]);

  // Load saved path when editing an existing road
  React.useEffect(() => {
    if (!editRoad || geometryInitialized) return;

    const path = buildRoadPathFromRecord(editRoad);
    if (path.length >= 2) {
      setRoutePath(path);
      const wkt = buildLineStringWkt(path);
      if (wkt) setValue("geometry_wkt", wkt);
      setValue("start_latitude", path[0][1]);
      setValue("start_longitude", path[0][0]);
      setValue("end_latitude", path[path.length - 1][1]);
      setValue("end_longitude", path[path.length - 1][0]);
    }

    setGeometryInitialized(true);
  }, [editRoad, geometryInitialized, setValue]);

  // Helper to calculate distance between two points (Haversine)
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // meters
    const phi1 = lat1 * Math.PI/180;
    const phi2 = lat2 * Math.PI/180;
    const dphi = (lat2-lat1) * Math.PI/180;
    const dLambda = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(dphi/2) * Math.sin(dphi/2) +
              Math.cos(phi1) * Math.cos(phi2) *
              Math.sin(dLambda/2) * Math.sin(dLambda/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const selectedJurisdictionId = watch("jurisdiction_id");
  const selectedRoadType = watch("road_type");

  // Clear parent_road_id if selected type is top-level (no allowed parents)
  React.useEffect(() => {
    const def = roadTypes.find(t => t.code === selectedRoadType);
    if (selectedRoadType && def && (def.allowed_parent_codes ?? []).length === 0) {
      setValue("parent_road_id", "");
    }
  }, [selectedRoadType, roadTypes, setValue]);

  const editRoadId = editRoad?.id ?? undefined;
  const activeJurisdictionKey = primaryJurisdictionPublicId || (selectedJurisdictionId ? Number(selectedJurisdictionId) : null);
  const { data: parentRoadCandidates } = useParentRoadCandidates(
    activeJurisdictionKey,
    editRoadId,
    selectedRoadType || undefined
  );

  const selectedParentRoadId = watch("parent_road_id");

  const parentFromCandidates = React.useMemo(
    () => parentRoadCandidates?.find((r) => r.id === Number(selectedParentRoadId)),
    [parentRoadCandidates, selectedParentRoadId]
  );

  const parentInlinePath = React.useMemo(
    () => (parentFromCandidates ? buildRoadPathFromRecord(parentFromCandidates) : []),
    [parentFromCandidates]
  );

  const needsParentDetail = !!(selectedParentRoadId && parentInlinePath.length < 2);
  const { data: parentRoadDetail } = useRoad(
    needsParentDetail ? Number(selectedParentRoadId) : undefined
  );

  const parentRoadGeometry = React.useMemo((): [number, number][] => {
    if (parentInlinePath.length >= 2) return parentInlinePath;
    if (parentRoadDetail) {
      const fromDetail = buildRoadPathFromRecord(parentRoadDetail);
      if (fromDetail.length >= 2) return fromDetail;
    }
    return [];
  }, [parentInlinePath, parentRoadDetail]);

  const parentFitFeature = React.useMemo((): GeoJSON.Feature | null => {
    if (parentRoadGeometry.length < 2) return null;
    return {
      type: "Feature",
      properties: { role: "parent-road" },
      geometry: { type: "LineString", coordinates: parentRoadGeometry },
    };
  }, [parentRoadGeometry]);

  const finishDrawingWithPath = React.useCallback((path: [number, number][]) => {
    if (path.length < 2) {
      setIsDrawing(false);
      return;
    }
    
    const lastPoint = path[path.length - 1];
    const firstPoint = path[0];
    
    setValue("start_latitude", firstPoint[1]);
    setValue("start_longitude", firstPoint[0]);
    setValue("end_latitude", lastPoint[1]);
    setValue("end_longitude", lastPoint[0]);
    
    let totalDist = 0;
    for (let i = 0; i < path.length - 1; i++) {
      totalDist += getDistance(path[i][1], path[i][0], path[i+1][1], path[i+1][0]);
    }
    setValue("distance_meters", Math.round(totalDist));
    setValue("direction", calculateCardinalDirection(firstPoint[1], firstPoint[0], lastPoint[1], lastPoint[0]));
    
    const wkt = buildLineStringWkt(path);
    if (wkt) {
      setValue("geometry_wkt", wkt);
      triggerJurisdictionDetection(wkt);
    }
    
    setPreviewEnd(null);
    setIsDrawing(false);
  }, [setValue, triggerJurisdictionDetection]);

  const handleMapClick = async (latLng: { lat: number; lng: number }) => {
    if (!isDrawing) {
      setIsCalculating(true);
      let startPoint: [number, number] = [latLng.lng, latLng.lat];
      
      if (drawingMode === "snap") {
        try {
          const snapped = await calculateOSRMNearest(latLng.lat, latLng.lng);
          if (snapped) {
            const dist = getDistance(latLng.lat, latLng.lng, snapped[1], snapped[0]);
            // Only snap if within 35 meters of an existing OSM road
            if (dist <= 35) {
              startPoint = snapped;
            }
          }
        } catch {
          // Keep exact clicked coordinate on network error
        }
      }

      if (parentRoadGeometry.length > 0) {
        const snappedParent = snapToPolyline(startPoint, parentRoadGeometry);
        const distToParent = getDistance(startPoint[1], startPoint[0], snappedParent[1], snappedParent[0]);
        // Only snap to parent polyline if within 35 meters
        if (distToParent <= 35) {
          startPoint = snappedParent;
        }
      }
      
      setValue("start_latitude", startPoint[1]);
      setValue("start_longitude", startPoint[0]);
      setRoutePath([startPoint]);
      setPreviewEnd({ lat: startPoint[1], lng: startPoint[0] });
      setIsDrawing(true);
      setIsCalculating(false);
    } else {
      if (drawingMode === "vector") {
        // Direct 2-point vector: 2nd click completes the road!
        const newPath: [number, number][] = [routePath[0], [latLng.lng, latLng.lat]];
        setRoutePath(newPath);
        finishDrawingWithPath(newPath);
      } else if (drawingMode === "snap") {
        const lastPoint = routePath[routePath.length - 1];
        setIsCalculating(true);
        try {
          const { geometry, distance } = await calculateOSRMRoute(lastPoint[1], lastPoint[0], latLng.lat, latLng.lng);
          const straightDist = getDistance(lastPoint[1], lastPoint[0], latLng.lat, latLng.lng);
          
          let newPath: [number, number][];
          if (distance > straightDist * 2.5 || distance > 2000) {
             newPath = [...routePath, [latLng.lng, latLng.lat]];
          } else {
             newPath = [...routePath, ...geometry.slice(1)];
          }
          setRoutePath(newPath);
          if (newPath.length >= 2) {
            const first = newPath[0];
            const last = newPath[newPath.length - 1];
            setValue("start_latitude", first[1]);
            setValue("start_longitude", first[0]);
            setValue("end_latitude", last[1]);
            setValue("end_longitude", last[0]);
            let totalDist = 0;
            for (let i = 0; i < newPath.length - 1; i++) {
              totalDist += getDistance(newPath[i][1], newPath[i][0], newPath[i + 1][1], newPath[i + 1][0]);
            }
            setValue("distance_meters", Math.round(totalDist));
            setValue("direction", calculateCardinalDirection(first[1], first[0], last[1], last[0]));
            const wkt = buildLineStringWkt(newPath);
            if (wkt) {
              setValue("geometry_wkt", wkt);
              triggerJurisdictionDetection(wkt);
            }
          }
        } catch (err) {
          const newPath: [number, number][] = [...routePath, [latLng.lng, latLng.lat]];
          setRoutePath(newPath);
          if (newPath.length >= 2) {
            const first = newPath[0];
            const last = newPath[newPath.length - 1];
            setValue("start_latitude", first[1]);
            setValue("start_longitude", first[0]);
            setValue("end_latitude", last[1]);
            setValue("end_longitude", last[0]);
            let totalDist = 0;
            for (let i = 0; i < newPath.length - 1; i++) {
              totalDist += getDistance(newPath[i][1], newPath[i][0], newPath[i + 1][1], newPath[i + 1][0]);
            }
            setValue("distance_meters", Math.round(totalDist));
            setValue("direction", calculateCardinalDirection(first[1], first[0], last[1], last[0]));
            const wkt = buildLineStringWkt(newPath);
            if (wkt) {
              setValue("geometry_wkt", wkt);
              triggerJurisdictionDetection(wkt);
            }
          }
        } finally {
          setIsCalculating(false);
        }
      } else {
        // Freehand point-by-point vertices
        const newPath: [number, number][] = [...routePath, [latLng.lng, latLng.lat]];
        setRoutePath(newPath);
        if (newPath.length >= 2) {
          const first = newPath[0];
          const last = newPath[newPath.length - 1];
          setValue("start_latitude", first[1]);
          setValue("start_longitude", first[0]);
          setValue("end_latitude", last[1]);
          setValue("end_longitude", last[0]);
          let totalDist = 0;
          for (let i = 0; i < newPath.length - 1; i++) {
            totalDist += getDistance(newPath[i][1], newPath[i][0], newPath[i + 1][1], newPath[i + 1][0]);
          }
          setValue("distance_meters", Math.round(totalDist));
          setValue("direction", calculateCardinalDirection(first[1], first[0], last[1], last[0]));
          const wkt = buildLineStringWkt(newPath);
          if (wkt) {
            setValue("geometry_wkt", wkt);
            triggerJurisdictionDetection(wkt);
          }
        }
      }
    }
  };

  const handleMouseMove = React.useCallback((latLng: { lat: number; lng: number }) => {
    if (isDrawing) {
      requestAnimationFrame(() => {
        setPreviewEnd(latLng);
      });
    }
  }, [isDrawing]);

  const finishDrawing = () => {
    finishDrawingWithPath(routePath);
  };

  const resetDrawing = () => {
    setRoutePath([]);
    setIsDrawing(false);
    setPreviewEnd(null);
    setValue("start_latitude", undefined as any);
    setValue("start_longitude", undefined as any);
    setValue("end_latitude", undefined as any);
    setValue("end_longitude", undefined as any);
    setValue("distance_meters", undefined as any);
    setValue("direction", undefined as any);
    setValue("geometry_wkt", undefined as any);
    setValue("jurisdiction_public_id", "");
    setDetectedJurisdictions([]);
    setPrimaryJurisdictionPublicId("");
  };

  const undoLastPoint = () => {
    if (routePath.length <= 1) {
      resetDrawing();
      return;
    }
    const newPath = routePath.slice(0, -1);
    setRoutePath(newPath);
    const lastPoint = newPath[newPath.length - 1];
    setValue("end_latitude", lastPoint[1]);
    setValue("end_longitude", lastPoint[0]);

    let totalDist = 0;
    for (let i = 0; i < newPath.length - 1; i++) {
      totalDist += getDistance(newPath[i][1], newPath[i][0], newPath[i+1][1], newPath[i+1][0]);
    }
    setValue("distance_meters", Math.round(totalDist));
    const wkt = buildLineStringWkt(newPath);
    if (wkt) {
      setValue("geometry_wkt", wkt);
      triggerJurisdictionDetection(wkt);
    }
  };

  // Reverse Road Direction (Flip Start <-> End)
  const flipRoadDirection = () => {
    if (routePath.length < 2) {
      toast.error("Road path must have at least 2 points to reverse direction");
      return;
    }
    const reversed = [...routePath].reverse();
    setRoutePath(reversed);
    finishDrawingWithPath(reversed);
    toast.success("Road direction flipped (Start ⇄ End)");
  };

  const roadName = watch("name");
  const [codeManuallyEdited, setCodeManuallyEdited] = React.useState(false);

  const generateCode = React.useCallback(() => {
    if (!selectedRoadType) return "";
    const def = roadTypes.find(t => t.code === selectedRoadType);
    const typePrefix = def?.code_prefix ?? selectedRoadType.toUpperCase().slice(0, 4);

    const nameSlug = roadName
      ? roadName
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
          .slice(0, 4)
      : "01";

    return `${typePrefix}-${nameSlug}`;
  }, [selectedRoadType, roadName, roadTypes]);

  React.useEffect(() => {
    if (!isEdit && !codeManuallyEdited && selectedRoadType) {
      const generated = generateCode();
      if (generated) {
        setValue("code", generated);
      }
    }
  }, [selectedRoadType, roadName, isEdit, codeManuallyEdited, generateCode, setValue]);

  const typeConfig = selectedRoadType
    ? getRoadTypeConfig(selectedRoadType)
    : null;

  /** Ensure drawn path is saved even if user skips "Finish Tracing". */
  const submitWithGeometry = React.useCallback(
    (values: FormValues) => {
      let finalValues = { ...values };
      if (routePath.length >= 2) {
        const wkt = buildLineStringWkt(routePath);
        const last = routePath[routePath.length - 1];
        const first = routePath[0];
        let totalDist = 0;
        for (let i = 0; i < routePath.length - 1; i++) {
          totalDist += getDistance(routePath[i][1], routePath[i][0], routePath[i + 1][1], routePath[i + 1][0]);
        }
        finalValues = {
          ...finalValues,
          geometry_wkt: wkt ?? finalValues.geometry_wkt ?? undefined,
          start_latitude: first[1],
          start_longitude: first[0],
          end_latitude: last[1],
          end_longitude: last[0],
          distance_meters: Math.round(totalDist),
          direction: calculateCardinalDirection(first[1], first[0], last[1], last[0]),
        };
      } else if (!finalValues.geometry_wkt && editRoad?.geometry_wkt) {
        finalValues = {
          ...finalValues,
          geometry_wkt: editRoad.geometry_wkt,
        };
      }
      onSubmit(finalValues);
    },
    [onSubmit, routePath, editRoad]
  );

  const breadcrumbs: BreadcrumbItem[] = React.useMemo(() => {
    const items: BreadcrumbItem[] = [
      { label: "Dashboard", code: "dash" },
      { label: "Roads", code: "roads", onClick: () => navigate("/la/dashboard/roads") },
    ];
    if (isEdit && existingRoad) {
      items.push({ label: existingRoad.name });
      items.push({ label: "Edit Road", isLast: true });
    } else {
      items.push({ label: "Add New Road", isLast: true });
    }
    return items;
  }, [isEdit, existingRoad, navigate]);

  // Current Basemap Style (memoized to avoid map reloads on state changes)
  const currentBasemapProvider = React.useMemo(
    () => BASEMAP_PROVIDERS.find(p => p.id === activeBasemapId) || BASEMAP_PROVIDERS[1],
    [activeBasemapId]
  );
  const currentMapStyle = React.useMemo(
    () => currentBasemapProvider.getStyle() as any,
    [currentBasemapProvider]
  );

  if (isEdit && isRoadLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
        <RefreshCcw size={24} className="animate-spin text-app-accent" />
        <p className="text-[11.5px] font-bold uppercase tracking-widest text-app-dark">Loading road data...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full space-y-6 pb-10">
      {/* ── Breadcrumb & Top Bar ── */}
      <div className="space-y-3 pb-2 border-b border-[#edf2f4]">
        <Breadcrumb
          items={breadcrumbs}
          onBack={() => navigate("/la/dashboard/roads")}
          canBack={true}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div>
            <h1 className="text-[20px] font-black text-app-dark uppercase tracking-tight">
              {isEdit ? `Edit Road: ${existingRoad?.name || ""}` : "Add New Road"}
            </h1>
            <p className="text-[12px] text-app-muted font-semibold">
              Master Cadastral Map road centerline digitizing, spatial JSRP detection, and branching hierarchy
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(submitWithGeometry)} className="space-y-8 max-w-full">
        {/* ── SECTION 1: ROAD IDENTITY ── */}
        <div className="space-y-4">
          <FormSection title="1. ROAD IDENTITY" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField label="Road Type" required error={errors.road_type?.message}>
              <FormSelect
                {...register("road_type", { required: "Road type is required" })}
                isError={!!errors.road_type}
                aria-label="Road type"
              >
                <option value="">Select type...</option>
                {roadTypes.map((t) => (
                  <option key={t.code} value={t.code} className="capitalize">
                    {t.label}
                  </option>
                ))}
              </FormSelect>
              {typeConfig && (
                <div
                  className="mt-1.5 px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 border rounded-none"
                  style={{
                    background: `${typeConfig.color}22`,
                    color: typeConfig.color,
                    borderColor: `${typeConfig.color}44`,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-none"
                    style={{ background: typeConfig.color }}
                  />
                  {typeConfig.label} road selected
                </div>
              )}
            </FormField>

            <FormField label="Road Name" required error={errors.name?.message}>
              <FormInput
                {...register("name", { required: "Name is required" })}
                placeholder="e.g. Gelan Express Corridor"
                isError={!!errors.name}
              />
            </FormField>

            <FormField label="Code" hint="Auto-generated from type & name (editable)">
              <div className="flex gap-1">
                <FormInput
                  {...register("code")}
                  onChange={(e) => {
                    setCodeManuallyEdited(true);
                    register("code").onChange(e);
                  }}
                  className="flex-1 font-mono uppercase"
                  placeholder="e.g. ART-GEC"
                />
                <button
                  type="button"
                  onClick={() => {
                    const gen = generateCode();
                    setValue("code", gen);
                    setCodeManuallyEdited(false);
                    toast.success("Code auto-generated");
                  }}
                  className="px-2.5 py-1.5 text-[10.5px] font-bold text-app-dark border border-slate-300 bg-slate-100 hover:bg-app-dark hover:text-white rounded-none shrink-0 transition-colors cursor-pointer"
                  title="Auto generate structured code"
                >
                  ↺ Auto
                </button>
              </div>
            </FormField>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-app-muted uppercase tracking-wider block">
                  Administrative Jurisdiction (Auto-Resolved)
                </label>
                {previewJurisdictionsMut.isPending && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-app-accent animate-pulse">
                    <RefreshCcw size={10} className="animate-spin" /> Resolving line...
                  </span>
                )}
              </div>

              {detectedJurisdictions.length > 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-app-dark flex items-center gap-1.5">
                      <Route size={13} className="text-app-accent" />
                      Auto-Resolved from Centerline Geometry ({detectedJurisdictions.length})
                    </span>
                    <span className="text-[10px] font-bold text-app-success uppercase tracking-wider font-mono">
                      Spatial Match
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {detectedJurisdictions.map((d, idx) => {
                      const isPrimary = (primaryJurisdictionPublicId === d.public_id) || (idx === 0 && !primaryJurisdictionPublicId);
                      return (
                        <div
                          key={d.public_id}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 text-[11.5px] border ${
                            isPrimary
                              ? "bg-white border-app-accent text-app-dark font-bold shadow-2xs"
                              : "bg-slate-100 border-slate-300 text-slate-700 font-medium"
                          }`}
                        >
                          <span className="font-mono text-[10px] text-slate-500 font-bold">#{d.sequence || idx + 1}</span>
                          <span>{d.name}</span>
                          {isPrimary && (
                            <span className="text-[9px] uppercase px-1.5 py-0.2 bg-app-accent text-white font-mono font-bold">
                              Primary
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-slate-500 uppercase">
                            ({d.type?.replace(/_/g, " ") || "Unit"})
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[10.5px] text-slate-500 font-sans">
                    ✓ Jurisdictions automatically resolved via spatial intersection of the road centerline with official registry boundaries.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 bg-slate-50 border border-dashed border-slate-300 text-[11.5px] text-slate-600 space-y-1">
                  <p className="font-bold text-app-dark flex items-center gap-1.5">
                    <MapPin size={12} className="text-app-muted" />
                    No jurisdiction resolved yet
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    Draw or trace the road centerline on the map below. Traversed administrative jurisdictions will be auto-resolved from the registry.
                  </p>
                </div>
              )}

              {/* Collapsible Manual Jump/Search Fallback */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowManualOverride((prev) => !prev)}
                  className="text-[10.5px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {showManualOverride ? "Hide manual map search" : "Jump map to specific jurisdiction (optional)"}
                </button>
                {showManualOverride && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <JurisdictionSearchSelect
                      value={selectedJurisdictionId || primaryJurisdictionPublicId}
                      onChange={(jur) => {
                        if (jur) {
                          setValue("jurisdiction_id", String(jur.id), { shouldValidate: true });
                          setValue("jurisdiction_public_id", jur.public_id || "", { shouldValidate: true });
                          setPrimaryJurisdictionPublicId(jur.public_id || "");
                          setSelectedJurisdictionObj(jur);
                          setJurisdictionFocusTrigger((prev) => prev + 1);
                          toast.success(`Centered map on ${jur.name}`);
                        } else {
                          setValue("jurisdiction_id", "");
                          setValue("jurisdiction_public_id", "");
                          setSelectedJurisdictionObj(null);
                        }
                      }}
                      onFocusOnMap={(jur) => {
                        setSelectedJurisdictionObj(jur);
                        setJurisdictionFocusTrigger((prev) => prev + 1);
                        toast.success(`Centered map on ${jur.name}`);
                      }}
                      label="Focus Map on Jurisdiction"
                      required={false}
                      placeholder="Search jurisdiction e.g. Addis Ababa, Bole..."
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 2: MASTER CADASTRE MAP & CENTERLINE DIGITIZING (MOVED TO TOP) ── */}
        <div className="space-y-4">
          <FormSection
            title="2. MASTER CADASTRE MAP & CENTERLINE DIGITIZING"
            badge={
              <div className="flex items-center gap-3">
                {isCalculating && (
                  <div className="flex items-center gap-1.5">
                    <RefreshCcw size={11} className="animate-spin text-app-accent" />
                    <span className="text-[10px] text-app-accent font-mono">Routing...</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-app-dark bg-white border border-app-muted/40 hover:bg-slate-100 transition-colors rounded-none cursor-pointer"
                >
                  <FileCode size={12} className="text-app-accent" /> Import WKT / GeoJSON
                </button>
              </div>
            }
          />

          <RoadCoordinateImportModal
            open={importModalOpen}
            onClose={() => setImportModalOpen(false)}
            onApplyCoordinates={(coords) => {
              setRoutePath(coords);
              finishDrawingWithPath(coords);
            }}
          />

          <div className="space-y-3">
            {/* Multi-Method Toolbar */}
            <div className="flex flex-wrap items-center justify-between p-2.5 bg-slate-100 border border-slate-300 text-[12px] gap-3">
              {/* Method Selector Tabs */}
              <div className="flex items-center gap-1 bg-white border border-slate-300 p-0.5 rounded-none">
                <button
                  type="button"
                  onClick={() => setDrawingMode("snap")}
                  className={`px-3 py-1 text-[11px] font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer rounded-none ${
                    drawingMode === "snap"
                      ? "bg-app-dark text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  title="Auto-curves along paved roads on the map"
                >
                  <Route size={12} />
                  <span>Smart Snapped (OSRM)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDrawingMode("freehand")}
                  className={`px-3 py-1 text-[11px] font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer rounded-none ${
                    drawingMode === "freehand"
                      ? "bg-app-dark text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  title="Point-by-point manual vertices for unmapped roads"
                >
                  <Waypoints size={12} />
                  <span>Freehand Polyline</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDrawingMode("vector")}
                  className={`px-3 py-1 text-[11px] font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer rounded-none ${
                    drawingMode === "vector"
                      ? "bg-app-dark text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  title="2-point quick straight road connection"
                >
                  <MousePointer2 size={12} />
                  <span>2-Point Straight</span>
                </button>
              </div>

              {/* Action Controls: Undo, Flip Direction, Reset, Finish */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={flipRoadDirection}
                  disabled={routePath.length < 2}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white text-app-dark border border-slate-300 hover:bg-slate-50 transition-colors text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer rounded-none shadow-2xs"
                  title="Reverse Start and End Points"
                >
                  <ArrowLeftRight size={12} className="text-app-accent" />
                  <span>Flip Direction</span>
                </button>

                <button
                  type="button"
                  onClick={undoLastPoint}
                  disabled={routePath.length === 0}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-app-dark border border-slate-300 hover:bg-slate-50 transition-colors text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer rounded-none shadow-2xs"
                >
                  <RotateCcw size={12} /> Undo
                </button>

                <button
                  type="button"
                  onClick={resetDrawing}
                  disabled={routePath.length === 0}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-app-accent-dark border border-slate-300 hover:bg-slate-50 transition-colors text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer rounded-none shadow-2xs"
                >
                  <Trash2 size={12} /> Clear
                </button>

                {isDrawing && (
                  <button
                    type="button"
                    onClick={finishDrawing}
                    disabled={routePath.length < 2}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-app-accent text-white hover:bg-app-accent-dark transition-colors text-[11px] font-black uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer rounded-none shadow-xs"
                  >
                    <CheckCircle2 size={13} /> Finish Tracing
                  </button>
                )}
              </div>
            </div>

            {/* Master Map Viewport with 4-Basemap Switcher Overlay */}
            <MapFullscreenFrame
              isFullscreen={isFullscreen}
              className="relative border-2 border-app-muted/30 bg-slate-100 overflow-hidden h-[500px]"
            >
              <div
                className={
                  isFullscreen
                    ? "relative flex-1 min-h-0 border-2 border-app-muted/30 bg-slate-100 overflow-hidden"
                    : "relative h-full overflow-hidden"
                }
              >
                <Map
                  className="absolute inset-0 h-full w-full"
                  style={currentMapStyle}
                  resizeKey={`${selectedJurisdictionId ?? "none"}-${isFullscreen}-${activeBasemapId}`}
                  onMapClick={handleMapClick}
                  onMouseMove={handleMouseMove}
                >
                  <JurisdictionBoundaryOverlays
                    jurisdictionId={selectedJurisdictionId ? Number(selectedJurisdictionId) : undefined}
                    fitEnabled={false}
                    additionalFitGeojsons={parentFitFeature ? [parentFitFeature] : []}
                  />

                  <MapJurisdictionFocus
                    jurisdiction={selectedJurisdictionObj}
                    focusTrigger={jurisdictionFocusTrigger}
                  />

                  {parentRoadGeometry.length > 1 && (
                    <MapRoute
                      points={parentRoadGeometry}
                      color="#fbbf24"
                      width={5}
                      highlight
                      casingColor="#78350f"
                      fit={false}
                    />
                  )}

                  {routePath.map((pt, idx) => (
                    <MapMarker
                      key={`wp-${idx}`}
                      position={pt}
                      icon={idx === 0 ? "start" : idx === routePath.length - 1 ? "end" : "pin"}
                      color={idx === 0 ? "#10b981" : idx === routePath.length - 1 ? "#C1121F" : "#64748b"}
                      size={idx === 0 || idx === routePath.length - 1 ? 11 : 7}
                    />
                  ))}

                  {previewEnd && (
                    <MapMarker position={[previewEnd.lng, previewEnd.lat]} icon="pin" color="#C1121F" size={11} />
                  )}

                  {routePath.length > 1 && (
                    <MapRoute
                      points={routePath}
                      color="#C1121F"
                      fit={false}
                      width={4.5}
                      fitMaxZoom={14}
                      fitPadding={100}
                    />
                  )}
                </Map>

                {/* 4-Basemap Provider Selector Overlay (Top-Right) */}
                <div className="absolute top-3 right-12 z-20 flex items-center bg-white/95 backdrop-blur-md border border-slate-300 shadow-md p-0.5 rounded-none">
                  {BASEMAP_PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setActiveBasemapId(p.id);
                        localStorage.setItem("preferred_gis_basemap", p.id);
                      }}
                      className={`px-2 py-1 text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer rounded-none ${
                        activeBasemapId === p.id
                          ? "bg-app-dark text-white shadow-xs"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                      title={p.description}
                    >
                      <span>{p.icon}</span>
                      <span className="hidden sm:inline">{p.name}</span>
                    </button>
                  ))}
                </div>

                {/* Drawing Instructions / Status (Top-Left) */}
                <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-2 pointer-events-none">
                  {isDrawing && (
                    <div className="bg-white/95 backdrop-blur-sm border border-slate-300 shadow-sm px-3 py-1.5 rounded-none text-[11px] font-bold flex items-center gap-2 text-app-dark">
                      {routePath.length === 0 ? (
                        <><MousePointer2 size={12} className="text-app-accent" /> Click map to place Start Point</>
                      ) : (
                        <><Waypoints size={12} className="text-app-accent" /> Click along road for waypoints ({routePath.length} points plotted)</>
                      )}
                    </div>
                  )}
                  {selectedParentRoadId && parentRoadGeometry.length > 1 && parentFromCandidates && (
                    <div className="bg-amber-500 text-white px-3 py-1.5 text-[11px] font-bold shadow-lg flex items-center gap-2 max-w-[280px] rounded-none">
                      <span
                        className="w-4 h-1.5 inline-block border border-white shrink-0"
                        style={{ background: "#fbbf24" }}
                      />
                      <span className="truncate">Parent: {parentFromCandidates.name}</span>
                    </div>
                  )}
                </div>

                {/* Fullscreen Button */}
                <div className="absolute top-3 right-3 z-10">
                  <MapFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
                </div>

                {/* Metrics HUD (Bottom-Left) */}
                <div className="absolute bottom-3 left-3 bg-white/95 border border-slate-300 px-3 py-1.5 text-[10px] font-bold shadow-md flex items-center gap-3 rounded-none">
                  <span className="text-slate-500 uppercase tracking-wider">Distance:</span>
                  <span className="font-mono text-[12px] font-black text-app-accent">
                    {watch("distance_meters")
                      ? `${watch("distance_meters")! >= 1000 ? (watch("distance_meters")! / 1000).toFixed(2) + " km" : Math.round(watch("distance_meters")!) + " m"}`
                      : "0 m"}
                  </span>
                  {watch("direction") && (
                    <span className="flex items-center gap-1 border-l border-slate-200 pl-2 text-slate-700">
                      <Compass size={11} className="text-app-accent" /> {watch("direction")}
                    </span>
                  )}
                  {routePath.length > 0 && (
                    <span className="border-l border-slate-200 pl-2 text-slate-500 font-mono">
                      {routePath.length} Vertices
                    </span>
                  )}
                </div>
              </div>
            </MapFullscreenFrame>

            {/* Manual Lat/Lng Fields Inspector */}
            <div className="p-3 bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
              <div>
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">Start Latitude</span>
                <span className="font-mono font-bold text-app-dark">
                  {watch("start_latitude") != null ? Number(watch("start_latitude")).toFixed(6) : "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">Start Longitude</span>
                <span className="font-mono font-bold text-app-dark">
                  {watch("start_longitude") != null ? Number(watch("start_longitude")).toFixed(6) : "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">End Latitude</span>
                <span className="font-mono font-bold text-app-dark">
                  {watch("end_latitude") != null ? Number(watch("end_latitude")).toFixed(6) : "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold uppercase text-[10px] block">End Longitude</span>
                <span className="font-mono font-bold text-app-dark">
                  {watch("end_longitude") != null ? Number(watch("end_longitude")).toFixed(6) : "—"}
                </span>
              </div>
            </div>

            <input type="hidden" {...register("jurisdiction_id")} />
            <input type="hidden" {...register("geometry_wkt")} />
            <input type="hidden" {...register("start_latitude")} />
            <input type="hidden" {...register("start_longitude")} />
            <input type="hidden" {...register("end_latitude")} />
            <input type="hidden" {...register("end_longitude")} />
          </div>
        </div>

        {/* ── SECTION 3: TRAVERSED JURISDICTIONS (JSRP AUTO-DETECTION) ── */}
        <div className="space-y-4">
          <FormSection
            title="3. TRAVERSED JURISDICTIONS (AUTO-DETECTED)"
            badge={
              previewJurisdictionsMut.isPending ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-app-accent bg-app-accent/10 border border-app-accent/30 rounded-none">
                  <RefreshCcw size={10} className="animate-spin" /> Detecting Boundaries…
                </span>
              ) : undefined
            }
          />

          <div className="space-y-3">
            {detectedJurisdictions.length > 0 ? (
              <div className="space-y-2">
                <div className="px-3.5 py-2 bg-slate-100 border border-slate-200 flex items-center justify-between text-[11px] font-bold text-app-dark">
                  <span className="flex items-center gap-2">
                    <Route size={13} className="text-app-accent" />
                    <span>Road Centerline Traverses {detectedJurisdictions.length} Administrative Unit(s) in Sequence:</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 font-normal">Geometry Source of Truth</span>
                </div>

                <div className="divide-y divide-slate-200 border border-app-muted/30 bg-white">
                  {detectedJurisdictions.map((jur, idx) => {
                    const isPrimary = primaryJurisdictionPublicId === jur.public_id || (idx === 0 && !primaryJurisdictionPublicId);
                    const totalM = watch("distance_meters") || 1;
                    const pct = jur.intersect_length_meters > 0 && totalM > 0
                      ? Math.min(100, Math.round((jur.intersect_length_meters / totalM) * 100))
                      : null;

                    return (
                      <div
                        key={jur.public_id}
                        className={`flex flex-wrap items-center justify-between p-3 gap-3 transition-colors ${
                          isPrimary ? "bg-slate-50 border-l-[3.5px] border-app-muted" : "hover:bg-slate-50/50"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-6 h-6 bg-app-dark text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0">
                            {jur.sequence || idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-[13px] font-bold text-app-dark truncate">{jur.name}</p>
                              {jur.code && (
                                <span className="font-mono text-[10.5px] font-bold text-app-accent px-1 border border-app-accent/30">
                                  {jur.code}
                                </span>
                              )}
                              <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.2 bg-slate-100 border border-slate-200 text-slate-600">
                                {jur.type?.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-slate-500 truncate font-mono mt-0.5">
                              {jur.full_path ? jur.full_path.split(" / ").join(" → ") : `Registry UUID: ${jur.public_id}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {jur.intersect_length_meters > 0 && (
                            <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2 py-1 border border-slate-200">
                              {Math.round(jur.intersect_length_meters)} m {pct !== null ? `(${pct}%)` : ''}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setPrimaryJurisdictionPublicId(jur.public_id);
                              setValue("jurisdiction_public_id", jur.public_id, { shouldValidate: true });
                              toast.success(`Primary administrative owner set to: ${jur.name}`);
                            }}
                            className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer rounded-none border ${
                              isPrimary
                                ? "bg-app-dark text-white border-app-dark"
                                : "bg-white text-slate-600 border-slate-300 hover:border-app-dark hover:text-app-dark"
                            }`}
                          >
                            {isPrimary ? "★ Primary Admin Owner" : "Set as Primary"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-5 bg-slate-50 border border-app-muted/30 space-y-2">
                <div className="flex items-center gap-2 text-app-dark font-bold text-[12.5px]">
                  <MapPin size={16} className="text-app-accent" />
                  <span>Geometry-Driven Spatial Detection</span>
                </div>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  Draw or import the road centerline on the <strong>Master Map</strong> above. The spatial engine automatically
                  detects which jurisdiction, woreda, and kebele boundaries the road crosses and computes the traversal sequence.
                </p>
                {systemRoot && (
                  <div className="pt-2 flex items-center gap-2 text-[11px] font-bold text-app-dark">
                    <CheckCircle2 size={13} className="text-app-success" />
                    <span>System Scope Node: {systemRoot.name} ({systemRoot.code})</span>
                  </div>
                )}
              </div>
            )}

            <input type="hidden" {...register("jurisdiction_public_id")} />
          </div>
        </div>

        {/* ── SECTION 4: HIERARCHY & PARENT ROAD BRANCHING ── */}
        <div className="space-y-4">
          <FormSection title="4. HIERARCHY & PARENT ROAD BRANCHING" />
          <div className="space-y-3">
            {(() => {
              const def = roadTypes.find(t => t.code === selectedRoadType);
              const isTopLevel = selectedRoadType && def && (def.allowed_parent_codes ?? []).length === 0;
              return isTopLevel ? (
                <div className="p-3 bg-slate-50 border border-slate-200 text-[11.5px] text-slate-600 rounded-none">
                  <span className="font-semibold text-app-dark">{def.label} (Root Level):</span> This road type is top-level and does not branch from a parent road.
                </div>
              ) : (
                <FormField
                  label="Parent Road (Branches From)"
                  hint={
                    !selectedRoadType
                      ? "Select a road type above first"
                      : (() => {
                          const parents = def?.allowed_parent_codes ?? [];
                          if (parents.length === 0) return "This is a top-level road type — no parent road required";
                          const labels = parents.map(c => roadTypes.find(t => t.code === c)?.label ?? c);
                          return `Must branch from: ${labels.join(' or ')}`;
                        })()
                  }
                >
                  <FormSelect
                    {...register("parent_road_id")}
                    aria-label="Parent road"
                    disabled={!selectedRoadType}
                  >
                    <option value="">None (Top-Level Road for this tier)</option>
                    {parentRoadCandidates && parentRoadCandidates.length > 0 ? (
                      parentRoadCandidates.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.road_type.toUpperCase()}) {r.code ? `[${r.code}]` : ''} {r.jurisdiction?.name ? `— ${r.jurisdiction.name}` : ''}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>No eligible parent roads found</option>
                    )}
                  </FormSelect>

                  {selectedRoadType && (() => {
                    const parents = def?.allowed_parent_codes ?? [];
                    const labels = parents.map(c => roadTypes.find(t => t.code === c)?.label ?? c);
                    return (
                      <div className="mt-1.5 p-2 bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                        <span>
                          Allowed Parents for <strong className="uppercase text-app-dark">{def?.label ?? selectedRoadType}</strong>:
                        </span>
                        <span className="font-semibold text-slate-700">
                          {labels.length > 0 ? labels.join(' or ') : 'Top-level — no parent'}
                        </span>
                      </div>
                    );
                  })()}
                </FormField>
              );
            })()}
          </div>
        </div>

        {/* ── SECTION 5: ADDITIONAL DETAILS & STATUS ── */}
        <div className="space-y-4">
          <FormSection title="5. ADDITIONAL DETAILS & STATUS" />
          <FormGrid cols={4}>
            <FormField label="Description" colSpan={3}>
              <FormTextarea
                {...register("description")}
                rows={3}
                placeholder="Optional description or notes about this road..."
              />
            </FormField>
            <FormField label="Active Status">
              <label className="flex items-center justify-between cursor-pointer h-[42px] px-3.5 border-[1.5px] border-app-muted bg-white rounded-none">
                <span className="text-[12px] font-bold text-app-dark">
                  {watch("is_active") ? "Active" : "Inactive"}
                </span>
                <div className="relative inline-block w-10 h-5">
                  <input type="checkbox" className="sr-only peer" {...register("is_active")} />
                  <div className="w-10 h-5 bg-app-muted/30 peer-focus:outline-none peer-checked:bg-app-accent rounded-none peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-none after:h-4 after:w-4 after:transition-all" />
                </div>
              </label>
            </FormField>
          </FormGrid>
        </div>

        {/* ── Form Actions ── */}
        <div className="pt-6 border-t border-[#edf2f4] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 text-[12px] font-black text-app-dark bg-slate-100 hover:bg-app-muted/20 transition-colors uppercase tracking-wider rounded-none cursor-pointer"
          >
            Discard Changes
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="flex items-center gap-2 px-8 py-2.5 text-[12px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors disabled:opacity-60 rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            {isPending ? <RefreshCcw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            {isEdit ? "Save Road Updates" : "Create Road"}
          </button>
        </div>
      </form>
    </div>
  );
}
