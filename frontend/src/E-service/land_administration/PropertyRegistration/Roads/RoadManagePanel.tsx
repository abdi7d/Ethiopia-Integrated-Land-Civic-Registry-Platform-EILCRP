/**
 * RoadManagePanel
 * Place and manage traffic lights, street cameras, speed radars, lighting, and signage on a single road.
 * Powered by the central SpatialMapEngine with full basemap switching (Satellite, Streets, OSM, Gebeta).
 */
import * as React from "react";
import {
  TrafficCone,
  Camera,
  Radio,
  Sun,
  FileText,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { SpatialMapEngine, type SpatialMapEngineMarker } from "@/components/gis";
import { FormField, FormInput, FormSelect, FormTextarea } from "@/components/common/forms";
import {
  useRoadAssets,
  useCreateRoadAsset,
  useUpdateRoadAsset,
  useDeleteRoadAsset,
} from "../../../../hooks/useRoads";
import type { Road, RoadAsset, RoadAssetStatus, RoadAssetType } from "../../../../api/roads";
import { buildRoadPathFromRecord, snapPointToPolyline } from "@/lib/roadGeometry";

interface Props {
  road: Road;
}

type Kind = RoadAssetType;

const KIND_META: Record<Kind, { label: string; plural: string; color: string; verb: string; icon: React.ElementType }> = {
  traffic_light: { label: "Traffic Light", plural: "Traffic Lights", color: "#d97706", verb: "a traffic light", icon: TrafficCone },
  street_camera: { label: "Street Camera", plural: "Cameras & CCTV", color: "#0e7490", verb: "a camera", icon: Camera },
  speed_radar:   { label: "Speed Radar", plural: "Speed Radars", color: "#dc2626", verb: "a speed radar", icon: Radio },
  street_light:  { label: "Street Light", plural: "Street Lights", color: "#eab308", verb: "a street light", icon: Sun },
  signage_board: { label: "Signage Board", plural: "Signage Boards", color: "#2563eb", verb: "a signage board", icon: FileText },
};

const STATUS_OPTIONS: { value: RoadAssetStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "maintenance", label: "Maintenance" },
  { value: "offline", label: "Offline" },
];

const emptyForm = {
  name: "",
  code: "",
  status: "active" as RoadAssetStatus,
  notes: "",
};

