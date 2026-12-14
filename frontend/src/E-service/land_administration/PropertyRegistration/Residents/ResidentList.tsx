import * as React from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Users, Search, RefreshCcw, Eye, Trash2, Pencil, Plus,
  ChevronDown, X, ArrowUpDown, MapPin, Phone, IdCard,
  Briefcase, Calendar, User, Info, Camera, CheckCircle2,
  Clock, ShieldCheck, Home, Filter, Sparkles, ExternalLink,
  Layers, Lock, AlertCircle, Building2, ChevronRight, Globe,
} from "lucide-react";
import toast from "react-hot-toast";
import SlideOver from "../shared/SlideOver";
import { DeleteConfirmModal, TablePagination, ColumnToggleMenu } from "../../shared";
import type { ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import { residentApi, type Resident } from "../../../../api/residents";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import OdaaLoader from "@/components/common/OdaaLoader";
import { useTrilingual } from "@/store/useLanguageStore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// ── Debounce Hook ─────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ── Action Menu Component (React Portal Dropdown) ─────────────────────────────
function ResidentActionMenu({
  resident,
  onView,
  onEdit,
  onDelete,
  onNavigateProperty,
  onNavigateDigitalId,
}: {
  resident: Resident;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onNavigateProperty?: () => void;
  onNavigateDigitalId?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const { t } = useTrilingual();
  const btnRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [coords, setCoords] = React.useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const calculatePosition = React.useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 220;
    const menuHeight = 210;
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropUp = spaceBelow < menuHeight && rect.top > menuHeight;

    setCoords({
      top: dropUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - menuWidth),
    });
  }, []);

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open) calculatePosition();
    setOpen((v) => !v);
  };

  React.useEffect(() => {
    if (!open) return;
    const handleScrollOrResize = () => calculatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, calculatePosition]);

  return (
    <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        onClick={toggleOpen}
        className="flex items-center gap-1.5 px-2.5 h-6.5 text-[10px] font-black text-white bg-app-accent hover:bg-app-accent-dark border border-app-accent transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
      >
        <span>{t("Actions", "ድርጊቶች", "Tarkaanfii")}</span>
        <ChevronDown size={10} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", top: coords.top, left: coords.left }}
            className="w-56 bg-white border border-slate-300 shadow-2xl z-[99999] rounded-none py-1 divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100"
          >
            {/* 1. Core View & Profile */}
            <div className="py-1">
              <button
                onClick={() => { setOpen(false); onView(); }}
                className="w-full text-left px-3 py-1.5 text-[11px] font-bold text-app-dark hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Eye size={12} className="text-app-dark shrink-0" />
                <span className="truncate">{t("View Resident Profile", "የነዋሪውን መገለጫ ይመልከቱ", "Pirofaayilii Jiraataa Ilaalaa")}</span>
              </button>

              <button
                onClick={() => { setOpen(false); onEdit(); }}
                className="w-full text-left px-3 py-1.5 text-[11px] font-bold text-app-dark hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Pencil size={12} className="text-app-muted shrink-0" />
                <span className="truncate">{t("Edit Profile Data", "መረጃ አርትዕ", "Gulaalaa")}</span>
              </button>
            </div>

            {/* 2. Digital ID Actions */}
            {resident.digital_id && onNavigateDigitalId && (
              <div className="py-1">
                <button
                  onClick={() => { setOpen(false); onNavigateDigitalId(); }}
                  className="w-full text-left px-3 py-1.5 text-[11px] font-bold text-app-success hover:bg-emerald-50 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <IdCard size={12} className="text-app-success shrink-0" />
                  <span className="truncate">{t("View Digital ID Card", "ዲጂታል መታወቂያ ይመልከቱ", "Waraqaa Eenyummaa Dijitaalaa")}</span>
                </button>
              </div>
            )}

            {/* 3. Destructive Delete */}
            <div className="py-1">
              <button
                onClick={() => { setOpen(false); onDelete(); }}
                className="w-full text-left px-3 py-1.5 text-[11px] font-bold text-app-accent hover:bg-red-50 flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 size={12} className="text-app-accent shrink-0" />
                <span className="truncate">{t("Delete Record", "መዝገብ ሰርዝ", "Haqi")}</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

// ── Resident Detail Drawer Panel ──────────────────────────────────────────────
function ResidentDetailDrawer({
  resident,
  onClose,
  onEdit,
  onDelete,
  onNavigateProperty,
}: {
  resident: Resident;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onNavigateProperty?: () => void;
}) {
  return (
    <div className="flex flex-col h-full bg-white text-app-dark">
      {/* Drawer Header */}
      <div className="p-4 bg-[#12131a] text-white flex items-center justify-between border-b border-[#2b2d42]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-app-accent flex items-center justify-center text-white font-mono font-bold text-xs">
            {resident.first_name?.[0] || "R"}
          </div>
          <div>
            <h3 className="text-[13px] font-black uppercase tracking-wider">{resident.full_name}</h3>
            <p className="text-[10px] font-mono text-app-muted">
              ID: {resident.id_number || resident.digital_id || `RES-${resident.id}`}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-app-muted hover:text-white hover:bg-white/10 rounded-none cursor-pointer transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 no-scrollbar text-[11.5px]">
        {/* Status Pill Card */}
        <div className="p-3 bg-slate-100 border border-app-muted/30 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9.5px] font-black text-app-muted uppercase tracking-wider block">Digital Identity</span>
            <span className="font-mono font-bold text-app-dark">{resident.digital_id || "NOT ISSUED"}</span>
          </div>
          {resident.digital_id ? (
            <span className="text-app-success text-[11px] font-mono font-bold uppercase">
              Active ID
            </span>
          ) : (
            <span className="text-amber-700 text-[11px] font-mono font-bold uppercase">
              Pending ID
            </span>
          )}
        </div>

        {/* Identity Details */}
        <div className="space-y-2 border border-app-muted/30 p-4">
          <h4 className="text-[10.5px] font-black text-app-muted uppercase tracking-wider border-b border-[#edf2f4] pb-1 flex items-center gap-1.5">
            <User size={12} className="text-app-accent" /> Personal Profile
          </h4>
          <div className="grid grid-cols-2 gap-y-2.5 pt-1">
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Gender</span>
              <span className="font-bold text-app-dark capitalize">{resident.gender || "—"}</span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Date of Birth</span>
              <span className="font-bold text-app-dark">{resident.date_of_birth || "—"}</span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Nationality</span>
              <span className="font-bold text-app-dark">{resident.nationality || "Ethiopian"}</span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Marital Status</span>
              <span className="font-bold text-app-dark capitalize">{resident.marital_status || "—"}</span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Occupation</span>
              <span className="font-bold text-app-dark">{resident.occupation || "—"}</span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Phone Number</span>
              <span className="font-mono font-bold text-app-dark">{resident.phone_number || "—"}</span>
            </div>
            {(resident.kebele_id_number || (resident as any).external_kebele_id) && (
              <div>
                <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Kebele ID / Release Ref</span>
                <span className="font-mono font-bold text-app-dark">{resident.kebele_id_number || (resident as any).external_kebele_id}</span>
              </div>
            )}
            {(resident.previous_kebele_name || (resident as any).commuter_origin || (resident as any).commuter_origin_city) && (
              <div>
                <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Previous Kebele / Origin</span>
                <span className="font-bold text-app-dark">{resident.previous_kebele_name || (resident as any).commuter_origin || (resident as any).commuter_origin_city}</span>
              </div>
            )}
          </div>
        </div>

        {/* Linked Property Details */}
        <div className="space-y-2 border border-app-muted/30 p-4">
          <h4 className="text-[10.5px] font-black text-app-muted uppercase tracking-wider border-b border-[#edf2f4] pb-1 flex items-center gap-1.5">
            <Home size={12} className="text-app-accent" /> Linked Cadastral Residence
          </h4>
          <div className="space-y-2 pt-1">
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Property ID</span>
              <span className="font-mono font-black text-app-dark">
                {resident.property?.full_code || `Property #${resident.property_id}`}
              </span>
            </div>
            <div>
              <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">Tenancy Status</span>
              <span className="font-mono font-bold text-app-dark text-[11px] uppercase">
                {resident.tenancy_type || "Owner / Permanent"}
              </span>
            </div>
            {resident.property_id && onNavigateProperty && (
              <button
                onClick={onNavigateProperty}
                className="w-full mt-2 py-1.5 px-3 bg-app-dark hover:bg-app-dark/90 text-white text-[10.5px] font-black uppercase tracking-wider rounded-none cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
              >
                <Home size={12} /> Open Property Specification
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Drawer Footer Actions */}
      <div className="p-4 border-t border-app-muted/30 bg-slate-50 flex gap-2">
        <button
          onClick={onEdit}
          className="flex-1 py-2 px-3 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          <Pencil size={12} /> Edit Profile
        </button>
        <button
          onClick={onDelete}
          className="py-2 px-3 border border-app-accent text-app-accent hover:bg-red-50 text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer transition-colors"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────
export default function ResidentList() {
  const navigate = useNavigate();
  const { t } = useTrilingual();
  const queryClient = useQueryClient();

  // Selected & Modal State
  const [selectedResident, setSelectedResident] = React.useState<Resident | null>(null);
  const [detailDrawerOpen, setDetailDrawerOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Resident | null>(null);

  // Search & Pagination
  const [searchInput, setSearchInput] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [residencyCategory, setResidencyCategory] = React.useState<"all" | "resident" | "commuter">("all");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(15);

  // Sorting
  const [sortColumn, setSortColumn] = React.useState<string>("id");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");

  // Selection
  const [selectedIds, setSelectedIds] = React.useState<(number | string)[]>([]);

  // Column Visibility (Default hide phone and gender/dob per user specification)
  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    name: true,
    digital_id: true,
    fayda: true,
    gender_dob: false,
    phone: false,
    property: true,
    status: true,
    actions: true,
  });

  // TanStack Query: Cached fetching with instant back-navigation
  const {
    data: residentsResponse,
    isLoading: loading,
    isFetching,
    refetch: fetchResidents,
  } = useQuery({
    queryKey: ["residents", debouncedSearch, statusFilter, residencyCategory, page, perPage],
    queryFn: async () => {
      const res = await residentApi.getAll({
        search: debouncedSearch,
        status: statusFilter,
        residency_category: residencyCategory !== "all" ? residencyCategory : undefined,
        page,
        per_page: perPage,
      });
      return res;
    },
    refetchOnMount: "always",
    staleTime: 0,
  });

  const residents = residentsResponse?.data || [];
  const meta = residentsResponse?.meta || {
    current_page: page,
    last_page: 1,
    total: 0,
    per_page: perPage,
    from: 1,
    to: residents.length,
  };

  const openCreate = () => {
    navigate("/la/dashboard/residents/new");
  };

  const openEdit = (r: Resident) => {
    navigate(`/la/dashboard/residents/${r.id}/edit`);
  };

  const openView = (r: Resident) => {
    navigate(`/la/dashboard/residents/${r.id}`);
  };

  // TanStack Mutation for Delete
  const deleteMutation = useMutation({
    mutationFn: (targetId: number | string) => residentApi.delete(targetId),
    onSuccess: () => {
      toast.success("Resident removed from registry");
      queryClient.invalidateQueries({ queryKey: ["residents"] });
      if (selectedResident?.id === deleteTarget?.id) {
        setSelectedResident(null);
        setDetailDrawerOpen(false);
      }
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget?.id));
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error("Failed to delete resident");
    },
  });

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  };

  // Selection Helpers
  const toggleSelectOne = (id: number | string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === residents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(residents.map((r) => r.id));
    }
  };

  // Sort Handler
  const handleSortChange = (colId: string) => {
    if (sortColumn === colId) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(colId);
      setSortDir("asc");
    }
  };

  // Column Toggle Items
  const columnToggleItems: ColumnToggleItem[] = [
    { id: "name", label: t("Resident Name", "የነዋሪው ስም", "Maqaa Jiraataa"), visible: visibleColumns.name, toggle: () => setVisibleColumns((p) => ({ ...p, name: !p.name })) },
    { id: "digital_id", label: t("Digital Resident ID", "ዲጂታል መታወቂያ", "Waraqaa Dijitaalaa"), visible: visibleColumns.digital_id, toggle: () => setVisibleColumns((p) => ({ ...p, digital_id: !p.digital_id })) },
    { id: "fayda", label: t("Fayda / ID Number", "ፋይዳ / መታወቂያ", "Faayidaa / Eenyummaa"), visible: visibleColumns.fayda, toggle: () => setVisibleColumns((p) => ({ ...p, fayda: !p.fayda })) },
    { id: "gender_dob", label: t("Gender & Age", "ጾታ እና ዕድሜ", "Saala fi Umurii"), visible: visibleColumns.gender_dob, toggle: () => setVisibleColumns((p) => ({ ...p, gender_dob: !p.gender_dob })) },
    { id: "phone", label: t("Phone Number", "ስልክ ቁጥር", "Lakk. Bilbilaa"), visible: visibleColumns.phone, toggle: () => setVisibleColumns((p) => ({ ...p, phone: !p.phone })) },
    { id: "property", label: t("Linked Cadastre", "የተገናኘ ይዞታ", "Qabeenya Walqabate"), visible: visibleColumns.property, toggle: () => setVisibleColumns((p) => ({ ...p, property: !p.property })) },
    { id: "status", label: t("Verification Status", "ሁኔታ", "Haala Mirkaneessaa"), visible: visibleColumns.status, toggle: () => setVisibleColumns((p) => ({ ...p, status: !p.status })) },
  ];

  // Breadcrumb
  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Daashboordii"), code: "dash", onClick: () => navigate("/la/dashboard") },
    { label: t("Residency & IDs", "ነዋሪነት እና መታወቂያ", "Jiraattummaa fi Eenyummaa"), code: "residency" },
    { label: t("Residents Registry", "የነዋሪዎች መዝገብ", "Galmee Jiraattotaa"), code: "residents", isLast: true },
  ];

  // Table Columns Definition
  const columns: ColumnDef<Resident>[] = [
    {
      id: "name",
      header: t("Resident Name", "የነዋሪው ስም", "Maqaa Jiraataa"),
      sortable: true,
      visible: visibleColumns.name,
      cell: (r: any) => (
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-app-dark leading-snug truncate">{r.full_name}</p>
          <p className="text-[10px] text-app-muted truncate font-medium">
            {r.occupation || "Resident"} • <span className="capitalize">{r.tenancy_type || "Permanent"}</span>
            {r.additional_properties_count > 0 && (
              <span className="ml-2 font-mono font-bold text-app-accent">
                +{r.additional_properties_count} {t("More Properties", "ተጨማሪ ይዞታዎች", "Qabeenya Dabalataa")}
              </span>
            )}
          </p>
        </div>
      ),
    },
    {
      id: "digital_id",
      header: t("Digital Resident ID", "ዲጂታል ነዋሪ መታወቂያ", "Waraqaa Eenyummaa Dijitaalaa"),
      sortable: true,
      visible: visibleColumns.digital_id,
      cell: (r: any) => {
        if (r.is_commuter || r.residency_category === "commuter") {
          return (
            <span className="font-mono font-black text-[10.5px] text-sky-800 uppercase tracking-wide">
              COMMUTER · {r.commuter_origin || "External"}
            </span>
          );
        }
        return r.digital_id ? (
          <span className="font-mono font-bold text-[11px] text-app-dark">
            {r.digital_id}
          </span>
        ) : (r.status === "active" || r.status === "approved") ? (
          <span className="font-mono font-bold text-[10px] text-app-muted uppercase tracking-wide">
            —
          </span>
        ) : (
          <span className="font-mono font-bold text-[10px] text-amber-700 uppercase tracking-wide">
            {t("Pending ID", "በመጠባበቅ ላይ", "Eeggamaa")}
          </span>
        );
      },
    },
    {
      id: "fayda",
      header: t("Fayda / ID Number", "ፋይዳ / መታወቂያ ቁጥር", "Faayidaa / Lakk. Eenyummaa"),
      sortable: true,
      visible: visibleColumns.fayda,
      cell: (r) => (
        <span className="font-mono font-bold text-[11px] text-app-dark">
          {r.id_number || "—"}
        </span>
      ),
    },
    {
      id: "gender_dob",
      header: t("Gender / DOB", "ጾታ / የትውልድ ቀን", "Saala / Guyyaa Dhalootaa"),
      visible: visibleColumns.gender_dob,
      cell: (r) => {
        const cleanDob = r.date_of_birth ? r.date_of_birth.split("T")[0] : "—";
        return (
          <div className="text-[11px] leading-tight">
            <span className="font-bold text-app-dark capitalize">{r.gender || "—"}</span>
            <span className="text-app-muted text-[10px] block font-mono mt-0.5">{cleanDob}</span>
          </div>
        );
      },
    },
    {
      id: "phone",
      header: t("Phone Number", "ስልክ ቁጥር", "Lakk. Bilbilaa"),
      visible: visibleColumns.phone,
      cell: (r) => (
        <span className="font-mono text-[11px] font-bold text-app-dark">
          {r.phone_number || "—"}
        </span>
      ),
    },
    {
      id: "property",
      header: t("Linked Cadastre", "የተገናኘ ይዞታ", "Qabeenya Walqabate"),
      visible: visibleColumns.property,
      cell: (r: any) => {
        const propCode = r.property?.full_code || r.property_code || (r.property_id ? `Prop #${r.property_id}` : "—");
        const jurInfo = r.property?.jurisdiction_snapshot?.jurisdiction_name_at_registration || r.property?.jurisdiction_snapshot?.jurisdiction_code_at_registration;
        const addProps = r.additional_properties_count || 0;
        return (
          <div className="text-[11px] leading-tight">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono font-bold text-app-dark block truncate max-w-[280px]">
                {propCode}
              </span>
              {addProps > 0 && (
                <span className="font-mono font-black text-[9.5px] text-app-accent">
                  +{addProps} {t("PROPERTIES", "ይዞታዎች", "QABEENYAA")}
                </span>
              )}
            </div>
            {jurInfo && (
              <span className="text-[10px] text-app-muted font-semibold block mt-0.5">
                Unit: {jurInfo}
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "status",
      header: t("Verification Status", "የማረጋገጫ ሁኔታ", "Haala Mirkaneessaa"),
      sortable: true,
      visible: visibleColumns.status,
      cell: (r) => {
        const status = (r.status || "").toLowerCase();
        if (status === "active" || status === "approved") {
          return (
            <span className="font-mono font-bold text-[10.5px] text-app-success uppercase tracking-wide">
              {t("Active", "ንቁ", "Hojirra")}
            </span>
          );
        }
        if (status === "rejected") {
          return (
            <span className="font-mono font-bold text-[10.5px] text-app-accent uppercase tracking-wide">
              {t("Rejected", "ውድቅ", "Kufaa")}
            </span>
          );
        }
        return (
          <span className="font-mono font-bold text-[10.5px] text-amber-700 uppercase tracking-wide">
            {t("Pending", "በመጠባበቅ ላይ", "Eeggamaa")}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: t("Actions", "ድርጊቶች", "Tarkaanfii"),
      className: "w-28 text-right",
      headerClassName: "text-right",
      visible: visibleColumns.actions,
      cell: (r) => (
        <div className="flex items-center justify-end">
          <ResidentActionMenu
            resident={r}
            onView={() => openView(r)}
            onEdit={() => openEdit(r)}
            onDelete={() => setDeleteTarget(r)}
            onNavigateDigitalId={
              r.digital_id
                ? () => navigate(`/la/dashboard/digital-identities/${r.digital_id}`)
                : () => navigate("/la/dashboard/digital-identities")
            }
          />
        </div>
      ),
    },
  ];

  return (
    <div className="w-full max-w-full space-y-3 pb-8 text-[12px]">
      {/* ── 1. BREADCRUMB WITH REGISTER ACTION BUTTON ── */}
      <Breadcrumb
        items={breadcrumbs}
        actionButton={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark border border-app-accent transition-colors rounded-none cursor-pointer shadow-xs"
          >
            <Plus size={13} />
            <span>{t("Register Resident", "ነዋሪ መዝግብ", "Jiraataa Galmeessi")}</span>
          </button>
        }
      />

      {/* ── 2. THIN DARK NAVY HERO BANNER WITH DOTTED MATRIX WORLD MAP ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-3.5 overflow-hidden">
        {/* Technical Grid Pattern */}
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Dotted Vector World Map Watermark SVG */}
        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[180px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="res-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="res-world-map-mask">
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
          <rect width="1000" height="400" fill="url(#res-hex-dots)" mask="url(#res-world-map-mask)" />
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
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase bg-app-accent text-white rounded-none">
                {t("POPULATION & HOUSING", "የህዝብ እና ቤት", "Uummata fi Manneen")}
              </span>
              <span className="text-[11px] font-mono text-app-muted uppercase">
                {t("Gelan Municipal Cadastre", "የገላን ማዘጋጃ ቤት ካዳስተር", "Kaadaastara Magaalaa Gelan")}
              </span>
            </div>
            <h1 className="text-[18px] font-black uppercase tracking-wider text-white mt-0.5">
              {t("Residents & Citizens Registry", "የነዋሪዎች እና የዜጎች መዝገብ", "Galmee Jiraattotaa fi Lammiilee")}
            </h1>
            <p className="text-[11.5px] text-app-light mt-0.5">
              {t(
                "Official citizen resident profiles, household enrollments, and linked property tenancies",
                "ይፋዊ የዜጎች ነዋሪ መገለጫዎች፣ የቤተሰብ ምዝገባዎች እና የተገናኙ የይዞታ ይዞታዎች",
                "Pirofaayilii seeraa jiraattotaa, galmee maatii fi qabeenya walqabatee"
              )}
            </p>
          </div>
          <span className="text-[10.5px] font-mono font-bold bg-[#edf2f4]/10 text-white px-2.5 py-1 border border-white/20 shrink-0">
            {meta?.total ?? residents.length} {t("Registered", "የተመዘገቡ", "Galmaa'an")}
          </span>
        </div>
      </div>

      {/* ── 3. SEARCH & FILTER TOOLBAR (WITH STATUS DROPDOWN, NO CONTAINER BORDER) ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-0.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder={t(
                "Search by resident name, Fayda FIN, phone, or house code...",
                "በስም፣ በፋይዳ፣ በስልክ ወይም በይዞታ ኮድ ፈልግ...",
                "Maqaa, Faayidaa, Bilbila ykn Koodii manatiin barbaadaa..."
              )}
              className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[11.5px] outline-none focus:border-app-accent bg-white rounded-none text-app-dark"
            />
          </div>

          {/* Status Filter Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-app-muted/30 text-[11px] font-bold text-app-dark bg-white rounded-none outline-none focus:border-app-accent cursor-pointer"
          >
            <option value="all">{t("All Verification Statuses", "ሁሉም የማረጋገጫ ሁኔታዎች", "Haala Mirkaneessaa Hunda")}</option>
            <option value="active">{t("Verified & Active", "የተረጋገጠ እና ንቁ", "Kan Mirkanaa'e fi Hojirra Jiru")}</option>
            <option value="pending">{t("Pending Verification", "ማረጋገጫ በመጠባበቅ ላይ", "Mirkaneessa Eeggamaa Jiru")}</option>
            <option value="rejected">{t("Rejected", "ውድቅ የተደረገ", "Kufaa Kan Ta'e")}</option>
          </select>

          {/* Residency Category Dropdown */}
          <select
            value={residencyCategory}
            onChange={(e) => {
              setResidencyCategory(e.target.value as any);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-app-muted/30 text-[11px] font-bold text-app-dark bg-white rounded-none outline-none focus:border-app-accent cursor-pointer"
          >
            <option value="all">{t("All Residency Types", "ሁሉም የነዋሪነት አይነቶች", "Akaakuu Jiraattotaa Hunda")}</option>
            <option value="resident">{t("Local Residents Only", "የአካባቢው ነዋሪዎች ብቻ", "Jiraattota Qofa")}</option>
            <option value="commuter">{t("External Commuters & Diaspora", "ከውጭ የሚመጡ ተመላላሾች", "Imaltoota Alaa Qofa")}</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <ColumnToggleMenu columns={columnToggleItems} />

          <button
            onClick={() => fetchResidents()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10.5px] font-black uppercase tracking-wider text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer transition-colors"
            title="Refresh Table"
          >
            <RefreshCcw size={11} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── 4. REUSABLE DATA TABLE COMPONENT ── */}
      <div className="bg-white border border-app-muted/30 shadow-xs">
        {loading ? (
          <OdaaLoader size="lg" message={t("Loading Resident Registry...", "የነዋሪዎች መዝገብ በመጫን ላይ...", "Galmee Jiraattotaa Fidaa Jira...")} />
        ) : (
          <DataTable<Resident>
            data={residents}
            columns={columns}
            getRowId={(r) => r.id}
            selectedIds={selectedIds}
            onToggleSelectId={toggleSelectOne}
            onToggleSelectAll={toggleSelectAll}
            showCheckbox={true}
            showRowNumber={true}
            page={page}
            perPage={perPage}
            sortColumn={sortColumn}
            sortDir={sortDir}
            onSortChange={handleSortChange}
            onRowClick={(r) => openView(r)}
            selectedRowId={selectedResident?.id}
            pagination={
              <TablePagination
                meta={
                  meta || {
                    current_page: page,
                    last_page: Math.ceil(residents.length / perPage) || 1,
                    per_page: perPage,
                    total: residents.length,
                    from: (page - 1) * perPage + 1,
                    to: Math.min(page * perPage, residents.length),
                  }
                }
                onPageChange={(p) => setPage(p)}
                onPerPageChange={(pp) => {
                  setPerPage(pp);
                  setPage(1);
                }}
              />
            }
          />
        )}
      </div>

      {/* ── 5. RESIDENT DETAIL SLIDEOVER DRAWER ── */}
      {detailDrawerOpen && selectedResident && (
        <SlideOver
          isOpen={detailDrawerOpen}
          onClose={() => setDetailDrawerOpen(false)}
          title="Resident Cadastre Profile"
          width="md"
          offsetTop={40}
        >
          <ResidentDetailDrawer
            resident={selectedResident}
            onClose={() => setDetailDrawerOpen(false)}
            onEdit={() => {
              setDetailDrawerOpen(false);
              openEdit(selectedResident);
            }}
            onDelete={() => {
              setDetailDrawerOpen(false);
              setDeleteTarget(selectedResident);
            }}
            onNavigateProperty={
              selectedResident.property_id
                ? () => navigate(`/la/dashboard/properties/${selectedResident.property_id}`)
                : undefined
            }
          />
        </SlideOver>
      )}



      {/* ── 7. DELETE CONFIRMATION MODAL ── */}
      <DeleteConfirmModal
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        resourceName={deleteTarget?.full_name}
        description="This action will remove the citizen resident record from the active cadastre registry and record an audit log event."
      />
    </div>
  );
}
