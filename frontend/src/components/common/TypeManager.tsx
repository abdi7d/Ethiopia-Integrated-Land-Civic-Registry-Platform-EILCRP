import * as React from "react";
import { useForm } from "react-hook-form";
import { Plus, Layers, Search, ShieldAlert, X, AlertCircle, ArrowRight, ArrowLeft } from "lucide-react";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";
import type { JurisdictionType, CreateJurisdictionTypePayload } from "@/api/jurisdictionTypes";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import SlideOver from "@/E-service/land_administration/PropertyRegistration/shared/SlideOver";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import toast from "react-hot-toast";

export interface TypeManagerProps {
  isOpen: boolean;
  onClose: () => void;
  isStandalone?: boolean;
}

export function TypeManager({ isOpen, onClose, isStandalone = false }: TypeManagerProps) {
  const { types, isLoading, createType, isCreating, updateType, isUpdating, syncRules, isSyncingRules, refetch } = useJurisdictionTypes();
  const { data: systemRoot } = useSystemRoot();

  // Filter display types so types above system root level are never listed or shown
  const displayTypes = React.useMemo(() => {
    const allTypes = types || [];
    if (!systemRoot || !systemRoot.type) return allTypes;
    const rootTypeObj = allTypes.find((t) => t.code === systemRoot.type);
    const minLevel = rootTypeObj ? rootTypeObj.level : 1;
    return allTypes.filter((t) => t.level >= minLevel);
  }, [types, systemRoot]);

  // Selected parent level on the left side
  const [selectedParentType, setSelectedParentType] = React.useState<JurisdictionType | null>(null);
  const [childSearch, setChildSearch] = React.useState("");
  const [parentFilterSearch, setParentFilterSearch] = React.useState("");
  const [isAddingNewType, setIsAddingNewType] = React.useState(false);
  const [isSubmittingAction, setIsSubmittingAction] = React.useState(false);

  // Confirmation dialog state
  const [confirmModal, setConfirmModal] = React.useState<{
    type: "assign" | "remove" | "create_and_assign";
    childType?: JurisdictionType;
    newTypeData?: CreateJurisdictionTypePayload;
  } | null>(null);

  // Form for creating a brand new type
  const { register, handleSubmit, reset, setValue, watch } = useForm<CreateJurisdictionTypePayload>({
    defaultValues: {
      code: "",
      code_prefix: "",
      code_padding: 2,
      name: "",
      name_om: "",
      level: 1,
      is_terminal: false,
      icon: "MapPin",
      color: "#1e40af",
      dot_color: "#2563eb",
      description: "",
      is_active: true,
      parent_type_ids: [],
    },
  });

  const watchFormName = watch("name") || "";
  const watchFormCode = watch("code") || "";

  // Real-time redundancy check inside the creation form
  const existingDuplicateType = React.useMemo(() => {
    if (!watchFormName.trim() && !watchFormCode.trim()) return null;
    const nameQ = watchFormName.trim().toLowerCase();
    const codeQ = watchFormCode.trim().toLowerCase();

    return displayTypes.find(
      (t) =>
        (nameQ && t.name.toLowerCase() === nameQ) ||
        (codeQ && t.code.toLowerCase() === codeQ) ||
        (nameQ && t.name_om && t.name_om.toLowerCase() === nameQ)
    );
  }, [watchFormName, watchFormCode, displayTypes]);

  // Default select the first type when loaded
  React.useEffect(() => {
    if (displayTypes.length > 0) {
      if (!selectedParentType || !displayTypes.some((t) => t.id === selectedParentType.id)) {
        setSelectedParentType(displayTypes[0]);
      }
    } else {
      setSelectedParentType(null);
    }
  }, [displayTypes, selectedParentType]);

  // Filtered parent levels on left side
  const filteredParentLevels = React.useMemo(() => {
    if (!parentFilterSearch.trim()) return displayTypes;
    const q = parentFilterSearch.toLowerCase();
    return displayTypes.filter(
      (t) => t.name.toLowerCase().includes(q) || (t.name_om && t.name_om.toLowerCase().includes(q)) || t.code.toLowerCase().includes(q)
    );
  }, [displayTypes, parentFilterSearch]);

  // Allowed child types currently assigned to selected parent
  const currentAllowedChildren = React.useMemo(() => {
    if (!selectedParentType) return [];

    const liveParent = displayTypes.find(
      (t) => (t.id && selectedParentType.id && t.id === selectedParentType.id) || t.code === selectedParentType.code
    ) || selectedParentType;

    const childrenFromParent = liveParent.allowed_children || [];

    const childrenFromChildRules = displayTypes.filter((t) =>
      (t.allowed_parents || []).some(
        (p) => (p.id && liveParent.id && p.id === liveParent.id) || p.code === liveParent.code
      )
    );

    const mergedMap = new Map<string, JurisdictionType>();
    childrenFromParent.forEach((c) => mergedMap.set(c.code, c));
    childrenFromChildRules.forEach((c) => mergedMap.set(c.code, c));

    return Array.from(mergedMap.values());
  }, [selectedParentType, displayTypes]);

  // Filter candidate types by search
  const candidateChildTypes = React.useMemo(() => {
    if (!selectedParentType) return [];
    return displayTypes.filter((t) => {
      if (t.id === selectedParentType.id || t.code === selectedParentType.code) return false;
      if (childSearch.trim()) {
        const q = childSearch.toLowerCase();
        return t.name.toLowerCase().includes(q) || (t.name_om && t.name_om.toLowerCase().includes(q)) || t.code.toLowerCase().includes(q);
      }
      return true;
    });
  }, [selectedParentType, displayTypes, childSearch]);

  const requestAssignChild = (childType: JurisdictionType) => {
    setConfirmModal({ type: "assign", childType });
  };

  const requestRemoveChild = (childType: JurisdictionType) => {
    setConfirmModal({ type: "remove", childType });
  };

  const handleOpenCreateNewForm = (presetName?: string) => {
    const nameToUse = presetName || childSearch.trim();
    const generatedCode = nameToUse.toLowerCase().replace(/[^a-z0-9]/g, "_");
    const autoRankLevel = selectedParentType ? selectedParentType.level + 1 : 1;

    reset({
      name: nameToUse,
      code: generatedCode,
      name_om: "",
      level: autoRankLevel,
      is_terminal: generatedCode.includes("block") || generatedCode.includes("blokii"),
      icon: "MapPin",
      color: "#1e40af",
      dot_color: "#2563eb",
      description: `Administrative level under ${selectedParentType?.name || "Parent"}`,
      is_active: true,
      parent_type_ids: selectedParentType?.id ? [selectedParentType.id] : [],
    });

    setIsAddingNewType(true);
  };

  const requestCreateAndAssign = (data: CreateJurisdictionTypePayload) => {
    if (existingDuplicateType) {
      toast.error(`Type '${existingDuplicateType.name}' already exists in system. Use Assign Existing instead.`);
      return;
    }

    setConfirmModal({
      type: "create_and_assign",
      newTypeData: data,
    });
  };

  const toggleTerminalStatus = async (targetType: JurisdictionType) => {
    const newTerminal = !targetType.is_terminal;
    setIsSubmittingAction(true);
    try {
      await updateType({
        id: targetType.id,
        payload: { is_terminal: newTerminal },
      });
      setSelectedParentType((prev) => (prev && prev.id === targetType.id ? { ...prev, is_terminal: newTerminal } : prev));
      toast.success(`'${targetType.name}' marked as ${newTerminal ? "Terminal Level (holds properties directly)" : "Container Level (can hold sub-jurisdictions)"}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update terminal status");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Instant execution handler
  const handleConfirmAction = async () => {
    if (!confirmModal) return;

    const targetAction = confirmModal;
    setConfirmModal(null);
    setIsSubmittingAction(true);

    try {
      if (targetAction.type === "assign" && targetAction.childType && selectedParentType) {
        await syncRules({
          rules: [
            {
              parent_type_id: selectedParentType.id,
              child_type_id: targetAction.childType.id,
              is_active: true,
            },
          ],
        });
      } else if (targetAction.type === "remove" && targetAction.childType && selectedParentType) {
        await syncRules({
          rules: [
            {
              parent_type_id: selectedParentType.id,
              child_type_id: targetAction.childType.id,
              is_active: false,
            },
          ],
        });
      } else if (targetAction.type === "create_and_assign" && targetAction.newTypeData) {
        const payload: CreateJurisdictionTypePayload = {
          ...targetAction.newTypeData,
          parent_type_ids: selectedParentType?.id ? [selectedParentType.id] : [],
        };
        await createType(payload);
        setIsAddingNewType(false);
        setChildSearch("");
        reset();
      }
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        (err?.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(", ")
          : "Configuration update failed");
      toast.error(errorMsg);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const mainGridContent = (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[500px] text-[11.5px] text-app-dark">
      {/* Left Column: Hierarchical Level Types */}
      <div className="md:col-span-5 border-r border-slate-200 pr-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
          <span className="font-extrabold text-[10.5px] uppercase tracking-wider text-app-muted">
            Administrative Levels ({displayTypes.length})
          </span>
          <button
            type="button"
            onClick={() => handleOpenCreateNewForm()}
            className="text-[11px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer rounded-none"
          >
            <Plus size={12} /> New Level
          </button>
        </div>

        <div className="relative">
          <Search size={12} className="text-app-muted absolute left-2.5 top-2" />
          <input
            type="text"
            value={parentFilterSearch}
            onChange={(e) => setParentFilterSearch(e.target.value)}
            placeholder="Filter levels..."
            className="w-full text-[11px] pl-7 pr-3 py-1 border border-slate-200 outline-none focus:border-app-dark rounded-none bg-white"
          />
          {parentFilterSearch && (
            <button onClick={() => setParentFilterSearch("")} className="absolute right-2 top-1.5 text-app-muted hover:text-app-dark cursor-pointer">
              <X size={11} />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="text-xs text-app-muted py-10 text-center font-medium">Loading levels from database...</div>
        ) : filteredParentLevels.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-app-muted font-medium">No administrative levels found.</p>
            <button
              type="button"
              onClick={() => handleOpenCreateNewForm("Country")}
              className="px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white text-xs font-bold transition-colors rounded-none cursor-pointer"
            >
              + Create Root Level Type (Country)
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#edf2f4] max-h-[580px] overflow-y-auto no-scrollbar">
            {filteredParentLevels.map((t) => {
              const isSelected = selectedParentType?.id === t.id || selectedParentType?.code === t.code;
              const parentsList = (t.allowed_parents || []).map((p) => p.name).join(", ");
              return (
                <div
                  key={t.id || t.code}
                  onClick={() => {
                    setSelectedParentType(t);
                    setIsAddingNewType(false);
                    setChildSearch("");
                  }}
                  className={`py-2 px-2.5 cursor-pointer transition flex items-center justify-between border-b border-[#edf2f4] ${
                    isSelected
                      ? "bg-slate-100 border-l-[3.5px] border-app-muted font-bold text-app-dark"
                      : "hover:bg-slate-50 text-app-dark"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div>
                      <div className="font-bold text-[12px] flex items-center gap-1.5 leading-tight">
                        {t.name}
                        {t.name_om && <span className="font-normal text-[11px] text-app-muted">({t.name_om})</span>}
                      </div>
                      <div className="text-[10px] text-app-muted font-mono flex items-center gap-1 mt-0.5">
                        <span>{t.code}</span>
                        {t.code_prefix && (
                          <span className="px-1 py-0.2 text-[9px] font-bold font-mono bg-app-dark text-white rounded-none">
                            {t.code_prefix}
                          </span>
                        )}
                        {t.is_terminal && <span>· Terminal</span>}
                      </div>
                      {parentsList && (
                        <div className="text-[10px] text-app-muted font-normal leading-tight mt-0.5">
                          Allowed Parents: <span className="text-app-dark">{parentsList}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-app-muted shrink-0 ml-2">
                    Rank #{t.level}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Allowed Child Types for Selected Parent */}
      <div className="md:col-span-7 flex flex-col gap-4">
        {selectedParentType ? (
          <div className="space-y-4">
            {/* Header Info */}
            <div className="border-b border-app-muted/20 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-extrabold text-app-dark">
                  Allowed Child Levels under: <span className="text-app-accent uppercase">{selectedParentType.name}</span>
                </h3>
                <p className="text-[11px] text-app-muted">
                  Level Rank #{selectedParentType.level} · {selectedParentType.description || "Administrative division"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedParentType.is_terminal ? (
                  <span className="text-app-accent font-bold text-[10px] flex items-center gap-1 bg-app-accent/10 border border-app-accent/30 px-2 py-0.5 rounded-none">
                    <ShieldAlert size={12} /> Terminal Level
                  </span>
                ) : (
                  <span className="text-app-muted font-bold text-[10px] flex items-center gap-1 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-none">
                    Container Level
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => toggleTerminalStatus(selectedParentType)}
                  disabled={isSubmittingAction || isUpdating}
                  className="text-[10.5px] font-bold px-2 py-0.5 border border-slate-300 hover:bg-slate-100 text-app-dark rounded-none transition-colors cursor-pointer disabled:opacity-50"
                  title={selectedParentType.is_terminal ? "Convert to container level (can hold child administrative units)" : "Mark as terminal level (lowest leaf unit, directly hosts properties)"}
                >
                  {selectedParentType.is_terminal ? "Switch to Container Level" : "Mark as Terminal"}
                </button>
              </div>
            </div>

            {selectedParentType.is_terminal ? (
              <div className="py-8 text-center space-y-2 bg-app-light/20 border border-app-muted/20 p-5 rounded-none">
                <ShieldAlert className="w-6 h-6 text-app-accent mx-auto" />
                <p className="font-bold text-[13px] text-app-dark">Terminal Level ({selectedParentType.name})</p>
                <p className="text-[11.5px] text-app-muted max-w-sm mx-auto">
                  Terminal levels represent the lowest geographic units (such as Blocks or Parcels) that directly contain properties and houses. They cannot hold child sub-jurisdictions.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => toggleTerminalStatus(selectedParentType)}
                    disabled={isSubmittingAction || isUpdating}
                    className="text-xs font-bold px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white rounded-none transition-colors cursor-pointer"
                  >
                    Switch to Container Level to Allow Child Sub-Units
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Currently Assigned Allowed Child Levels */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[10.5px] uppercase tracking-wider text-app-muted">
                      Assigned Allowed Child Levels ({currentAllowedChildren.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isAddingNewType) setIsAddingNewType(false);
                        else handleOpenCreateNewForm();
                      }}
                      className="text-[11px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      {isAddingNewType ? "Close Form" : "Create New Level Type"}
                    </button>
                  </div>

                  {currentAllowedChildren.length === 0 ? (
                    <div className="py-3 text-app-muted text-[11.5px] italic">
                      No allowed child types assigned under {selectedParentType.name} yet. Pick from below to assign.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 py-1">
                      {currentAllowedChildren.map((child) => (
                        <span
                          key={child.id || child.code}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-slate-300 bg-slate-50 text-app-dark text-[11px] font-bold rounded-none"
                        >
                          {child.name} ({child.code})
                          <button
                            type="button"
                            onClick={() => requestRemoveChild(child)}
                            className="text-app-muted hover:text-app-accent ml-1 transition-colors cursor-pointer"
                            title="Remove allowed assignment"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inline Creation Form */}
                {isAddingNewType && (
                  <form onSubmit={handleSubmit(requestCreateAndAssign)} className="border-2 border-app-accent p-4 space-y-3 bg-white rounded-none shadow-xs">
                    <div className="flex items-center justify-between border-b border-app-muted/30 pb-2">
                      <span className="font-extrabold text-app-dark">
                        Create New Level Type {selectedParentType ? `under ${selectedParentType.name}` : ""}
                      </span>
                      <button type="button" onClick={() => setIsAddingNewType(false)} className="text-app-muted hover:text-app-dark cursor-pointer">
                        <X size={14} />
                      </button>
                    </div>

                    {existingDuplicateType && (
                      <div className="p-3 bg-amber-50 text-amber-900 border border-amber-200 text-xs space-y-1.5 rounded-none">
                        <p className="font-bold flex items-center gap-1">
                          <AlertCircle size={13} className="text-amber-600" />
                          Level type "{existingDuplicateType.name}" (`{existingDuplicateType.code}`) already exists at Rank #{existingDuplicateType.level}.
                        </p>
                        {selectedParentType && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingNewType(false);
                              requestAssignChild(existingDuplicateType);
                            }}
                            className="font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRight size={12} /> Assign Existing '{existingDuplicateType.name}' under {selectedParentType.name}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1">Type Name (English) *</label>
                        <input
                          type="text"
                          placeholder="enter type name (e.g. Sub-Woreda)..."
                          {...register("name", { required: true })}
                          onChange={(e) => {
                            const val = e.target.value;
                            setValue("name", val);
                            setValue("code", val.toLowerCase().replace(/[^a-z0-9]/g, "_"));
                            
                            // Auto-deduce smart default code prefix if not manually edited
                            const words = val.trim().split(/[\s-_]+/);
                            let deducedPrefix = "";
                            if (words.length > 1) {
                              deducedPrefix = words.map(w => w[0] || "").join("").toUpperCase().slice(0, 4);
                            } else if (val.trim().length > 0) {
                              deducedPrefix = val.trim().slice(0, 3).toUpperCase();
                            }
                            setValue("code_prefix", deducedPrefix);
                            setValue("code_padding", 2);
                          }}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 outline-none focus:border-app-dark rounded-none placeholder:text-app-muted/40 placeholder:font-normal"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1">System Code *</label>
                        <input
                          type="text"
                          placeholder="enter system code (e.g. sub_woreda)..."
                          {...register("code", { required: true })}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 font-mono outline-none focus:border-app-dark rounded-none placeholder:text-app-muted/40 placeholder:font-normal"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1">Name (Afaan Oromoo)</label>
                        <input
                          type="text"
                          placeholder="enter Afaan Oromoo name..."
                          {...register("name_om")}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 outline-none focus:border-app-dark rounded-none placeholder:text-app-muted/40 placeholder:font-normal"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1 flex justify-between">
                          <span>Rank Level</span>
                          <span className="text-app-accent font-bold">Auto</span>
                        </label>
                        <input
                          type="number"
                          readOnly
                          {...register("level", { required: true, valueAsNumber: true })}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 bg-slate-100 font-bold text-app-dark rounded-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1">Code Prefix (e.g. W, K, BLK)</label>
                        <input
                          type="text"
                          placeholder="e.g. K"
                          {...register("code_prefix")}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
                            setValue("code_prefix", val);
                          }}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 font-mono uppercase outline-none focus:border-app-dark rounded-none placeholder:text-app-muted/40 placeholder:font-normal"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-bold text-app-dark uppercase tracking-wider mb-1">Sequence Padding (Digits)</label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          placeholder="2"
                          {...register("code_padding", { valueAsNumber: true })}
                          className="w-full text-xs px-3 py-2 border border-app-muted/30 outline-none focus:border-app-dark rounded-none placeholder:text-app-muted/40 placeholder:font-normal"
                        />
                      </div>
                    </div>

                    {/* Explicit is_terminal checkbox */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-none">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          {...register("is_terminal")}
                          className="mt-0.5 rounded-none border-slate-300 text-app-accent focus:ring-0 cursor-pointer"
                        />
                        <div>
                          <span className="font-bold text-[11.5px] text-app-dark block">
                            Terminal Level (Leaf Unit / Directly Contains Properties & Houses)
                          </span>
                          <span className="text-[10.5px] text-app-muted block leading-tight mt-0.5">
                            Check this if this administrative type is the bottom-most boundary (e.g. Block, Parcel, or Terminal Unit) where houses, deeds, and plots are directly registered without child sub-jurisdictions.
                          </span>
                        </div>
                      </label>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingNewType(false)}
                        className="px-3 py-1.5 text-xs text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 font-semibold rounded-none cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!!existingDuplicateType || isCreating || isSubmittingAction}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-50 rounded-none transition-colors cursor-pointer"
                      >
                        Save Level Type
                      </button>
                    </div>
                  </form>
                )}

                {/* Search Existing System Levels */}
                <div className="space-y-3 pt-2">
                  <span className="font-extrabold text-[11px] uppercase tracking-wider text-app-muted block">
                    Search & Assign Existing Level Types
                  </span>

                  <div className="relative">
                    <Search size={13} className="text-app-muted absolute left-3 top-3" />
                    <input
                      type="text"
                      value={childSearch}
                      onChange={(e) => setChildSearch(e.target.value)}
                      placeholder="Type level name (e.g. Zone, Kebele) to search or assign..."
                      className="w-full text-xs pl-8 pr-3 py-2 border border-app-muted/30 outline-none focus:border-app-accent rounded-none bg-white"
                    />
                    {childSearch && (
                      <button onClick={() => setChildSearch("")} className="absolute right-3 top-3 text-app-muted hover:text-app-dark cursor-pointer">
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  {childSearch.trim() && candidateChildTypes.length === 0 && (
                    <div className="py-3 text-xs text-app-muted flex items-center justify-between border-t border-b border-[#edf2f4]">
                      <span>No existing level matches "{childSearch}"</span>
                      <button
                        type="button"
                        onClick={() => handleOpenCreateNewForm(childSearch)}
                        className="font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} /> Create '{childSearch}'
                      </button>
                    </div>
                  )}

                  {/* Filtered Candidate Types List */}
                  <div className="divide-y divide-[#edf2f4] max-h-56 overflow-y-auto no-scrollbar">
                    {candidateChildTypes.map((c) => {
                      const isAssigned = currentAllowedChildren.some(
                        (child) => (child.id && child.id === c.id) || child.code === c.code
                      );
                      return (
                        <div
                          key={c.id || c.code}
                          onClick={() => {
                            if (!isAssigned) requestAssignChild(c);
                            else requestRemoveChild(c);
                          }}
                          className="py-2.5 px-3 hover:bg-slate-100/60 cursor-pointer flex items-center justify-between text-xs border-b border-[#edf2f4] transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-none shrink-0"
                              style={{ backgroundColor: c.dot_color || c.color || "#C1121F" }}
                            />
                            <span className="font-bold text-app-dark">
                              {c.name} <code className="text-[10.5px] text-app-muted font-mono">({c.code})</code>
                            </span>
                          </div>
                          <span className={`font-bold text-[11px] ${isAssigned ? "text-app-success bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-none" : "text-app-accent hover:underline"}`}>
                            {isAssigned ? "Assigned ✓" : "+ Assign"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="py-20 text-center text-app-muted">
            <p className="font-bold text-app-dark">Select a Parent Jurisdiction Level on the Left</p>
          </div>
        )}
      </div>
    </div>
  );

  const confirmModalJsx = confirmModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white p-6 max-w-md w-full space-y-4 shadow-xl border-2 border-app-accent rounded-none">
        <div className="flex items-center gap-2.5 border-b border-app-muted/30 pb-3">
          <AlertCircle size={18} className="text-app-accent" />
          <h3 className="font-extrabold text-app-dark text-[14px]">Confirm Hierarchy Rule Change</h3>
        </div>

        <p className="text-xs text-app-dark leading-relaxed">
          {confirmModal.type === "assign" && selectedParentType && (
            <>
              Are you sure you want to assign <strong>'{confirmModal.childType?.name}'</strong> as an allowed child level under <strong>'{selectedParentType.name}'</strong>?
            </>
          )}
          {confirmModal.type === "remove" && selectedParentType && (
            <>
              Are you sure you want to remove <strong>'{confirmModal.childType?.name}'</strong> from allowed child levels of <strong>'{selectedParentType.name}'</strong>?
            </>
          )}
          {confirmModal.type === "create_and_assign" && (
            <>
              Are you sure you want to create brand new level <strong>'{confirmModal.newTypeData?.name}'</strong> (Rank #{confirmModal.newTypeData?.level}){selectedParentType ? ` and assign it under '${selectedParentType.name}'` : ""}?
            </>
          )}
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmModal(null)}
            className="px-4 py-2 text-xs font-semibold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmAction}
            className="px-5 py-2 text-xs font-bold text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors cursor-pointer"
          >
            Confirm & Apply
          </button>
        </div>
      </div>
    </div>
  );

  const typeManagerBreadcrumbs: BreadcrumbItem[] = React.useMemo(() => [
    { label: "Jurisdictions", onClick: onClose },
    { label: "Hierarchy & Level Rules", isLast: true },
  ], [onClose]);

  if (isStandalone) {
    return (
      <div className="w-full max-w-full space-y-4">
        {mainGridContent}
        {confirmModalJsx}
      </div>
    );
  }

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={<span className="font-bold text-[14px] text-app-dark">Administrative Hierarchy & Level Rules</span>}
      width="full"
    >
      {mainGridContent}
      {confirmModalJsx}
    </SlideOver>
  );
}

export default TypeManager;