export default function RoadManagePanel({ road }: Props) {
  const [kind, setKind] = React.useState<Kind>("traffic_light");
  const [placing, setPlacing] = React.useState(false);
  const [draftPoint, setDraftPoint] = React.useState<{ lat: number; lng: number } | null>(null);
  const [editing, setEditing] = React.useState<RoadAsset | null>(null);
  const [form, setForm] = React.useState(emptyForm);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const [confirmId, setConfirmId] = React.useState<number | null>(null);

  const { data: assets = [], isLoading } = useRoadAssets(road.id);
  const createMut = useCreateRoadAsset(road.id);
  const updateMut = useUpdateRoadAsset(road.id);
  const deleteMut = useDeleteRoadAsset(road.id);

  const path = React.useMemo(() => buildRoadPathFromRecord(road), [road]);
  const hasPath = path.length >= 2;
  const ofKind = assets.filter((a) => a.type === kind);
  const meta = KIND_META[kind] ?? KIND_META.traffic_light;
  const formOpen = placing || !!editing;
  const isPending = createMut.isPending || updateMut.isPending;

  const resetEditor = () => {
    setPlacing(false);
    setDraftPoint(null);
    setEditing(null);
    setForm(emptyForm);
  };

  const startPlace = () => {
    if (!hasPath) {
      toast.error("Draw this road path first (Edit Road), then place equipment on the line.");
      return;
    }
    setEditing(null);
    setForm(emptyForm);
    setDraftPoint(null);
    setPlacing(true);
    setSelectedId(null);
  };

  const startEdit = (asset: RoadAsset) => {
    setPlacing(false);
    setDraftPoint(null);
    setEditing(asset);
    setSelectedId(asset.id);
    setForm({
      name: asset.name,
      code: asset.code ?? "",
      status: asset.status,
      notes: asset.notes ?? "",
    });
  };

  const handleMapClick = (coords: { lat: number; lng: number }) => {
    if (!placing || !hasPath) return;
    const [lng, lat] = snapPointToPolyline([coords.lng, coords.lat], path);
    setDraftPoint({ lat, lng });
  };

  const handleMarkerDrag = (asset: RoadAsset, coords: { lat: number; lng: number }) => {
    if (!hasPath) return;
    const [lng, lat] = snapPointToPolyline([coords.lng, coords.lat], path);
    updateMut.mutate(
      { assetId: asset.id, payload: { latitude: lat, longitude: lng } },
      { onError: () => toast.error("Could not move equipment") }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Name is required.");
      return;
    }

    try {
      if (editing) {
        await updateMut.mutateAsync({
          assetId: editing.id,
          payload: {
            name: form.name.trim(),
            code: form.code.trim() || null,
            status: form.status,
            notes: form.notes.trim() || null,
          },
        });
        toast.success(`${meta.label} updated.`);
      } else {
        if (!draftPoint) {
          toast.error("Click the road on the map to place this equipment.");
          return;
        }
        await createMut.mutateAsync({
          type: kind,
          name: form.name.trim(),
          code: form.code.trim() || null,
          status: form.status,
          notes: form.notes.trim() || null,
          latitude: draftPoint.lat,
          longitude: draftPoint.lng,
        });
        toast.success(`${meta.label} added to this road.`);
      }
      resetEditor();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Could not save equipment";
      toast.error(msg);
    }
  };

  const handleDelete = async (asset: RoadAsset) => {
    try {
      await deleteMut.mutateAsync(asset.id);
      const m = KIND_META[asset.type] ?? KIND_META.traffic_light;
      toast.success(`${m.label} removed.`);
      if (editing?.id === asset.id) resetEditor();
      setConfirmId(null);
    } catch {
      toast.error("Could not delete equipment");
    }
  };

  const mapCenter: [number, number] = path[0] ?? [38.7578, 8.9806];

  // Map markers for assets & draft placement
  const mapMarkers = React.useMemo((): SpatialMapEngineMarker[] => {
    const list: SpatialMapEngineMarker[] = [];

    assets.forEach((asset) => {
      if (asset.latitude == null || asset.longitude == null) return;
      const isSelected = selectedId === asset.id || editing?.id === asset.id;
      const m = KIND_META[asset.type] ?? KIND_META.traffic_light;
      list.push({
        id: asset.id,
        position: [asset.longitude, asset.latitude],
        label: asset.name,
        color: isSelected ? "#C1121F" : m.color,
        size: isSelected ? 28 : 20,
        draggable: editing?.id === asset.id,
        onClick: () => startEdit(asset),
        onDragEnd: (coords) => handleMarkerDrag(asset, coords),
      });
    });

    if (draftPoint) {
      list.push({
        id: "draft-point",
        position: [draftPoint.lng, draftPoint.lat],
        label: `New ${meta.label}`,
        color: meta.color,
        size: 28,
      });
    }

    return list;
  }, [assets, draftPoint, editing?.id, meta.color, meta.label, selectedId]);

  return (
    <div className="space-y-4 font-sans rounded-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-none">
          {(["traffic_light", "street_camera", "speed_radar", "street_light", "signage_board"] as Kind[]).map((k) => {
            const cfg = KIND_META[k];
            const count = assets.filter((a) => a.type === k).length;
            const Icon = cfg.icon;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKind(k);
                  resetEditor();
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer rounded-none ${
                  kind === k
                    ? "bg-white text-app-dark shadow-xs border border-slate-200"
                    : "text-slate-500 hover:text-app-dark"
                }`}
              >
                <Icon size={12} style={{ color: kind === k ? cfg.color : undefined }} />
                {cfg.plural}
                <span className="font-mono text-[10px] text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={startPlace}
          disabled={!hasPath}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-50 cursor-pointer rounded-none"
        >
          <Plus size={12} /> Place {meta.label}
        </button>
      </div>

      {!hasPath && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-none">
          <AlertCircle size={13} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 leading-relaxed">
            This road has no saved path. Click <strong>Edit Road</strong>, draw the centerline on the Master Map, save, then
            place equipment on the line.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7">
          <SpatialMapEngine
            context="road-edit"
            initialCenter={mapCenter}
            initialZoom={hasPath ? 15 : 12}
            mode="view"
            routePoints={path}
            routeColor="#1e3a5f"
            routeWidth={5}
            markers={mapMarkers}
            onMapClick={placing ? handleMapClick : undefined}
            instruction={
              placing
                ? draftPoint
                  ? "Position set — fill the form to save"
                  : `Click along this road to place ${meta.verb}`
                : undefined
            }
            height="h-[440px]"
          />
        </div>

        <div className="xl:col-span-5 space-y-3">
          {formOpen && (
            <form
              onSubmit={handleSave}
              className="bg-white border border-app-muted/30 p-4 space-y-3 shadow-xs rounded-none"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-black uppercase tracking-wider text-app-dark">
                  {editing ? `Edit ${meta.label}` : `New ${meta.label}`}
                </p>
                <button type="button" onClick={resetEditor} className="text-slate-400 hover:text-app-dark cursor-pointer">
                  <X size={14} />
                </button>
              </div>
              {placing && !draftPoint && (
                <p className="text-[11px] text-amber-700 font-semibold">
                  Click the map along the road centerline — coordinates are recorded directly from the Master Map.
                </p>
              )}
              <FormField label="Name" required>
                <FormInput
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={
                    kind === "traffic_light" ? "e.g. Bole–Meskel junction" :
                    kind === "street_camera" ? "e.g. East pole PTZ camera" :
                    kind === "speed_radar"   ? "e.g. Speed enforcement radar 01" :
                    kind === "street_light"  ? "e.g. High-mast light pole #14" :
                    "e.g. Wayfinding signage board"
                  }
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Code">
                  <FormInput
                    value={form.code}
                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                    placeholder={
                      kind === "traffic_light" ? "TL-01" :
                      kind === "street_camera" ? "CAM-01" :
                      kind === "speed_radar"   ? "RDR-01" :
                      kind === "street_light"  ? "SL-01" :
                      "SGN-01"
                    }
                    className="font-mono"
                  />
                </FormField>
                <FormField label="Status">
                  <FormSelect
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as RoadAssetStatus }))}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </FormSelect>
                </FormField>
              </div>
              <FormField label="Notes">
                <FormTextarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  placeholder="Optional equipment specifications, manufacturer, or maintenance notes"
                />
              </FormField>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetEditor}
                  className="px-3 py-1.5 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer rounded-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || (placing && !draftPoint)}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-50 cursor-pointer rounded-none"
                >
                  {isPending ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                  {editing ? "Save Changes" : "Save Equipment"}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-app-muted/30 shadow-xs rounded-none">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <p className="text-[11px] font-black uppercase tracking-wider text-app-dark">
                {meta.plural} on this road
              </p>
              {isLoading && <Loader2 size={12} className="animate-spin text-slate-400" />}
            </div>
            {ofKind.length === 0 && !isLoading ? (
              <p className="px-4 py-6 text-[11.5px] text-slate-400 font-semibold italic">
                No {meta.plural.toLowerCase()} recorded on this road yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {ofKind.map((asset) => {
                  const selected = selectedId === asset.id || editing?.id === asset.id;
                  return (
                    <li
                      key={asset.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 ${
                        selected ? "bg-slate-50" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => startEdit(asset)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-[12.5px] font-bold text-app-dark truncate">{asset.name}</p>
                        <p className="text-[10.5px] text-slate-500 font-semibold mt-0.5">
                          {asset.code ? <span className="font-mono mr-2 text-app-accent">{asset.code}</span> : null}
                          <span className="capitalize">{asset.status}</span>
                          {asset.latitude == null && (
                            <span className="ml-2 text-amber-600">No map point</span>
                          )}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(asset)}
                          className="p-1.5 text-slate-400 hover:text-app-dark cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={12} />
                        </button>
                        {confirmId === asset.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(asset)}
                            disabled={deleteMut.isPending}
                            className="px-2 py-1 text-[10px] font-bold text-white bg-app-accent-dark hover:bg-red-700 cursor-pointer rounded-none"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(asset.id)}
                            className="p-1.5 text-slate-400 hover:text-app-accent cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
