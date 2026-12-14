/**
 * RoadTypeManager — Full-page admin CRUD for road type definitions.
 * Route: /la/dashboard/road-types
 *
 * UX principles:
 * - Code and prefix are auto-generated from label, lockable for manual override
 * - Tier is a visual selector, not a raw number
 * - Parent types are a checkbox list, not a text field
 * - Every field explains itself inline
 */
import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Pencil, Trash2, X, Check, AlertCircle,
  ArrowLeft, Settings2, Lock, Unlock, ChevronDown, ChevronRight,
  Info,
} from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  useRoadTypes,
  useCreateRoadType,
  useUpdateRoadType,
  useDeleteRoadType,
} from "../../../../hooks/useRoadTypes";
import type { RoadTypeDefinition } from "../../../../api/roadTypes";
import { DeleteConfirmModal } from "../../shared";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** "Sub-city Expressway" → "sub_city_expressway" */
function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 30);
}

/** "Sub-city Expressway" → "SCE" (first letter of each word, max 4, uppercase) */
function getInitials(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map(w => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 4);
}

// ─── Tier config ──────────────────────────────────────────────────────────────

const TIER_CONFIG = [
  {
    level: 0,
    label: "Tier 0 — Top Level",
    description: "No parent road required. Use for primary arteries like expressways or main corridors.",
    example: "Sub-city Expressway, National Highway",
    color: "#2563eb",
  },
  {
    level: 1,
    label: "Tier 1",
    description: "Branches from a top-level road. Use for main roads serving a woreda or district.",
    example: "Woreda Main Road, Primary Boulevard",
    color: "#7c3aed",
  },
  {
    level: 2,
    label: "Tier 2",
    description: "Branches from a Tier 1 road. Use for connector roads between areas.",
    example: "District Connector, Secondary Road",
    color: "#0891b2",
  },
  {
    level: 3,
    label: "Tier 3",
    description: "Branches from a Tier 2 road. Use for roads serving specific neighborhoods or terminal units.",
    example: "Local Access Road, Residential Street",
    color: "#16a34a",
  },
  {
    level: 4,
    label: "Tier 4+",
    description: "The lowest level. Use for small lanes, alleys, and access paths.",
    example: "Lane, Alley, Access Path",
    color: "#ca8a04",
  },
];

// ─── Preset colors ────────────────────────────────────────────────────────────

const PRESET_COLORS = [
  "#2563eb", "#7c3aed", "#16a34a", "#ca8a04", "#dc2626",
  "#0891b2", "#c2410c", "#9333ea", "#15803d", "#b45309",
];

// ─── Form values ─────────────────────────────────────────────────────────────

interface FormValues {
  label: string;
  code: string;
  level: number;
  color: string;
  allowed_parent_codes: string[];
  code_prefix: string;
  is_active: boolean;
  sort_order: number;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export interface RoadTypeManagerProps {
  hideHeader?: boolean;
}

export default function RoadTypeManager({ hideHeader = false }: RoadTypeManagerProps) {
  const navigate = useNavigate();
  const { data: types = [], isLoading } = useRoadTypes();
  const createMut = useCreateRoadType();
  const updateMut = useUpdateRoadType();
  const deleteMut = useDeleteRoadType();

  const [editTarget, setEditTarget] = React.useState<RoadTypeDefinition | null>(null);
  const [showForm, setShowForm] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<RoadTypeDefinition | null>(null);
  const [codeLocked, setCodeLocked] = React.useState(true);
  const [prefixLocked, setPrefixLocked] = React.useState(true);
  const [advancedOpen, setAdvancedOpen] = React.useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } =
    useForm<FormValues>({
      defaultValues: {
        label: "", code: "", level: 0, color: "#2563eb",
        allowed_parent_codes: [], code_prefix: "",
        is_active: true, sort_order: 0,
      },
    });

  const label        = watch("label");
  const code         = watch("code");
  const codePrefix   = watch("code_prefix");
  const selectedColor= watch("color");
  const selectedLevel= watch("level");
  const selectedParents = watch("allowed_parent_codes");

  // ── Auto-generate code from label when unlocked ──
  React.useEffect(() => {
    if (codeLocked && label) {
      setValue("code", slugify(label));
    }
  }, [label, codeLocked, setValue]);

  // ── Auto-generate prefix from label when unlocked ──
  React.useEffect(() => {
    if (prefixLocked && label) {
      setValue("code_prefix", getInitials(label));
    }
  }, [label, prefixLocked, setValue]);

