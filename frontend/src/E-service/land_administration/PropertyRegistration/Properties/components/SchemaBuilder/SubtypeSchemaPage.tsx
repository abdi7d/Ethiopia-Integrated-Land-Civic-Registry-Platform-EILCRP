import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Trash2,
  Pencil,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  Sparkles,
  Layers,
  Lock,
  ToggleLeft,
  Building2,
  User,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  usePropertyTypes,
  usePropertyTypeFields,
  useCreatePropertyTypeField,
  useUpdatePropertyTypeField,
  useDeletePropertyTypeField,
  usePropertyTypeFullSchema,
  useUpdateSchemaConfig,
  useAttachGlobalField,
} from "@/hooks/usePropertyCategories";
import type {
  PropertyTypeFieldDef,
  CoreFieldDescriptor,
  CustomFieldDescriptor,
  GlobalCatalogField,
} from "@/api/propertyCategories";
import { DeleteConfirmModal } from "@/E-service/land_administration/shared";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { OdaaLoader } from "@/components/common/OdaaLoader";
import FolderTabs, { type FolderTabItem } from "@/components/common/FolderTabs";
import FieldEditorModal from "./FieldEditorModal";
import LiveSchemaPreview from "./LiveSchemaPreview";
import { useTrilingual } from "@/store/useLanguageStore";

