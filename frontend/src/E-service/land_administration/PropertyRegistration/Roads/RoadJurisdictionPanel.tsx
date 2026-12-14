/**
 * RoadJurisdictionPanel
 * Manages the served jurisdictions and primary administrative owner for a Road.
 * Powered by spatial geometry auto-detection and JurisdictionRegistryClient.
 */
import * as React from "react";
import { Plus, Trash2, Star, Search, X, Network, AlertCircle, Loader2, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { roadApi } from "../../../../api/roads";
import { useJurisdictions } from "../../../../hooks/useJurisdictions";
import type { Road } from "../../../../api/roads";

interface ServedJurisdiction {
  id?: number;
  public_id?: string;
  name: string;
  type: string;
  full_path: string | null;
  code: string | null;
  sequence: number;
  is_primary: boolean;
}

interface Props {
  road: Road;
  onUpdated?: () => void;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function RoadJurisdictionPanel({ road, onUpdated }: Props) {
  const qc = useQueryClient();
  const [saving, setSaving] = React.useState(false);
  const [detecting, setDetecting] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [showAdd, setShowAdd] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);

  // ── Local state copy — fetched fresh from server ─────
  const [served, setServed] = React.useState<ServedJurisdiction[]>(
    road.served_jurisdictions ?? []
  );
  const [freshRoad, setFreshRoad] = React.useState<Road | null>(null);

  // Load fresh served_jurisdictions from /admin/roads/{id}
  const loadServed = React.useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await roadApi.getById(road.id);
      setFreshRoad(fresh);
      setServed(fresh.served_jurisdictions ?? []);
    } catch {
      // fallback to prop data on error
    } finally {
      setLoading(false);
    }
  }, [road.id]);

  React.useEffect(() => {
    loadServed();
  }, [loadServed]);

  // Available jurisdictions for the picker (excluding already-served)
  const { data: jData } = useJurisdictions(
    showAdd ? { search: debounced || undefined, per_page: 100 } : undefined
  );
  const servedIds = new Set(served.map(j => j.id).filter(Boolean));
  const available = (jData?.data ?? []).filter(j => !servedIds.has(j.id));

  const sync = async (items: ServedJurisdiction[], primaryKey: string | number) => {
    setSaving(true);
    try {
      const publicIds = items.map(j => j.public_id).filter(Boolean) as string[];
      const integerIds = items.map(j => j.id).filter(Boolean) as number[];

      const payload: {
        jurisdiction_public_ids?: string[];
        jurisdiction_ids?: number[];
        primary_public_id?: string;
        primary_id?: number;
      } = {};

      if (publicIds.length > 0) {
        payload.jurisdiction_public_ids = publicIds;
        if (typeof primaryKey === "string") {
          payload.primary_public_id = primaryKey;
        }
      } else {
        payload.jurisdiction_ids = integerIds;
        if (typeof primaryKey === "number") {
          payload.primary_id = primaryKey;
        }
      }

      await roadApi.attachJurisdictions(road.id, payload);
      toast.success("Jurisdictions updated successfully");
      await loadServed();
      qc.invalidateQueries({ queryKey: ["roads"] });
      onUpdated?.();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Failed to update";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const addJurisdiction = async (jur: { id: number; public_id?: string; name: string; type: string; full_path?: string | null; code?: string | null }) => {
    const newItem: ServedJurisdiction = {
      id: jur.id,
      public_id: jur.public_id,
      name: jur.name,
      type: jur.type,
      full_path: jur.full_path ?? null,
      code: jur.code ?? null,
      sequence: served.length + 1,
      is_primary: served.length === 0,
    };
    const newItems = [...served, newItem];
    const primaryKey = (served.find(j => j.is_primary)?.public_id || served.find(j => j.is_primary)?.id) ?? (newItem.public_id || newItem.id || 1);
    await sync(newItems, primaryKey);
    setSearch("");
    setShowAdd(false);
  };

  const removeJurisdiction = async (item: ServedJurisdiction) => {
    const remaining = served.filter(j => (j.public_id ? j.public_id !== item.public_id : j.id !== item.id));
    if (remaining.length === 0) {
      toast.error("A road must serve at least one jurisdiction.");
      return;
    }
    const primaryKey = (remaining.find(j => j.is_primary)?.public_id || remaining.find(j => j.is_primary)?.id) ?? (remaining[0].public_id || remaining[0].id || 1);
    await sync(remaining, primaryKey);
  };

  const setPrimary = async (item: ServedJurisdiction) => {
    const updated = served.map(j => ({
      ...j,
      is_primary: (item.public_id ? j.public_id === item.public_id : j.id === item.id),
    }));
    await sync(updated, item.public_id || item.id || 1);
  };

  const geometrySource = freshRoad ?? road;
  const hasSavedGeometry = Boolean(geometrySource.geometry_wkt);

  const autoDetect = async () => {
    if (!geometrySource.geometry_wkt) {
      toast.error("This road has no geometry yet. Draw centerline on the Master Map first.");
      return;
    }
    setDetecting(true);
    try {
      const detected = await roadApi.previewJurisdictions(geometrySource.geometry_wkt);
      if (detected.length === 0) {
        toast("No intersecting jurisdictions detected along this centerline.");
        return;
      }
      const newItems: ServedJurisdiction[] = detected.map((d, idx) => ({
        public_id: d.public_id,
        name: d.name,
        type: d.type ?? "",
        full_path: d.full_path,
        code: d.code,
        sequence: idx + 1,
        is_primary: idx === 0,
      }));
      await sync(newItems, newItems[0].public_id ?? 1);
      toast.success(`Auto-detected and synced ${detected.length} traversed jurisdiction(s).`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Detection failed";
      toast.error(msg);
    } finally {
      setDetecting(false);
    }
  };

  return (
    <div className="space-y-3 font-sans rounded-none">
      {!hasSavedGeometry && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-none">
          <AlertCircle size={13} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 leading-relaxed">
            This road has no saved path yet. Click <strong>Edit Road</strong>, draw the centerline on the Master Map, save, then run Auto-detect.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Network size={13} className="text-app-accent" />
          <p className="text-[11px] font-bold text-app-dark uppercase tracking-wider">
            Served Jurisdictions ({loading ? "…" : served.length})
          </p>
          {loading && <Loader2 size={11} className="animate-spin text-slate-400" />}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={autoDetect}
            disabled={saving || detecting || loading}
            title="Auto-detect jurisdictions this road crosses using spatial geometry"
            className="flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-bold text-white bg-app-success hover:bg-app-success-hover transition-colors disabled:opacity-50 rounded-none cursor-pointer uppercase tracking-wider"
          >
            {detecting ? <Loader2 size={11} className="animate-spin" /> : <Zap size={11} />}
            {detecting ? "Detecting…" : "Auto-detect"}
          </button>
          <button
            onClick={() => setShowAdd(v => !v)}
            disabled={saving || loading}
            className="flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors disabled:opacity-50 rounded-none cursor-pointer uppercase tracking-wider"
          >
            {showAdd ? <X size={11} /> : <Plus size={11} />}
            {showAdd ? "Cancel" : "Add Node"}
          </button>
        </div>
      </div>

      {/* Add Jurisdiction Picker */}
      {showAdd && (
        <div className="border border-app-muted/30 bg-slate-50 p-3 space-y-2 rounded-none">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
              placeholder="Search registry jurisdictions..."
              className="w-full pl-7 pr-3 py-1.5 text-[11.5px] border border-slate-200 outline-none focus:border-app-accent bg-white rounded-none font-sans"
            />
          </div>
          <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-200">
            {available.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-3 text-center italic">
                {search ? "No matching jurisdictions found in Registry" : "All jurisdictions already connected"}
              </p>
            ) : (
              available.map(j => (
                <button
                  key={j.id}
                  onClick={() => addJurisdiction(j)}
                  disabled={saving}
                  className="w-full flex items-start gap-2 px-3 py-2 hover:bg-slate-50 text-left transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={11} className="text-app-accent shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-app-dark truncate">{j.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{j.full_path_code ?? j.code}</p>
                  </div>
                  <span className="text-[9.5px] uppercase font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 border border-slate-200">
                    {j.type.replace('_', ' ')}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Current Served Jurisdictions List */}
      {loading ? (
        <div className="flex items-center gap-2 px-3 py-3 bg-slate-50 border border-slate-200 rounded-none">
          <Loader2 size={13} className="animate-spin text-slate-400" />
          <p className="text-[11px] text-slate-500 font-semibold">Loading served jurisdictions…</p>
        </div>
      ) : served.length === 0 ? (
        <div className="flex items-center gap-2 px-3 py-3 bg-amber-50 border border-amber-200 rounded-none">
          <AlertCircle size={13} className="text-amber-600 shrink-0" />
          <p className="text-[11px] text-amber-800 font-semibold">No served jurisdictions recorded. Add at least one administrative owner.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-app-muted/30 rounded-none bg-white">
          {[...served]
            .sort((a, b) => a.sequence - b.sequence)
            .map((j, idx) => (
              <div
                key={j.public_id || j.id || idx}
                className={`flex items-center justify-between px-3.5 py-2.5 ${
                  j.is_primary ? "bg-slate-50 border-l-[3.5px] border-app-muted font-bold" : "bg-white hover:bg-slate-50/50"
                } transition-colors`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 bg-slate-100 border border-slate-200 text-[10px] font-mono font-bold text-app-dark flex items-center justify-center shrink-0">
                    {j.sequence || idx + 1}
                  </span>
                  {j.is_primary && (
                    <Star size={12} className="text-app-accent shrink-0 fill-current" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-app-dark truncate">{j.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono truncate">
                      {j.public_id ? `${j.public_id} · ` : ""}{j.full_path ?? j.code}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {!j.is_primary && (
                    <button
                      onClick={() => setPrimary(j)}
                      disabled={saving}
                      title="Set as primary jurisdiction"
                      className="px-2 py-0.5 text-[10.5px] font-bold text-slate-600 hover:text-app-dark bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50 cursor-pointer rounded-none"
                    >
                      Make Primary
                    </button>
                  )}
                  {!j.is_primary && (
                    <button
                      onClick={() => removeJurisdiction(j)}
                      disabled={saving}
                      title="Remove"
                      className="p-1 text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  {j.is_primary && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-app-dark bg-slate-200 px-2 py-0.5 border border-slate-300">
                      Primary Admin
                    </span>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}
      <p className="text-[10.5px] text-slate-400">
        Primary = administering jurisdiction owner. Others = jurisdictions this road centerline traverses in sequential order.
      </p>
    </div>
  );
}