  // ── When level changes, filter & auto-select eligible parents ──
  React.useEffect(() => {
    if (selectedLevel === 0) {
      setValue("allowed_parent_codes", []);
    } else {
      // Auto-select all types at any higher tier (level < selectedLevel)
      const eligibleParents = types
        .filter(t => t.level < selectedLevel)
        .filter(t => !editTarget || t.id !== editTarget.id)
        .map(t => t.code);
      setValue("allowed_parent_codes", eligibleParents);
    }
  }, [selectedLevel, types, editTarget, setValue]);

  const openCreate = () => {
    setEditTarget(null);
    setCodeLocked(true);
    setPrefixLocked(true);
    setAdvancedOpen(false);
    reset({
      label: "", code: "", level: 0, color: "#2563eb",
      allowed_parent_codes: [], code_prefix: "",
      is_active: true, sort_order: types.length,
    });
    setShowForm(true);
  };

  const openEdit = (t: RoadTypeDefinition) => {
    setEditTarget(t);
    setCodeLocked(false); // show code as read-only but visually unlocked in edit
    setPrefixLocked(false);
    setAdvancedOpen(false);
    reset({
      label: t.label,
      code: t.code,
      level: t.level,
      color: t.color ?? "#2563eb",
      allowed_parent_codes: t.allowed_parent_codes ?? [],
      code_prefix: t.code_prefix ?? "",
      is_active: t.is_active,
      sort_order: t.sort_order,
    });
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditTarget(null);
    setCodeLocked(true);
    setPrefixLocked(true);
  };

  const onSubmit = async (values: FormValues) => {
    const payload = {
      code:                  values.code,
      label:                 values.label,
      level:                 values.level,
      color:                 values.color || null,
      allowed_parent_codes:  values.allowed_parent_codes ?? [],
      code_prefix:           values.code_prefix || null,
      is_active:             values.is_active,
      sort_order:            values.sort_order,
    };
    try {
      if (editTarget) {
        await updateMut.mutateAsync({ id: editTarget.id, payload });
        toast.success("Road type updated");
      } else {
        await createMut.mutateAsync(payload);
        toast.success(`"${values.label}" road type created`);
      }
      cancelForm();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Operation failed";
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Road type deleted");
      setDeleteTarget(null);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Failed to delete";
      toast.error(msg);
      setDeleteTarget(null);
    }
  };

  const toggleParent = (code: string) => {
    const current = selectedParents ?? [];
    const next = current.includes(code)
      ? current.filter(c => c !== code)
      : [...current, code];
    setValue("allowed_parent_codes", next);
  };

  const selectedTierConfig = TIER_CONFIG.find(t => t.level === selectedLevel) ?? TIER_CONFIG[TIER_CONFIG.length - 1];