// ─── Toggle Switch Component ──────────────────────────────────────────────────
function ToggleSwitch({
  enabled,
  locked,
  loading,
  onToggle,
}: {
  enabled: boolean;
  locked: boolean;
  loading?: boolean;
  onToggle: () => void;
}) {
  if (locked) {
    return (
      <div
        className="flex items-center gap-1 text-emerald-600 shrink-0"
        title="System Locked — cannot be disabled"
      >
        <Lock size={11} />
        <span className="text-[9px] font-black uppercase tracking-wider">LOCKED</span>
      </div>
    );
  }

  return (
    <div
      onClick={loading ? undefined : onToggle}
      className={`w-8 h-4 flex items-center p-0.5 transition-colors rounded-full shrink-0 ${
        loading
          ? "opacity-40 cursor-wait pointer-events-none bg-slate-300"
          : enabled
          ? "bg-app-success cursor-pointer"
          : "bg-slate-300 cursor-pointer"
      }`}
      title={enabled ? "Toggle OFF to disable from registration form" : "Toggle ON to enable"}
    >
      <div
        className={`w-3 h-3 bg-white rounded-full shadow-md transition-transform ${
          enabled ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </div>
  );
}

// ─── Core Field Card (Sections 1 & 2) ────────────────────────────────────────
function CoreFieldCard({
  field,
  loading,
  onToggle,
}: {
  field: CoreFieldDescriptor;
  loading: boolean;
  onToggle: () => void;
}) {
  const { t } = useTrilingual();
  const displayLabel = t(field.label, (field as any).label_am, (field as any).label_om);
  const displayDesc = field.desc ? t(field.desc, (field as any).desc_am, (field as any).desc_om) : undefined;

  return (
    <div
      className={`p-3 border-l-[3.5px] rounded-none shadow-xs flex items-center justify-between gap-3 select-none transition-colors ${
        field.locked
          ? "bg-emerald-50/70 border-l-emerald-500 border border-emerald-200"
          : "bg-slate-100 border-l-app-success border border-app-muted/30"
      }`}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11.5px] font-black text-app-dark block truncate">{displayLabel}</span>
          {field.locked && (
            <span className="text-[8px] font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-1 py-px uppercase tracking-wide">
              {t("SYSTEM LOCKED", "በሲስተም የተቆለፈ", "SIRNAAN KAN CUFAME")}
            </span>
          )}
        </div>
        {displayDesc && (
          <span className="text-[9.5px] text-app-muted block truncate">{displayDesc}</span>
        )}
        <span className="font-mono text-[8.5px] text-app-muted/70 block">{field.key}</span>
      </div>
      <ToggleSwitch enabled={field.enabled} locked={field.locked} loading={loading} onToggle={onToggle} />
    </div>
  );
}

// ─── Custom Dynamic Field Card (Sections 1.B & 2.B) ─────────────────────────
function CustomFieldCard({
  field,
  onEdit,
  onDelete,
  onDisable,
  disabling,
}: {
  field: CustomFieldDescriptor;
  onEdit: () => void;
  onDelete: () => void;
  onDisable: () => void;
  disabling: boolean;
}) {
  const { t } = useTrilingual();
  const displayLabel = t(field.label, (field as any).label_am, (field as any).label_om);

  return (
    <div className="p-3 bg-slate-100 border-l-[3.5px] border-l-app-accent border border-app-muted/30 rounded-none shadow-xs flex items-center justify-between gap-2 transition-colors">
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11.5px] font-black text-app-dark truncate">{displayLabel}</span>
          {field.is_required && (
            <span className="text-[8.5px] font-black text-app-accent bg-red-50 px-1 py-px border border-app-accent/30 uppercase">
              {t("REQ", "አስፈላጊ", "DIRQAMA")}
            </span>
          )}
          <span className="text-[8px] font-mono text-app-muted bg-slate-200 px-1 py-px uppercase">
            {field.field_type}
          </span>
        </div>
        <span className="font-mono text-[9.5px] text-app-muted block truncate">{field.key}</span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onEdit}
          className="p-1 text-app-dark hover:text-app-accent hover:bg-white transition-colors cursor-pointer"
          title="Edit Field Configuration"
        >
          <Pencil size={12} />
        </button>
        <button
          onClick={onDelete}
          className="p-1 text-app-muted hover:text-app-accent hover:bg-white transition-colors cursor-pointer"
          title="Delete Field Permanently"
        >
          <Trash2 size={12} />
        </button>
        <ToggleSwitch enabled={true} locked={false} loading={disabling} onToggle={onDisable} />
      </div>
    </div>
  );
}

// ─── Global Catalog Field Card (Section 4.C) ─────────────────────────────────
function GlobalCatalogCard({
  field,
  attaching,
  onAttach,
}: {
  field: GlobalCatalogField;
  attaching: boolean;
  onAttach: () => void;
}) {
  const { t } = useTrilingual();
  const displayLabel = t(field.label, (field as any).label_am, (field as any).label_om);

  const tagColor =
    field.domain_relevance === "institutional"
      ? "bg-blue-50 text-blue-700 border-blue-200"
      : field.domain_relevance === "physical"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-slate-100 text-app-muted border-app-muted/30";

  return (
    <div
      onClick={!attaching ? onAttach : undefined}
      className="p-3 bg-white border border-app-muted/30 hover:border-app-success rounded-none shadow-2xs flex items-center justify-between gap-2 cursor-pointer select-none transition-all group"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <span className="text-[11.5px] font-black text-app-dark group-hover:text-app-success transition-colors block truncate">
          {displayLabel}
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono text-[9px] text-app-muted">{field.key}</span>
          <span className={`text-[8px] font-black border px-1 py-px uppercase ${tagColor}`}>
            {field.domain_relevance}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {attaching && (
          <span className="text-[8.5px] font-mono font-bold text-app-success animate-pulse uppercase">
            {t("Adding...", "በማከል ላይ...", "Dabalaa jira...")}
          </span>
        )}
        <div className="w-8 h-4 bg-slate-300 group-hover:bg-emerald-400 flex items-center p-0.5 transition-colors rounded-full">
          <div className="w-3 h-3 bg-white rounded-full shadow-md" />
        </div>
      </div>
    </div>
  );
}

// ─── Disabled Field Pill (Section 4.A) ───────────────────────────────────────
function DisabledFieldPill({
  field,
  loading,
  onEnable,
}: {
  field: CoreFieldDescriptor;
  loading: boolean;
  onEnable: () => void;
}) {
  const { t } = useTrilingual();
  const displayLabel = t(field.label, (field as any).label_am, (field as any).label_om);

  return (
    <div
      onClick={!loading ? onEnable : undefined}
      className="p-3 bg-slate-50 border border-slate-200 hover:border-app-success rounded-none flex items-center justify-between gap-2 cursor-pointer select-none transition-all group opacity-75 hover:opacity-100"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <span className="text-[11.5px] font-black text-app-dark group-hover:text-app-success transition-colors block truncate">
          {displayLabel}
        </span>
        <span className="font-mono text-[9px] text-app-muted block">{field.key}</span>
      </div>
      <div className="w-8 h-4 bg-slate-200 group-hover:bg-emerald-400 flex items-center p-0.5 transition-colors rounded-full shrink-0">
        <div className="w-3 h-3 bg-white rounded-full shadow-md" />
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SubtypeSchemaPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTrilingual();
  const typeId = id ? Number(id) : undefined;

  const { data: types = [], isLoading: loadingTypes } = usePropertyTypes();
  const { data: fields = [], refetch, isLoading: loadingFields } = usePropertyTypeFields(typeId);

  // ── New DB-backed full schema hook (replaces all localStorage state) ────────
  const {
    data: schema,
    isLoading: loadingSchema,
    refetch: refetchSchema,
  } = usePropertyTypeFullSchema(typeId);

  const updateSchemaConfigMut = useUpdateSchemaConfig();
  const attachGlobalFieldMut = useAttachGlobalField();

  const targetType = useMemo(() => {
    if (!typeId) return null;
    return types.find((t) => t.id === typeId) || null;
  }, [types, typeId]);

  const createFieldMut = useCreatePropertyTypeField();
  const updateFieldMut = useUpdatePropertyTypeField();
  const deleteFieldMut = useDeletePropertyTypeField();

  const [activeTab, setActiveTab] = useState<"builder" | "preview">("builder");
  const [editingField, setEditingField] = useState<PropertyTypeFieldDef | null>(null);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [deleteTargetField, setDeleteTargetField] = useState<PropertyTypeFieldDef | null>(null);
  const [disablingFieldId, setDisablingFieldId] = useState<number | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [attachingFieldCode, setAttachingFieldCode] = useState<string | null>(null);
  const [globalCatalogFilter, setGlobalCatalogFilter] = useState<"all" | "physical" | "institutional" | "universal">("all");

  // ─── Toggle a core field via API (DB-persisted) ──────────────────────────
  const handleToggleCoreField = async (
    section: "physical_specs" | "stakeholder_identity",
    key: string,
    currentEnabled: boolean
  ) => {
    if (!typeId) return;
    setTogglingKey(`${section}.${key}`);
    try {
      await updateSchemaConfigMut.mutateAsync({
        typeId,
        payload: { section, key, enabled: !currentEnabled },
      });
      toast.success(`Field "${key}" ${!currentEnabled ? "enabled" : "disabled"}`);
      await refetchSchema();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to update field configuration";
      toast.error(msg);
    } finally {
      setTogglingKey(null);
    }
  };

  // ─── Attach a global catalog field to this subtype ───────────────────────
  const handleAttachGlobalField = async (fieldCode: string) => {
    if (!typeId) return;
    setAttachingFieldCode(fieldCode);
    try {
      await attachGlobalFieldMut.mutateAsync({
        typeId,
        payload: { field_code: fieldCode, is_active: true },
      });
      toast.success(`Field '${fieldCode}' added to ${targetType?.name || "schema"}`);
      await Promise.all([refetch(), refetchSchema()]);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to attach field";
      toast.error(msg);
    } finally {
      setAttachingFieldCode(null);
    }
  };

  // ─── Enable a disabled custom field ─────────────────────────────────────
  const handleEnableDisabledCustomField = async (field: CustomFieldDescriptor) => {
    if (!typeId || !field.id) return;
    setDisablingFieldId(field.id);
    try {
      await updateFieldMut.mutateAsync({
        typeId,
        fieldId: field.id,
        payload: { is_active: true },
      });
      toast.success(`Re-enabled '${field.label}'`);
      await Promise.all([refetch(), refetchSchema()]);
    } catch {
      toast.error("Failed to re-enable field");
    } finally {
      setDisablingFieldId(null);
    }
  };

  // ─── Disable an active custom field ─────────────────────────────────────
  const handleDisableCustomField = async (field: PropertyTypeFieldDef) => {
    if (!typeId) return;
    setDisablingFieldId(field.id);
    try {
      await updateFieldMut.mutateAsync({
        typeId,
        fieldId: field.id,
        payload: { ...field, is_active: false },
      });
      toast.success(`Disabled '${field.label}'`);
      await Promise.all([refetch(), refetchSchema()]);
    } catch {
      toast.error("Failed to disable field");
    } finally {
      setDisablingFieldId(null);
    }
  };

  // ─── Modal handlers (edit / delete fields) ──────────────────────────────
  const handleOpenEditModal = (field: PropertyTypeFieldDef) => {
    if (!typeId) return;
    navigate(`/la/dashboard/configuration/property-types/${typeId}/fields/${field.id}/edit`);
  };

  const handleSaveField = async (payload: any) => {
    if (!typeId) return;
    try {
      if (editingField) {
        await updateFieldMut.mutateAsync({ typeId, fieldId: editingField.id, payload });
        toast.success("Field updated successfully");
      } else {
        await createFieldMut.mutateAsync({
          typeId,
          payload: { ...payload, sort_order: fields.length + 1 },
        });
        toast.success("Field added to schema");
      }
      setIsFieldModalOpen(false);
      setEditingField(null);
      await Promise.all([refetch(), refetchSchema()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save field");
    }
  };

  const handleDeleteField = async () => {
    if (!deleteTargetField || !typeId) return;
    try {
      await deleteFieldMut.mutateAsync({ typeId, fieldId: deleteTargetField.id });
      toast.success("Field removed from schema");
      setDeleteTargetField(null);
      await Promise.all([refetch(), refetchSchema()]);
    } catch {
      toast.error("Failed to remove field");
    }
  };

  // ─── Filtered global catalog ──────────────────────────────────────────────
  const filteredGlobalCatalog = useMemo(() => {
    if (!schema?.global_catalog) return [];
    if (globalCatalogFilter === "all") return schema.global_catalog;
    return schema.global_catalog.filter((f) => f.domain_relevance === globalCatalogFilter);
  }, [schema?.global_catalog, globalCatalogFilter]);

  // ─── Loading & error states ──────────────────────────────────────────────
  if (loadingTypes || loadingFields || loadingSchema) {
    return (
      <div className="flex items-center justify-center min-h-[400px] w-full">
        <OdaaLoader size="sm" message="Loading Field Schema..." />
      </div>
    );
  }

  if (!targetType) {
    return (
      <div className="text-center py-16 border border-dashed border-app-muted/40 p-8 space-y-3 bg-white">
        <SlidersHorizontal size={32} className="text-app-muted mx-auto mb-1" />
        <h3 className="text-[16px] font-black text-app-dark uppercase tracking-wide">
          Property Subtype Not Found
        </h3>
        <p className="text-[12px] text-app-muted max-w-md mx-auto">
          The requested property subtype schema could not be loaded or may have been deleted.
        </p>
        <button
          onClick={() => navigate("/la/dashboard/configuration?tab=property-types")}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-black text-white bg-app-success hover:bg-app-success-hover rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
        >
          <ChevronLeft size={14} /> Return to Property Types
        </button>
      </div>
    );
  }

  const isResidential = schema?.domain === "residential";

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash", onClick: () => navigate("/la/dashboard") },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "config", onClick: () => navigate("/la/dashboard/configuration") },
    { label: t("Property Types", "የይዞታ ዓይነቶች", "Gosa Qabeenyaa"), code: "types", onClick: () => navigate("/la/dashboard/configuration?tab=property-types") },
    { label: t(targetType.name, targetType.name_am ?? undefined, targetType.name_om ?? undefined), code: "target" },
    { label: t("Manage Fields & Intake Schema", "መስኮችን እና የስርዓት ስኪማ አስተዳድር", "Dirreewwanii fi Qindaa'ina Bulchi"), isLast: true },
  ];

  // Custom fields from the fields endpoint (for edit/delete operations)
  const activeCustomFields = fields.filter((f) => f.is_active !== false);
  const activeCustomPhysicalFields = activeCustomFields.filter(
    (f) => (f as any).target_group !== "stakeholder_profile"
  );
  const activeCustomStakeholderFields = activeCustomFields.filter(
    (f) => (f as any).target_group === "stakeholder_profile"
  );

  const localizedTypeName = t(targetType.name, targetType.name_am ?? undefined, targetType.name_om ?? undefined);

  return (
    <div className="w-full max-w-full space-y-4 text-app-dark">

      {/* ── 1. BREADCRUMB & ACTION BAR ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/la/dashboard/configuration?tab=property-types")}
            className="flex items-center gap-1 px-3 py-1 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <ChevronLeft size={13} /> {t("Back to Property Types", "ወደ ይዞታ ዓይነቶች ተመለስ", "Gara Gosa Qabeenyaatti Deebi'i")}
          </button>
          <Breadcrumb items={breadcrumbs} />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/la/dashboard/configuration/property-types/${typeId}/fields/new`)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Plus size={13} /> {t("Add Custom Field", "ብጁ መስክ አክል", "Dirree Dhuunfaa Dabali")}
          </button>
        </div>
      </div>

      {/* ── 2. HERO BANNER ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-3.5 overflow-hidden">
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[180px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="schema-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="schema-world-map-mask">
              <g fill="#ffffff">
                <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
                <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
                <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
                <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
                <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
                <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
              </g>
            </mask>
          </defs>
          <rect width="1000" height="400" fill="url(#schema-hex-dots)" mask="url(#schema-world-map-mask)" />
          <g className="text-app-accent" fill="currentColor" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[18px] font-black uppercase tracking-wider text-white font-display">
                {t("FIELD SCHEMA", "የመስክ ስኪማ", "QINDAA'INA DIRREE")} — {localizedTypeName}
              </h1>
              <span className="font-mono text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                {targetType.code}
              </span>
              <span className={`text-[10.5px] font-bold uppercase tracking-wider ${
                isResidential ? "text-emerald-300" : "text-blue-300"
              }`}>
                • {isResidential ? t("Residential Domain", "የመኖሪያ ዘርፍ", "Zoonii Jireenyaa") : t("Non-Residential Domain", "የንግድ/ተቋም ዘርፍ", "Zoonii Dhaabbataa")}
              </span>
            </div>
            <p className="text-[11.5px] text-app-light/90 mt-0.5">
              {t(
                `Configure cadastre, stakeholder identity, domain logic, and dynamic intake fields for ${targetType.name}. All toggles are persisted to the database.`,
                `ለ${localizedTypeName} የቦታ መመዘኛዎችን፣ የባለድርሻ መለያዎችን፣ የዘርፍ ደንቦችን እና ተለዋዋጭ መስኮችን ያዋቅሩ። ሁሉም ለውጦች በቀጥታ በዳታቤዝ ይቀመጣሉ።`,
                `Ulaagaalee lafaa, eenyummaa abbaa qabeenyaa fi dirreewwan dabalataa ${localizedTypeName} tiif qindeessaa. Qindaa'inni hundi battalumatti kuufama.`
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11.5px]">
            <Layers size={14} className="text-app-accent" />
            <span className="text-app-light/70">{t("CUSTOM FIELDS:", "ብጁ መስኮች፡", "DIRREEWWAN DHUUNFAA:")}</span>
            <span className="font-black text-white">{activeCustomFields.length}</span>
          </div>
        </div>
      </div>

      {/* ── 3. TABS ── */}
      <FolderTabs<"builder" | "preview">
        tabs={[
          {
            id: "builder",
            label: t("Schema Fields & Rules", "የስርዓት መስኮች እና ደንቦች", "Dirreewwanii fi Seera Qindaa'inaa"),
            count: activeCustomFields.length,
            icon: SlidersHorizontal,
          },
          {
            id: "preview",
            label: t("Live Form Simulator", "ቀጥታ ቅጽ ሞካሪ", "Foormii Qorannoo Kallattii"),
            icon: Eye,
          },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* ── 4. BUILDER TAB ── */}
      {activeTab === "builder" && (
        <div className="space-y-6">

          {/* ══ SECTION 1: PHYSICAL SPECIFICATIONS ══════════════════════════════ */}
          <div className="bg-white p-5 space-y-4 rounded-none shadow-xs border border-[#edf2f4]">
            <div className="flex items-center justify-between border-b border-[#edf2f4] pb-3 flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 size={16} className="text-app-dark shrink-0" />
                <div>
                  <h4 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                    {t("1. Universal Cadastre & Physical Specifications", "1. ዓለም አቀፍ የቦታ እና የግንባታ መመዘኛዎች", "1. Ulaagaalee Lafaa fi Caasaa Gamoo")}
                  </h4>
                  <p className="text-[11.5px] text-app-muted mt-0.5">
                    {t(
                      `Core parcel attributes applied to all property types regardless of domain. Toggles are saved to the database immediately.`,
                      `የይዞታው ዘርፍ ምንም ይሁን ምን ለሁሉም የይዞታ ዓይነቶች የሚተገበሩ ዋና መመዘኛዎች። ለውጦች ወዲያውኑ በዳታቤዝ ይቀመጣሉ።`,
                      `Ulaagaalee bu'uuraa gosa qabeenya hundaaf ta'an. Qindaa'inni battalumatti kuufama.`
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate(`/la/dashboard/configuration/property-types/${typeId}/fields/new?group=property_specs`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider shadow-xs transition-colors"
              >
                <Plus size={13} /> {t("Add Custom Physical Field", "ብጁ የግንባታ መስክ አክል", "Dirree Caasaa Dabalataa")}
              </button>
            </div>

            {/* 1.A: Core cadastre toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-app-dark tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-app-dark" /> {t("Core Cadastre Plot & Building Attributes", "ዋና የይዞታ ቦታ እና የህንፃ ባህሪያት", "Amaloota Bu'uuraa Lafaa fi Gamoo")}
                </span>
                <span className="text-[10px] text-app-muted font-mono uppercase">{t("DB-Persisted Toggles", "በዳታቤዝ የሚቀመጡ", "Kuufama DB")}</span>
              </div>

              {schema?.physical_specs && schema.physical_specs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {schema.physical_specs.map((field) => (
                    <CoreFieldCard
                      key={field.key}
                      field={field}
                      loading={togglingKey === `physical_specs.${field.key}`}
                      onToggle={() => handleToggleCoreField("physical_specs", field.key, field.enabled)}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] text-app-muted py-3 text-center">Loading physical spec fields...</p>
              )}
            </div>

            {/* 1.B: Custom dynamic physical fields */}
            <div className="space-y-2 pt-3 border-t border-[#edf2f4]">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-app-accent tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-app-accent" /> {t("Custom Dynamic Physical Fields", "ብጁ ተለዋዋጭ የግንባታ መስኮች", "Dirreewwan Caasaa Dhuunfaa")} ({activeCustomPhysicalFields.length})
                </span>
                <span className="text-[10px] text-app-muted font-mono uppercase">{t("Subtype-Specific Schema", "ለንዑስ ዓይነት የተወሰነ", "Qindaa'ina Addaa")}</span>
              </div>

              {activeCustomPhysicalFields.length === 0 ? (
                <div className="text-center py-5 border border-dashed border-app-muted/30 p-4 space-y-1.5 bg-slate-50">
                  <p className="text-[12px] font-black text-app-dark">{t("No Custom Physical Fields Configured", "ምንም ብጁ የግንባታ መስኮች አልተዋቀሩም", "Dirreen Caasaa Dhuunfaa Hin Qindeeffamne")}</p>
                  <p className="text-[11px] text-app-muted">
                    {t(
                      "Add subtype-specific fields like Student Capacity, Bed Count, Power Load, or Permit Number.",
                      "እንደ የተማሪዎች ብዛት፣ የአልጋ ቁጥር፣ የኃይል መጠን ወይም የፈቃድ ቁጥር ያሉ ብጁ መስኮችን ያክሉ።",
                      "Dirreewwan dhuunfaa kan akka baay'ina barattootaa, siree, humna ibsaa fi hayyama dabalataa qindeessaa."
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {activeCustomPhysicalFields.map((field) => (
                    <CustomFieldCard
                      key={field.id}
                      field={{ id: field.id, key: field.field_code, label: field.label, label_am: field.label_am, label_om: field.label_om, field_type: field.field_type, is_required: field.is_required, is_active: true }}
                      onEdit={() => handleOpenEditModal(field)}
                      onDelete={() => setDeleteTargetField(field)}
                      onDisable={() => handleDisableCustomField(field)}
                      disabling={disablingFieldId === field.id}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ══ SECTION 2: STAKEHOLDER IDENTITY ═════════════════════════════════ */}
          <div className="bg-white p-5 space-y-4 rounded-none shadow-xs border border-[#edf2f4]">
            <div className="flex items-center justify-between border-b border-[#edf2f4] pb-3 flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <User size={16} className="text-app-dark shrink-0" />
                <div>
                  <h4 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                    {isResidential
                      ? t("2. Universal Citizen Owner & Household Head Identity", "2. ዓለም አቀፍ የዜጋ ባለቤት እና የቤተሰብ ኃላፊ መለያ", "2. Eenyummaa Abbaa Qabeenyaa fi Abbaa Warraa")
                      : t("2. Universal Authorized Representative & Role Identity", "2. ዓለም አቀፍ ህጋዊ ወኪል እና የስራ ድርሻ መለያ", "2. Eenyummaa Bakka Bu'aa Seeraa fi Gahee Hojii")}
                  </h4>
                  <p className="text-[11.5px] text-app-muted mt-0.5">
                    {isResidential
                      ? t(
                          "Statutory civil identity intake fields for the property owner. Fields marked SYSTEM LOCKED pull automatically from National Fayda Digital ID.",
                          "የይዞታ ባለቤት ህጋዊ የሲቪል መለያ መስኮች። የስርዓት ቁልፍ ያላቸው መስኮች ከብሔራዊ የፋይዳ ዲጂታል መታወቂያ በቀጥታ ይወሰዳሉ።",
                          "Dirreewwan eenyummaa abbaa qabeenyaa. Dirreewwan cufaman waraqaa eenyummaa Fayda irraa ofumaan fudhatamu."
                        )
                      : t(
                          `Institutional representative identity fields for the authorized principal, manager, or director of ${targetType.name}.`,
                          `ለ${localizedTypeName} ህጋዊ ወኪል፣ ስራ አስኪያጅ ወይም ዳይሬክተር የተቋም ወኪል መለያ መስኮች።`,
                          `Dirreewwan eenyummaa bakka bu'aa dhaabbataa ${localizedTypeName} tiif.`
                        )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate(`/la/dashboard/configuration/property-types/${typeId}/fields/new?group=stakeholder_profile`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover rounded-none cursor-pointer uppercase tracking-wider shadow-xs transition-colors"
              >
                <Plus size={13} /> {t("Add Custom Stakeholder Field", "ብጁ የባለድርሻ መስክ አክል", "Dirree Abbaa Qabeenyaa Dabali")}
              </button>
            </div>

            {/* 2.A: Core stakeholder identity toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-app-dark tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-app-dark" /> {t("Statutory Legal Identity Attributes", "ህጋዊ የባለድርሻ መለያ ባህሪያት", "Amaloota Eenyummaa Seeraa")}
                </span>
                <span className="text-[10px] text-app-muted font-mono uppercase">{t("DB-Persisted Toggles", "በዳታቤዝ የሚቀመጡ", "Kuufama DB")}</span>
              </div>

              {schema?.stakeholder_identity && schema.stakeholder_identity.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {schema.stakeholder_identity.map((field) => (
                    <CoreFieldCard
                      key={field.key}
                      field={field}
                      loading={togglingKey === `stakeholder_identity.${field.key}`}
                      onToggle={() => handleToggleCoreField("stakeholder_identity", field.key, field.enabled)}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] text-app-muted py-3 text-center">{t("Loading stakeholder fields...", "የባለድርሻ መስኮች በመጫን ላይ...", "Dirreewwan fe'amaa jiru...")}</p>
              )}
            </div>

            {/* 2.B: Custom dynamic stakeholder fields */}
            {activeCustomStakeholderFields.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#edf2f4]">
                <span className="text-[10.5px] font-black uppercase text-app-success tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-app-success" /> {t("Custom Stakeholder Fields", "ብጁ የባለድርሻ መስኮች", "Dirreewwan Dhuunfaa Abbaa Qabeenyaa")} ({activeCustomStakeholderFields.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {activeCustomStakeholderFields.map((field) => (
                    <CustomFieldCard
                      key={field.id}
                      field={{ id: field.id, key: field.field_code, label: field.label, label_am: field.label_am, label_om: field.label_om, field_type: field.field_type, is_required: field.is_required, is_active: true }}
                      onEdit={() => handleOpenEditModal(field)}
                      onDelete={() => setDeleteTargetField(field)}
                      onDisable={() => handleDisableCustomField(field)}
                      disabling={disablingFieldId === field.id}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ══ SECTION 3: DOMAIN BUSINESS LOGIC ═══════════════════════════════ */}
          <div className="bg-white p-5 space-y-4 rounded-none shadow-xs border border-[#edf2f4]">
            <div className="flex items-center gap-2.5 border-b border-[#edf2f4] pb-3">
              <ShieldCheck size={16} className="text-app-dark shrink-0" />
              <div>
                <h4 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                  {t("3. Domain Business Logic — ", "3. የስርዓት ቢዝነስ ደንቦች — ", "3. Seera Hojii Zoonii — ")}
                  {t(schema?.domain_fields?.label || "", schema?.domain_fields?.label_am || undefined, schema?.domain_fields?.label_om || undefined)}
                </h4>
                <p className="text-[11.5px] text-app-muted mt-0.5">
                  {t(
                    `System-enforced fields driven by domain architecture. These cannot be toggled — they are always active for this domain.`,
                    `በዘርፉ መዋቅር የሚወሰኑ የስርዓት አስገዳጅ መስኮች። እነዚህን መቀያየር አይቻልም — ለዚህ ዘርፍ ምንጊዜም ንቁ ናቸው።`,
                    `Dirreewwan dirqamaa kan jijjiiramuu hin dandeenye — yeroo hunda kan hojjetan.`
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(schema?.domain_fields?.fields ?? []).map((field) => (
                <div
                  key={field.key}
                  className="p-3 bg-blue-50/60 border-l-[3.5px] border-l-blue-500 border border-blue-200 rounded-none flex items-center justify-between gap-3 select-none"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="text-[11.5px] font-black text-app-dark block truncate">
                      {t(field.label, field.label_am || undefined, field.label_om || undefined)}
                    </span>
                    {(field.desc || field.desc_am || field.desc_om) && (
                      <span className="text-[9.5px] text-app-muted block truncate">
                        {t(field.desc || "", field.desc_am || undefined, field.desc_om || undefined)}
                      </span>
                    )}
                    <span className="font-mono text-[8.5px] text-blue-600/70">{field.key}</span>
                  </div>
                  <div className="flex items-center gap-1 text-blue-600 shrink-0" title="System Enforced">
                    <Lock size={10} />
                    <span className="text-[8px] font-black uppercase tracking-wider">{t("SYSTEM", "ስርዓት", "SIRNA")}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ══ SECTION 4: GLOBAL CATALOG & DISABLED LIBRARY ═══════════════════ */}
          <div className="bg-white p-5 space-y-5 rounded-none shadow-xs border border-[#edf2f4]">
            <div className="flex items-center gap-2.5 border-b border-[#edf2f4] pb-3">
              <BookOpen size={16} className="text-app-dark shrink-0" />
              <div>
                <h4 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                  {t("4. Available Global Field Catalog & Disabled Library", "4. አለም አቀፍ የዳይናሚክ መስኮች ካታሎግ እና ቦዝነው የቆዩ መስኮች", "4. Kuusaa Dirreewwanii fi Dirreewwan Dhaabbatan")}
                </h4>
                <p className="text-[11.5px] text-app-muted mt-0.5">
                  {t(
                    "Re-enable disabled fields or attach reusable fields from other subtypes to this schema.",
                    "ቦዝነው የቆዩ መስኮችን መልሰው ያንቁ ወይም ከሌሎች የይዞታ ዓይነቶች ሊደገሙ የሚችሉ መስኮችን ያያይዙ።",
                    "Dirreewwan dhaabbatan deebisaa hojiitti galchaa ykn dirreewwan biroo irraa itti dabaladhaa."
                  )}
                </p>
              </div>
            </div>

            {/* 4.A: Disabled Core Fields */}
            {(schema?.disabled_core_fields?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black uppercase text-app-accent tracking-wider flex items-center gap-1.5">
                    <ToggleLeft size={13} /> {t("Disabled Physical & Stakeholder Core Fields", "ቦዝነው የቆዩ የግንባታ እና የባለድርሻ መስኮች", "Dirreewwan Caasaa fi Abbaa Qabeenyaa Dhaabbatan")} ({schema!.disabled_core_fields.length})
                  </span>
                  <span className="text-[9.5px] text-app-muted font-mono uppercase">{t("Click to Re-Enable → Saves to DB", "ለማንቃት ይጫኑ → በዳታቤዝ ይቀመጣል", "Hojii Jalqabsiisuuf Cuqqaasaa")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {schema!.disabled_core_fields.map((field) => {
                    const section: "physical_specs" | "stakeholder_identity" =
                      field.section ||
                      (schema!.physical_specs.some((p) => p.key === field.key)
                        ? "physical_specs"
                        : "stakeholder_identity");
                    return (
                      <DisabledFieldPill
                        key={field.key}
                        field={field}
                        loading={togglingKey === `${section}.${field.key}`}
                        onEnable={() => handleToggleCoreField(section, field.key, false)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4.B: Disabled Custom Fields */}
            {(schema?.disabled_custom_fields?.length ?? 0) > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#edf2f4]">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black uppercase text-app-success tracking-wider flex items-center gap-1.5">
                    <ToggleLeft size={13} /> {t("Disabled Custom Dynamic Fields", "ቦዝነው የቆዩ ብጁ መስኮች", "Dirreewwan Dhuunfaa Dhaabbatan")} ({schema!.disabled_custom_fields.length})
                  </span>
                  <span className="text-[9.5px] text-app-muted font-mono uppercase">{t("Click to Re-Enable", "ለማንቃት ይጫኑ", "Hojii Jalqabsiisuuf Cuqqaasaa")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {schema!.disabled_custom_fields.map((field) => (
                    <div
                      key={field.key}
                      onClick={() => handleEnableDisabledCustomField(field)}
                      className="p-3 bg-emerald-50/40 border border-emerald-200 hover:border-app-success rounded-none flex items-center justify-between gap-2 cursor-pointer select-none transition-all group opacity-75 hover:opacity-100"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="text-[11.5px] font-black text-app-dark group-hover:text-app-success transition-colors block truncate">
                          {t(field.label, field.label_am || undefined, field.label_om || undefined)}
                        </span>
                        <span className="font-mono text-[9px] text-app-muted block">{field.key}</span>
                      </div>
                      <div className="w-8 h-4 bg-slate-200 group-hover:bg-emerald-400 flex items-center p-0.5 transition-colors rounded-full shrink-0">
                        <div className="w-3 h-3 bg-white rounded-full shadow-md" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4.C: Global Reusable Catalog */}
            <div className="space-y-3 pt-2 border-t border-[#edf2f4]">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[10.5px] font-black uppercase text-app-dark tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-app-dark" /> {t("Global Reusable Dynamic Catalog", "ዓለም አቀፍ የጋራ ተለዋዋጭ መስኮች ካታሎግ", "Kuusaa Dirreewwan Dabalataa")} ({filteredGlobalCatalog.length})
                </span>
                <div className="flex items-center gap-1">
                  {(["all", "physical", "institutional", "universal"] as const).map((filter) => {
                    const filterLabels: Record<string, [string, string, string]> = {
                      all: ["All", "ሁሉንም", "Hunda"],
                      physical: ["Physical", "ግንባታ", "Caasaa"],
                      institutional: ["Institutional", "ተቋማዊ", "Dhaabbataa"],
                      universal: ["Universal", "አጠቃላይ", "Waliigalaa"],
                    };
                    const [enL, amL, omL] = filterLabels[filter] || [filter, filter, filter];
                    return (
                      <button
                        key={filter}
                        onClick={() => setGlobalCatalogFilter(filter)}
                        className={`px-2.5 py-1 text-[9.5px] font-black uppercase tracking-wider rounded-none transition-colors ${
                          globalCatalogFilter === filter
                            ? "bg-app-dark text-white"
                            : "bg-slate-100 text-app-muted hover:bg-slate-200"
                        }`}
                      >
                        {t(enL, amL, omL)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredGlobalCatalog.length === 0 ? (
                <div className="text-center py-5 border border-dashed border-app-muted/30 bg-slate-50">
                  <p className="text-[11.5px] font-black text-app-dark">{t("No Global Fields Available", "ምንም የሚገኙ የጋራ መስኮች የሉም", "Dirreen Dabalataa Hin Jiru")}</p>
                  <p className="text-[11px] text-app-muted mt-0.5">
                    {t(
                      "All reusable fields from other subtypes are already attached to this schema.",
                      "ከሌሎች የይዞታ ዓይነቶች የሚገኙ ሁሉም የጋራ መስኮች አስቀድመው በዚህ ስኪማ ውስጥ ተካተዋል።",
                      "Dirreewwan hundi kanaan dura itti dabalamaniiru."
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {filteredGlobalCatalog.map((gf) => (
                    <GlobalCatalogCard
                      key={gf.key}
                      field={gf}
                      attaching={attachingFieldCode === gf.key}
                      onAttach={() => handleAttachGlobalField(gf.key)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Empty state if all 3 sub-areas are empty */}
            {(schema?.disabled_core_fields?.length ?? 0) === 0 &&
              (schema?.disabled_custom_fields?.length ?? 0) === 0 &&
              (schema?.global_catalog?.length ?? 0) === 0 && (
                <div className="text-center py-6 border border-dashed border-app-muted/30 bg-slate-50">
                  <p className="text-[12px] font-black text-app-dark">{t("All Fields Active & Configured", "ሁሉም መስኮች ንቁ ሆነው ተዋቅረዋል", "Dirreewwan Hundi Hojii Irra Jiru")}</p>
                  <p className="text-[11px] text-app-muted mt-0.5">
                    {t(
                      "No disabled fields or global reusable fields available for this subtype.",
                      "ለዚህ የይዞታ ዓይነት ምንም ቦዝነው የቆዩ ወይም የሚገኙ የጋራ መስኮች የሉም።",
                      "Gosa qabeenya kanaaf dirreen dhaabbate hin jiru."
                    )}
                  </p>
                </div>
              )}
          </div>

        </div>
      )}

      {/* ── 5. LIVE FORM SIMULATOR TAB ── */}
      {activeTab === "preview" && (
        <div className="bg-white border border-app-muted/30 p-5 rounded-none shadow-xs">
          <LiveSchemaPreview
            fields={activeCustomFields}
            schema={schema}
            subtypeName={targetType.name}
          />
        </div>
      )}

      {/* ── MODALS ── */}
      <FieldEditorModal
        isOpen={isFieldModalOpen}
        onClose={() => { setIsFieldModalOpen(false); setEditingField(null); }}
        onSubmit={handleSaveField}
        isPending={createFieldMut.isPending || updateFieldMut.isPending}
        initialField={editingField}
        existingFields={fields}
      />

      {deleteTargetField && (
        <DeleteConfirmModal
          open={!!deleteTargetField}
          onCancel={() => setDeleteTargetField(null)}
          onConfirm={handleDeleteField}
          isPending={deleteFieldMut.isPending}
          resourceName={deleteTargetField.label}
          description={`Removing '${deleteTargetField.label}' (${deleteTargetField.field_code}) will permanently remove it from this subtype's registration schema.`}
        />
      )}

    </div>
  );
}