  return (
    <div className="space-y-6">

      {/* ── Page Header ── */}
      {!hideHeader ? (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#edf2f4]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/la/dashboard/roads")}
              className="p-2 text-slate-400 hover:text-app-dark hover:bg-slate-100 rounded-none transition-all cursor-pointer"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Settings2 size={18} className="text-app-accent" />
                <h1 className="text-[18px] font-black text-app-dark uppercase tracking-tight">Road Type Definitions</h1>
              </div>
              <p className="text-[11.5px] text-app-muted mt-0.5">
                Define the road categories for your jurisdiction — types control the road hierarchy and visual appearance
              </p>
            </div>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors cursor-pointer uppercase tracking-wider"
          >
            <Plus size={14} /> Add Road Type
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between pb-1 border-b border-[#edf2f4]">
          <span className="font-extrabold text-[11px] uppercase tracking-wider text-app-muted">
            Road Categories ({types.length})
          </span>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors cursor-pointer uppercase tracking-wider"
          >
            <Plus size={13} /> Add Road Type
          </button>
        </div>
      )}

      <div className="flex gap-5 items-start flex-col lg:flex-row">

        {/* ── Form Panel ── */}
        {showForm && (
          <div className="w-full lg:w-[460px] shrink-0 bg-white border border-[#e2e8f0] shadow-sm">
            {/* Form Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#f1f5f9] bg-slate-50">
              <div>
                <p className="text-[13px] font-bold text-app-dark">
                  {editTarget ? `Editing: ${editTarget.label}` : "New Road Type"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {editTarget ? "Update the properties of this road type" : "Define a new category of road for your jurisdiction"}
                </p>
              </div>
              <button onClick={cancelForm} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">

              {/* ── 1. Road Type Name ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  Road Type Name <span className="text-red-500">*</span>
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  What this category of road is called — admins see this when creating roads.
                </p>
                <input
                  {...register("label", { required: "Road type name is required" })}
                  className="w-full border border-slate-300 px-3 py-2.5 text-[13px] outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/10 rounded-none bg-white font-medium text-app-dark"
                  placeholder="e.g. Sub-city Expressway, Local Access Road, Lane"
                  autoFocus
                />
                {errors.label && (
                  <p className="text-[10.5px] text-app-accent mt-1 flex items-center gap-1 font-semibold">
                    <AlertCircle size={11} /> {errors.label.message}
                  </p>
                )}
              </div>

              {/* ── 2. Code (auto-generated) ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  System Code
                  {!editTarget && (
                    <span className="ml-2 text-[10px] font-medium text-app-success bg-emerald-50 px-1.5 py-0.5 border border-emerald-200">
                      auto-generated
                    </span>
                  )}
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  A unique machine-readable key stored in the database. Auto-generated from the name — only change if you need a specific format.
                  {editTarget && <span className="text-amber-600 ml-1">Changing this will update all roads of this type.</span>}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    {...register("code", {
                      required: "Code is required",
                      pattern: { value: /^[a-z0-9_]+$/, message: "Only lowercase letters, numbers, and underscores" },
                    })}
                    readOnly={!editTarget && codeLocked}
                    className={`flex-1 border px-3 py-2 text-[12.5px] font-mono outline-none transition-colors rounded-none ${
                      !editTarget && codeLocked
                        ? "bg-slate-50 border-slate-300 text-slate-400 cursor-not-allowed"
                        : "border-app-accent bg-white text-app-dark focus:ring-1 focus:ring-app-accent/10"
                    }`}
                    placeholder="auto_generated"
                  />
                  {!editTarget && (
                    <button
                      type="button"
                      onClick={() => setCodeLocked(v => !v)}
                      className={`p-2 border transition-colors rounded-none ${
                        codeLocked
                          ? "text-slate-400 border-slate-300 bg-slate-50 hover:bg-slate-100"
                          : "text-app-accent border-app-accent/30 bg-red-50"
                      }`}
                      title={codeLocked ? "Unlock to edit manually" : "Lock (re-enable auto-generation)"}
                    >
                      {codeLocked ? <Lock size={14} /> : <Unlock size={14} />}
                    </button>
                  )}
                </div>
                {errors.code && (
                  <p className="text-[10.5px] text-app-accent mt-1 flex items-center gap-1 font-semibold">
                    <AlertCircle size={11} /> {errors.code.message}
                  </p>
                )}
              </div>

              {/* ── 3. Hierarchy Tier ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  Hierarchy Tier <span className="text-red-500">*</span>
                </label>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Where this road type sits in your road network. Tier 0 is the top (no parent needed). Higher tiers branch from lower ones.
                </p>
                <div className="flex gap-2 flex-wrap">
                  {TIER_CONFIG.map(tier => (
                    <button
                      key={tier.level}
                      type="button"
                      onClick={() => setValue("level", tier.level)}
                      className={`flex-1 min-w-[70px] px-3 py-2.5 border text-center transition-all rounded-none ${
                        selectedLevel === tier.level
                          ? "border-app-dark bg-slate-100 text-app-dark font-black"
                          : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-[11px] font-bold">{tier.level === 4 ? "4+" : tier.level}</p>
                      <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">
                        {tier.level === 0 ? "Top" : tier.level === 4 ? "Bottom" : `Tier ${tier.level}`}
                      </p>
                    </button>
                  ))}
                </div>
                {/* Dynamic description based on selected tier */}
                <div className="mt-2.5 p-3 bg-slate-50 border border-slate-300 flex gap-2.5 rounded-none">
                  <Info size={14} className="text-app-dark shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11.5px] font-semibold text-app-dark">{selectedTierConfig.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{selectedTierConfig.description}</p>
                    <p className="text-[10.5px] text-slate-400 mt-0.5 italic">Examples: {selectedTierConfig.example}</p>
                  </div>
                </div>
              </div>

              {/* ── 4. Allowed Parent Types ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  Allowed Parent Road Types
                </label>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  {selectedLevel === 0
                    ? "Top-level roads have no parent — this section is disabled."
                    : `Select which higher-tier road types (Tier 0 to Tier ${selectedLevel - 1}) this road type can branch from.`}
                </p>

                {selectedLevel === 0 ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 text-[11.5px] text-slate-400 italic">
                    Not applicable — Tier 0 roads are top-level and cannot have a parent road.
                  </div>
                ) : types.filter(t => (!editTarget || t.id !== editTarget.id) && t.level < selectedLevel).length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 text-[11.5px] text-amber-700">
                    No higher-tier road types exist yet. Create a Tier 0 or higher type first, then come back to set parent rules.
                  </div>
                ) : (
                  <div className="border border-slate-300 divide-y divide-slate-100 max-h-56 overflow-y-auto rounded-none">
                    {types
                      .filter(t => (!editTarget || t.id !== editTarget.id) && t.level < selectedLevel)
                      .sort((a, b) => a.level - b.level || a.sort_order - b.sort_order)
                      .map(t => {
                        const checked = (selectedParents ?? []).includes(t.code);
                        return (
                          <label
                            key={t.code}
                            className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors ${
                              checked ? "bg-slate-100" : "hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleParent(t.code)}
                              className="w-4 h-4 accent-app-accent shrink-0 rounded-none cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[12.5px] font-bold" style={{ color: t.color || 'inherit' }}>{t.label}</p>
                              <p className="text-[10.5px] font-mono text-slate-400">{t.code} · Tier {t.level}</p>
                            </div>
                            {checked && (
                              <Check size={13} className="text-app-accent shrink-0" />
                            )}
                          </label>
                        );
                      })}
                  </div>
                )}
                {(selectedParents ?? []).length > 0 && selectedLevel > 0 && (
                  <p className="text-[11px] text-app-dark mt-2 font-semibold">
                    Roads of this type must branch from: {(selectedParents ?? []).map(c => types.find(t => t.code === c)?.label ?? c).join(", ")}
                  </p>
                )}
              </div>

              {/* ── 5. Badge Color ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  Badge Color
                </label>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  The color used to visually identify this road type throughout the system — in lists, maps, and the hierarchy view.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setValue("color", c)}
                      className="w-7 h-7 rounded-none border-2 transition-transform hover:scale-110 shrink-0 cursor-pointer"
                      style={{ background: c, borderColor: selectedColor === c ? "#003049" : "transparent" }}
                    />
                  ))}
                  <div className="flex items-center gap-2 ml-1">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={e => setValue("color", e.target.value)}
                      className="w-7 h-7 cursor-pointer rounded-none border border-slate-300 p-0.5"
                      title="Custom color"
                    />
                    <span className="text-[10.5px] text-slate-400">custom</span>
                  </div>
                </div>
                {/* Live badge preview */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">Preview:</span>
                  <span className="text-[12px] font-bold" style={{ color: selectedColor }}>
                    {label || "Road Type"}
                  </span>
                </div>
              </div>

              {/* ── 6. Code Prefix (auto-generated) ── */}
              <div>
                <label className="block text-[12px] font-bold text-app-dark mb-1">
                  Road Code Prefix
                  {prefixLocked && !editTarget && (
                    <span className="ml-2 text-[10.5px] font-normal text-app-muted italic">
                      (auto-generated)
                    </span>
                  )}
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  A short uppercase tag prepended to auto-generated road codes. Makes road addresses instantly recognizable by type.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    {...register("code_prefix")}
                    readOnly={prefixLocked && !editTarget}
                    className={`w-28 border px-3 py-2 text-[13px] font-mono font-bold outline-none uppercase transition-colors rounded-none ${
                      prefixLocked && !editTarget
                        ? "bg-slate-50 border-slate-300 text-slate-400 cursor-not-allowed"
                        : "border-app-accent bg-white text-app-dark focus:ring-1 focus:ring-app-accent/10"
                    }`}
                    placeholder="e.g. HWY"
                    maxLength={4}
                  />
                  {!editTarget && (
                    <button
                      type="button"
                      onClick={() => setPrefixLocked(v => !v)}
                      className={`p-2 border transition-colors rounded-none cursor-pointer ${
                        prefixLocked
                          ? "text-slate-400 border-slate-300 bg-slate-50 hover:bg-slate-100"
                          : "text-app-accent border-app-accent/30 bg-red-50"
                      }`}
                      title={prefixLocked ? "Unlock to edit manually" : "Lock (re-enable auto-generation)"}
                    >
                      {prefixLocked ? <Lock size={14} /> : <Unlock size={14} />}
                    </button>
                  )}
                  {codePrefix && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>→ roads will look like:</span>
                      <span className="font-mono font-bold text-app-dark">
                        {codePrefix}-GN01
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* ── 7. Show in form (active) ── */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  {...register("is_active")}
                  className="w-4 h-4 mt-0.5 accent-app-accent shrink-0 rounded-none cursor-pointer"
                />
                <div>
                  <p className="text-[12.5px] font-semibold text-app-dark group-hover:text-app-accent transition-colors">
                    Show in road creation form
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    When checked, admins can select this type when creating new roads. Uncheck to retire this type — existing roads keep their type unchanged.
                  </p>
                </div>
              </label>

              {/* ── 8. Advanced (Sort Order) ── */}
              <div className="border border-slate-200">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen(v => !v)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-[11.5px] font-semibold text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {advancedOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    Advanced Settings
                  </span>
                  {!advancedOpen && <span className="text-[10.5px] text-slate-400 font-normal">Sort Order, etc.</span>}
                </button>
                {advancedOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100">
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Sort Order
                    </label>
                    <p className="text-[11px] text-slate-400 mb-2">
                      Controls the order types appear in dropdowns and lists. Lower numbers appear first. Leave as-is unless you need a specific ordering.
                    </p>
                    <input
                      type="number"
                      min="0"
                      {...register("sort_order", { valueAsNumber: true })}
                      className="w-24 border border-slate-300 px-3 py-2 text-[12.5px] outline-none focus:border-app-accent rounded-none"
                    />
                  </div>
                )}
              </div>

              {/* ── Submit ── */}
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={createMut.isPending || updateMut.isPending}
                  className="flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-bold text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-60 transition-colors rounded-none cursor-pointer uppercase tracking-wider"
                >
                  <Check size={14} />
                  {editTarget ? "Update Road Type" : "Create Road Type"}
                </button>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="px-4 py-2.5 text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors rounded-none cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Table ── */}
        <div className="flex-1 min-w-0 bg-white border border-slate-300 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : types.length === 0 ? (
            <div className="p-16 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={28} className="text-slate-300" />
              </div>
              <p className="text-[15px] font-bold text-slate-500">No road types defined yet</p>
              <p className="text-[12px] text-slate-400 mt-1 mb-5">
                Create your first road type to start registering roads in the system.
                <br />Start with your top-level type (e.g. "Main Expressway") then build downward.
              </p>
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[12.5px] font-semibold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer"
              >
                <Plus size={14} /> Create First Road Type
              </button>
            </div>
          ) : (
            <>
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {types.length} Road Type{types.length !== 1 ? "s" : ""} Defined
                </p>
                <p className="text-[10.5px] text-slate-400">Sorted by tier then sort order</p>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-300 text-app-dark border-b border-app-muted">
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Road Type</th>
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Tier</th>
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Allowed Parents</th>
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Road Code Format</th>
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Status</th>
                    <th className="px-5 py-3 text-left text-[11px] font-extrabold uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...types].sort((a, b) => a.level - b.level || a.sort_order - b.sort_order).map(t => (
                    <tr
                      key={t.id}
                      className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${
                        editTarget?.id === t.id ? "bg-slate-100 border-l-[3.5px] border-app-muted text-app-dark font-bold" : ""
                      }`}
                    >
                      <td className="px-5 py-4">
                        <p className="text-[13px] font-bold" style={{ color: t.color || 'inherit' }}>{t.label}</p>
                        <p className="text-[10.5px] font-mono text-slate-400 mt-0.5">{t.code}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className="text-[12px] font-bold"
                          style={{ color: TIER_CONFIG[Math.min(t.level, 4)]?.color ?? 'inherit' }}
                        >
                          {t.level === 0 ? "Top Level" : `Tier ${t.level}`}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {(t.allowed_parent_codes ?? []).length > 0 ? (
                          <div className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-[12px] font-bold">
                            {t.allowed_parent_codes.map((code, idx) => {
                              const parentType = types.find(pt => pt.code === code);
                              return (
                                <span key={code} style={{ color: parentType?.color || 'inherit' }}>
                                  {parentType?.label ?? code}{idx < (t.allowed_parent_codes?.length ?? 0) - 1 ? ',' : ''}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-slate-400 italic">Top-level — no parent</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {t.code_prefix ? (
                          <span className="font-mono text-[12px] font-bold text-app-dark">
                            {t.code_prefix}-XX01
                          </span>
                        ) : (
                          <span className="text-[11.5px] text-slate-400 italic">No prefix</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-[12px] font-bold ${t.is_active ? "text-app-success" : "text-slate-400"}`}>
                          {t.is_active ? "In Form" : "Hidden"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => openEdit(t)} className="p-1.5 text-slate-400 hover:text-app-dark hover:bg-slate-100 border border-transparent hover:border-slate-300 transition-all rounded-none cursor-pointer" title="Edit">
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => setDeleteTarget(t)} className="p-1.5 text-slate-400 hover:text-app-accent hover:bg-red-50 border border-transparent hover:border-red-200 transition-all rounded-none cursor-pointer" title="Delete">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        open={!!deleteTarget}
        resourceName={deleteTarget?.label}
        description={`This permanently removes the "${deleteTarget?.label}" road type. Roads using this type must be reassigned first.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        isPending={deleteMut.isPending}
      />
    </div>
  );
}
