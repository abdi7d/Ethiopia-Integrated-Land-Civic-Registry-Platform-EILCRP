import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2, Search, RefreshCcw, Eye, Trash2, Pencil, Plus,
  ChevronDown, ChevronLeft, X, Copy, FileText, UserCheck, QrCode, Compass, Users,
  MapPin, ArrowUpDown, Filter, ShieldCheck, Download, SlidersHorizontal, CheckCircle2, Layers, GitBranch, Tag, Lock,
} from "lucide-react";
import toast from "react-hot-toast";
import { useProperties, useDeleteProperty, useTransitionPropertyStatus } from "../../../../hooks/useProperties";
import { usePropertyCategories } from "../../../../hooks/usePropertyCategories";
import { useJurisdictions, useJurisdictionTree } from "../../../../hooks/useJurisdictions";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";
import { useTrilingual } from "@/store/useLanguageStore";
import HierarchyFilterModal from "@/components/common/HierarchyFilterModal";
import CategoryFilterModal from "@/components/common/CategoryFilterModal";
import PropertyQrModal from "../../Registry/PropertyQrModal";
import type { Property, PropertyStatus } from "../../../../api/properties";
import { TablePagination, ColumnToggleMenu } from "../../shared";
import type { ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import { DEFAULT_PER_PAGE } from "@/api/pagination";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import OdaaLoader from "@/components/common/OdaaLoader";
import PdfPreviewModal from "@/components/common/PdfPreviewModal";
import { createPortal } from "react-dom";

function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ── Property Action Menu ──────────────────────────────────────────────────────
function PropertyActionMenu({
  property,
  onNavigate,
  onOpenQr,
  onDelete,
  onApprove,
}: {
  property: Property;
  onNavigate: (path: string) => void;
  onOpenQr: () => void;
  onDelete: () => void;
  onApprove?: () => void;
}) {
  const { t } = useTrilingual();
  const [open, setOpen] = React.useState(false);
  const btnRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [coords, setCoords] = React.useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const calculatePosition = React.useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 224;
    const menuHeight = property.status === "draft" && onApprove ? 290 : 250;
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropUp = spaceBelow < menuHeight && rect.top > menuHeight;

    setCoords({
      top: dropUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - menuWidth),
    });
  }, [property.status, onApprove]);

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open) {
      calculatePosition();
    }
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
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        onClick={toggleOpen}
        className="flex items-center gap-1.5 px-2.5 h-7 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark border border-app-accent transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
      >
        <span>Actions</span>
        <ChevronDown size={11} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", top: coords.top, left: coords.left }}
            className="w-56 bg-white border border-app-dark/30 shadow-2xl z-[99999] rounded-none py-1 divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100"
          >
            <div className="py-1">
              <button
                onClick={() => { setOpen(false); onNavigate(`/la/dashboard/properties/${property.id}`); }}
                className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-dark hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Eye size={12} className="text-app-dark" /> {t("View Property Details", "የይዞታ ዝርዝር ተመልከት", "Bal'ina Qabeenyaa Ilaali")}
              </button>
              <button
                onClick={() => { setOpen(false); onNavigate(`/la/dashboard/properties/${property.id}/profile`); }}
                className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-accent hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Compass size={12} className="text-app-accent" /> {t("360° Cadastre Profile", "360° የካዳስተር ፕሮፋይል", "Piroofaayilii Kaadaastaraa 360°")}
              </button>
              <button
                onClick={() => { setOpen(false); onNavigate(`/la/dashboard/properties/${property.id}/register-resident`); }}
                className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-dark hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Users size={12} className="text-app-dark" /> {t("Register Resident", "ነዋሪ መዝግብ", "Jiraataa Galmeessi")}
              </button>
              <button
                onClick={() => { setOpen(false); onNavigate(`/la/dashboard/properties/${property.id}/edit`); }}
                className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-dark hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Pencil size={12} className="text-app-dark" /> {t("Edit Property Specs", "የይዞታ መረጃ አሻሽል", "Ibsa Qabeenyaa Gulaali")}
              </button>
              {property.status === "active" ? (
                <button
                  onClick={() => { setOpen(false); onOpenQr(); }}
                  className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-dark hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <QrCode size={12} className="text-app-dark" /> {t("View QR Token", "የQR ኮድ ተመልከት", "Koodii QR Ilaali")}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setOpen(false);
                    toast.error(t("QR Token is locked until property is verified and active", "ይዞታው ተረጋግጦ እስኪጸድቅ ድረስ የQR ኮድ ተቆልፏል", "Koodiin QR hanga qabeenyi mirkanaa'utti cufameera"));
                  }}
                  className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-muted hover:bg-slate-50 flex items-center gap-2 cursor-pointer opacity-70"
                  title={t("QR Token locked — Pending official verification", "QR ኮድ ተቆልፏል — ማረጋገጫ በመጠባበቅ ላይ", "Koodiin QR Cufameera")}
                >
                  <Lock size={12} className="text-amber-500" /> {t("QR Token (Locked)", "የQR ኮድ (የተቆለፈ)", "Koodii QR (Cufame)")}
                </button>
              )}
            </div>

            {property.status === "draft" && (
              <div className="py-1">
                <button
                  onClick={() => { setOpen(false); onNavigate(`/la/dashboard/verification?property_id=${property.id}`); }}
                  className="w-full text-left px-3 py-1.5 text-[11.5px] font-black text-app-success hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={12} className="text-app-success" /> {t("Go to Verification Desk", "ወደ ማረጋገጫ ገጽ ሂድ", "Gara Mirkaneessaatti Deemi")}
                </button>
              </div>
            )}

            <div className="py-1">
              <button
                onClick={() => { setOpen(false); onDelete(); }}
                className="w-full text-left px-3 py-1.5 text-[11.5px] font-bold text-app-accent hover:bg-red-50 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 size={12} /> {t("Delete Property", "ይዞታ ሰርዝ", "Qabeenya Haqaa")}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default function PropertyList() {
  const { t } = useTrilingual();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedSearch = useDebounce(searchInput, 300);

  const [selectedJurisdictionId, setSelectedJurisdictionId] = React.useState<number | undefined>(undefined);
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<number | undefined>(undefined);
  const [selectedTypeId, setSelectedTypeId] = React.useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = React.useState<string | undefined>(undefined);
  const [sortField, setSortField] = React.useState<"created_at" | "status" | "property_number" | "full_code">("created_at");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(DEFAULT_PER_PAGE);
  const [qrModalProperty, setQrModalProperty] = React.useState<Property | null>(null);

  // Dynamic Column Visibility state
  const [columnVisibility, setColumnVisibility] = React.useState<Record<string, boolean>>({
    upi: true,
    house_number: true,
    building_name: true,
    category: true,
    jurisdiction: true,
    status: true,
    action: true,
  });

  const [selectedPropertyIds, setSelectedPropertyIds] = React.useState<(number | string)[]>([]);
  const [isHierarchyModalOpen, setIsHierarchyModalOpen] = React.useState(false);
  const [selectedJurisdictionName, setSelectedJurisdictionName] = React.useState<string | undefined>(undefined);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = React.useState(false);
  const [selectedCategoryLabel, setSelectedCategoryLabel] = React.useState<string | undefined>(undefined);

  const { data: systemRoot } = useSystemRoot();
  // Fetch tree only when hierarchy modal is opened to keep initial page response instantaneous
  const { data: treeDataRes, isLoading: isTreeLoading } = useJurisdictionTree(systemRoot?.id, isHierarchyModalOpen && Boolean(systemRoot?.id));
  const { data: categories = [] } = usePropertyCategories();

  const treeNodes = React.useMemo(() => {
    if (!treeDataRes) return [];
    return Array.isArray(treeDataRes) ? treeDataRes : [(treeDataRes as any)];
  }, [treeDataRes]);

  const handleToggleSelectId = (id: number | string) => {
    setSelectedPropertyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (properties.length === 0) return;
    const pageIds = properties.map((p) => p.id);
    const allPageSelected = pageIds.every((id) => selectedPropertyIds.includes(id));
    if (allPageSelected) {
      setSelectedPropertyIds((prev) => prev.filter((id) => !pageIds.includes(id as number)));
    } else {
      setSelectedPropertyIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const propertyFilters = React.useMemo(() => ({
    search: debouncedSearch || undefined,
    jurisdiction_id: selectedJurisdictionId,
    category_id: selectedCategoryId,
    property_type_id: selectedTypeId,
    status: selectedStatus as PropertyStatus | undefined,
    sort: sortField,
    direction: sortDirection,
    page,
    per_page: perPage,
  }), [debouncedSearch, selectedJurisdictionId, selectedCategoryId, selectedTypeId, selectedStatus, sortField, sortDirection, page, perPage]);

  const { data: propertiesData, isLoading, refetch } = useProperties(propertyFilters);

  const deleteMut = useDeleteProperty();
  const transitionMut = useTransitionPropertyStatus();
  const [deleteTarget, setDeleteTarget] = React.useState<Property | null>(null);

  const properties = propertiesData?.data ?? [];
  const meta = propertiesData?.meta;

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
    selectedJurisdictionId ||
    selectedCategoryId ||
    selectedTypeId ||
    selectedStatus
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(t("Property deleted successfully", "ይዞታው በተሳካ ሁኔታ ተሰርዟል", "Qabeenyi milkaa'inaan haqameera"));
      setDeleteTarget(null);
      refetch();
    } catch {
      toast.error(t("Failed to delete property", "ይዞታውን መሰረዝ አልተሳካም", "Qabeenya haquun hin milkoofne"));
    }
  };

  const handleStatusChange = async (propertyId: number, newStatus: PropertyStatus) => {
    try {
      await transitionMut.mutateAsync({ id: propertyId, status: newStatus });
      toast.success(t(`Property status updated to ${newStatus.toUpperCase()}`, `የይዞታው ሁኔታ ወደ ${newStatus} ተቀይሯል`, `Haalli qabeenyaa gara ${newStatus}tti jijjiirameera`));
      refetch();
    } catch {
      toast.error(t("Failed to transition property status", "የይዞታውን ሁኔታ መቀየር አልተሳካም", "Haala qabeenyaa jijjiiruun hin milkoofne"));
    }
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSelectedJurisdictionId(undefined);
    setSelectedJurisdictionName(undefined);
    setSelectedCategoryId(undefined);
    setSelectedTypeId(undefined);
    setSelectedCategoryLabel(undefined);
    setSelectedStatus(undefined);
    setSortField("created_at");
    setSortDirection("desc");
    setPage(1);
  };

  // CSV Export function
  const handleExportCsv = () => {
    if (properties.length === 0) {
      toast.error(t("No property records available to export", "ምንም የሚወጣ የይዞታ መዝገብ የለም", "Galmeen qabeenyaa baasuuf hin jiru"));
      return;
    }
    const headers = ["ID", "UPI Code", "Building Name", "House Number", "Category", "Sub Type", "Terminal Unit", "Status"];
    const rows = properties.map((p) => {
      const catName = p.property_type?.category_name || p.property_type?.category?.name || p.category?.name || "";
      const typeName = p.property_type?.name || "";
      return [
        p.id,
        p.upi || p.full_code || `#PR-${p.id}`,
        `"${p.building_name || `Property #${p.id}`}"`,
        `"${p.house_number || ""}"`,
        `"${catName}"`,
        `"${typeName}"`,
        `"${p.jurisdiction_snapshot?.name || p.kebele?.name || p.woreda?.name || ""}"`,
        p.status || "active",
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `property_registry_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(t("Property registry exported as CSV", "የይዞታ መዝገብ በCSV ፋይል ወጥቷል", "Galmeen qabeenyaa CSVn baafameera"));
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Daashboordii"), code: "dash" },
    { label: t("Property Registry", "የይዞታ መዝገብ", "Galmee Qabeenyaa"), code: "registry" },
    { label: t("Properties Directory", "የይዞታዎች ማውጫ", "Baafata Qabeenyaa"), isLast: true },
  ];

  const allColumns: ColumnDef<Property>[] = [
    {
      id: "upi",
      header: t("UPI Code", "የUPI ኮድ", "Koodii UPI"),
      cell: (row) => {
        const upiVal = row.upi || row.full_code || `#PR-${row.id}`;
        return (
          <div className="flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(upiVal);
                toast.success(t("UPI copied to clipboard", "UPI ኮፒ ተደርጓል", "UPIn waraabbameera"));
              }}
              className="text-app-muted hover:text-app-accent p-0.5 cursor-pointer shrink-0"
              title={t("Copy UPI Code", "የUPI ኮድ ኮፒ አድርግ", "Koodii UPI Waraabi")}
            >
              <Copy size={11} />
            </button>
            <span className="font-mono text-[11.5px] font-bold text-app-dark">{upiVal}</span>
          </div>
        );
      },
    },
    {
      id: "house_number",
      header: t("House Number", "የቤት ቁጥር", "Lakkoofsa Manaa"),
      cell: (row) => {
        const houseNum = row.house_number || row.property_number_formatted || (row.property_number ? String(row.property_number).padStart(6, '0') : null);
        const formattedNum = houseNum ? `#${houseNum}` : "—";
        return (
          <div className="flex items-center gap-1.5">
            {houseNum && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigator.clipboard.writeText(formattedNum);
                  toast.success(t("House Number copied to clipboard", "የቤት ቁጥር ኮፒ ተደርጓል", "Lakkoofsi Manaa waraabbameera"));
                }}
                className="text-app-muted hover:text-app-accent p-0.5 cursor-pointer shrink-0"
                title={t("Copy House Number", "የቤት ቁጥር ኮፒ አድርግ", "Lakkoofsa Manaa Waraabi")}
              >
                <Copy size={11} />
              </button>
            )}
            <span className="font-mono font-black text-[12px] text-app-dark">
              {formattedNum}
            </span>
          </div>
        );
      },
    },
    {
      id: "category",
      header: t("Category → Sub-Type", "ምድብ → ንዑስ ዓይነት", "Ramaddii → Gosa Xiqqaa"),
      cell: (row) => {
        const catName = row.property_type?.category_name || row.property_type?.category?.name || row.category?.name;
        const typeName = row.property_type?.name;

        if (!catName && !typeName) return <span className="text-app-muted font-mono text-[11px]">—</span>;

        return (
          <span className="font-bold text-[12px] text-app-dark">
            {catName ? catName : ""} {catName && typeName ? "→" : ""} {typeName ? typeName : ""}
          </span>
        );
      },
    },
    {
      id: "jurisdiction",
      header: t("Jurisdiction & Terminal Unit", "አስተዳደር እና ተርሚናል ክፍል", "Aangoo fi Kutaa Xumuraa"),
      cell: (row) => {
        const jurCode = row.jurisdiction_snapshot?.code || row.full_code?.split('-')[0] || "JUR";
        const houseNum = row.house_number || row.property_number_formatted || (row.property_number ? String(row.property_number).padStart(6, '0') : "000001");
        const jName = row.jurisdiction_snapshot?.name || row.woreda?.name || row.kebele?.name || "Gelan City";

        return (
          <div>
            <p className="font-mono text-[11.5px] font-bold text-app-dark">
              {jurCode}-{houseNum}
            </p>
            <p className="text-[10.5px] text-app-muted font-medium">{jName}</p>
          </div>
        );
      },
    },
    {
      id: "status",
      header: t("Status", "ሁኔታ", "Haala"),
      cell: (row) => (
        <span className={`font-extrabold text-[11px] ${row.status === "active" ? "text-app-success font-bold" : "text-app-muted"}`}>
          {row.status ? row.status.toUpperCase() : "ACTIVE"}
        </span>
      ),
    },
    {
      id: "action",
      header: <span className="text-right block">{t("Actions", "ተግባራት", "Tarkaanfii")}</span>,
      className: "text-right",
      cell: (row) => (
        <PropertyActionMenu
          property={row}
          onNavigate={(path) => navigate(path)}
          onOpenQr={() => setQrModalProperty(row)}
          onDelete={() => setDeleteTarget(row)}
          onApprove={() => handleStatusChange(row.id, "active")}
        />
      ),
    },
  ];

  const columnToggleItems: ColumnToggleItem[] = [
    { id: "house_number", label: t("House Number", "የቤት ቁጥር", "Lakkoofsa Manaa"), visible: columnVisibility.house_number !== false, toggle: () => setColumnVisibility(v => ({ ...v, house_number: !v.house_number })) },
    { id: "category", label: t("Category & Sub-Type", "ምድብ እና ንዑስ ዓይነት", "Ramaddii fi Gosa Xiqqaa"), visible: columnVisibility.category !== false, toggle: () => setColumnVisibility(v => ({ ...v, category: !v.category })) },
    { id: "jurisdiction", label: t("Jurisdiction & Terminal Unit", "አስተዳደር እና ተርሚናል ክፍል", "Aangoo fi Kutaa Xumuraa"), visible: columnVisibility.jurisdiction !== false, toggle: () => setColumnVisibility(v => ({ ...v, jurisdiction: !v.jurisdiction })) },
    { id: "status", label: t("Status", "ሁኔታ", "Haala"), visible: columnVisibility.status !== false, toggle: () => setColumnVisibility(v => ({ ...v, status: !v.status })) },
  ];

  const visibleColumnsList = React.useMemo(() => {
    return allColumns.filter((col) => col.id === "upi" || col.id === "action" || columnVisibility[col.id as string] !== false);
  }, [allColumns, columnVisibility]);

  return (
    <div className="w-full max-w-full space-y-3">
      {/* Reusable Breadcrumb with Emerald Green Back Button & Right-Aligned Register Button */}
      <Breadcrumb
        items={breadcrumbs}
        onBack={() => navigate("/la/dashboard")}
        actionButton={
          <button
            type="button"
            onClick={() => navigate("/la/dashboard/properties/new")}
            className="flex items-center gap-1.5 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none cursor-pointer uppercase tracking-wider"
          >
            <Plus size={13} /> {t("Add Property", "+ ይዞታ መዝግብ", "+ Qabeenya Dabalii")}
          </button>
        }
      />

      {/* Thin Dark Navy Hero Banner with Architectural House Blueprint Watermark */}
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
            <pattern id="hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>

            <mask id="world-map-mask">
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

          <rect width="1000" height="400" fill="url(#hex-dots)" mask="url(#world-map-mask)" />

          <g fill="#C1121F" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
            <circle cx="576" cy="216" r="4.5" />
            <circle cx="590" cy="216" r="4.5" />
            <circle cx="583" cy="230" r="4.5" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[18px] font-black text-white uppercase tracking-tight">
              {t("Property & Cadastre Structure Registry", "የይዞታ እና ካዳስተር መዋቅር መዝገብ", "Galmee Caasaa Qabeenyaa fi Kaadaastaraa")}
            </h1>
            <p className="text-[11.5px] text-app-light/90 font-medium mt-0.5">
              {t(
                "Official land administration ledger for property cataloging, title deed assignment, and automated UPI cadastre verification.",
                "ለይዞታ ምዝገባ፣ የባለቤትነት ደብተር ምደባ እና አውቶማቲክ የUPI ካዳስተር ማረጋገጫ ይፋዊ የመሬት አስተዳደር መዝገብ።",
                "Galmee bulchiinsa lafaa seeraa galmee qabeenyaa, kenniinsa waraqaa ragaa fi mirkaneessa kaadaastaraa UPI."
              )}
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-white shrink-0">
            {meta?.total ?? properties.length} {t("Registered", "የተመዘገቡ", "Galmaa'an")}
          </span>
        </div>
      </div>

      {/* ── Table Filter Toolbar ── */}
      <div className="py-1 flex flex-wrap items-center justify-between gap-2">
        
        {/* Left Side: Search + Filters */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[160px] max-w-[260px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("Search UPI, building, house...", "በUPI፣ ህንጻ፣ የቤት ቁጥር ፈልግ...", "UPI, gamoo, lakk manaatiin barbaadi...")}
              className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none bg-white font-medium text-app-dark"
            />
          </div>

          {/* Hierarchy Filter Button (By Jurisdiction) */}
          <button
            type="button"
            onClick={() => setIsHierarchyModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-bold border transition-colors rounded-none cursor-pointer shrink-0 ${
              selectedJurisdictionId
                ? "bg-white text-app-accent border-app-accent"
                : "bg-white text-app-dark border-app-muted/30 hover:border-app-accent hover:bg-slate-50"
            }`}
            title={t("Open Hierarchy Selection Modal", "የስልጣን ክልል መምረጫ ክፈት", "Filannoo Aangoo Bani")}
          >
            <GitBranch size={13} className="text-app-accent" />
            <span>{selectedJurisdictionName ? `${t("Jurisdiction", "ስልጣን ክልል", "Aangoo")}: ${selectedJurisdictionName}` : t("By Jurisdiction", "በስልጣን ክልል", "Akka Aangootti")}</span>
          </button>

          {/* Category Hierarchy Filter Button (By Category) */}
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-bold border transition-colors rounded-none cursor-pointer shrink-0 ${
              selectedCategoryId || selectedTypeId
                ? "bg-white text-app-accent border-app-accent"
                : "bg-white text-app-dark border-app-muted/30 hover:border-app-accent hover:bg-slate-50"
            }`}
            title={t("Open Category & Subtype Hierarchy Selection Modal", "የምድብ መምረጫ ክፈት", "Filannoo Ramaddii Bani")}
          >
            <Tag size={13} className="text-app-accent" />
            <span>{selectedCategoryLabel ? `${t("Category", "ምድብ", "Ramaddii")}: ${selectedCategoryLabel}` : t("By Category", "በምድብ", "Akka Ramaddiitti")}</span>
          </button>

          <select
            value={selectedStatus || ""}
            onChange={(e) => {
              setSelectedStatus(e.target.value || undefined);
              setPage(1);
            }}
            className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none text-app-dark"
          >
            <option value="">{t("All Statuses", "ሁሉም ሁኔታዎች", "Haalota Hundaa")}</option>
            <option value="active">{t("Active", "ንቁ", "Hojirra")}</option>
            <option value="draft">{t("Draft", "ረቂቅ", "Waraqaa")}</option>
            <option value="pending">{t("Pending", "በመጠባበቅ ላይ", "Eeggataarra")}</option>
            <option value="under_review">{t("Under Review", "በግምገማ ላይ", "Gamaaggamaarra")}</option>
            <option value="suspended">{t("Suspended", "የታገደ", "Dhabame")}</option>
            <option value="transferred">{t("Transferred", "የተላለፈ", "Dabarfame")}</option>
            <option value="disputed">{t("Disputed", "አከራካሪ", "Falmii Qabu")}</option>
          </select>

          {(searchInput || selectedJurisdictionId || selectedCategoryId || selectedTypeId || selectedStatus) && (
            <button
              onClick={handleResetFilters}
              className="px-2 py-1 text-[11px] font-bold text-app-accent border border-app-accent/30 hover:bg-app-accent/10 rounded-none cursor-pointer shrink-0"
            >
              {t("Clear", "አጽዳ", "Qulqulleessi")}
            </button>
          )}
        </div>

        {/* Right Side: Import / Export + ColumnToggleMenu */}
        <div className="flex items-center gap-1.5 border-l border-app-muted/30 pl-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer"
          >
            {t("Import / Export", "አስገባ / አውጣ", "Galchi / Baasi")}
          </button>
          <ColumnToggleMenu columns={columnToggleItems} />
        </div>
      </div>

      {/* ── CADASTRE DATA TABLE DISPLAY ── */}
      {isLoading && !propertiesData ? (
        <div className="min-h-[60vh] w-full flex items-center justify-center bg-white border border-app-muted/30">
          <OdaaLoader size="lg" message={t("Loading Cadastre Properties...", "የይዞታ መዝገብ በመጫን ላይ...", "Qabeenyota Galmee Fe'aa Jira...")} />
        </div>
      ) : (
        <div className="bg-white border border-app-muted/30 rounded-none shadow-xs overflow-visible">
          <DataTable<Property>
            data={properties}
            columns={visibleColumnsList}
            getRowId={(row) => row.id}
            isLoading={isLoading && !propertiesData}
            showHeader={true}
            showCheckbox={true}
            selectedIds={selectedPropertyIds}
            onToggleSelectId={handleToggleSelectId}
            onToggleSelectAll={handleToggleSelectAll}
            emptyState={
              hasActiveFilters ? (
                <div className="py-14 px-6 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
                  <div className="w-16 h-16 mb-4 flex items-center justify-center bg-slate-100 border border-slate-300">
                    <Search size={28} className="text-app-muted" />
                  </div>
                  <h3 className="text-[15px] font-black text-app-dark uppercase tracking-wide">
                    {t("No Matching Properties Found", "ምንም የሚዛመድ ይዞታ አልተገኘም", "Qabeenyi Walsimu Hin Argamne")}
                  </h3>
                  <p className="text-[12px] text-app-muted mt-1.5 leading-relaxed font-medium">
                    {t(
                      "No properties match your active search or filter criteria. Try searching with a different UPI, building name, or clearing the selected filters.",
                      "ከተመረጡት ማጣሪያዎች ወይም የፍለጋ ቃል ጋር የሚዛመድ ይዞታ የለም። እባክዎ ማጣሪያዎችን ያጽዱ ወይም የተለየ ቃል ይፈልጉ።",
                      "Qabeenyi ulaagaa barbaacha keessaniin walsimu hin jiru. Maaloo calaltuuwwan qulqulleessaa ykn jecha biraatiin barbaadaa."
                    )}
                  </p>
                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white font-bold text-xs uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
                    >
                      {t("Clear All Filters", "ሁሉንም ማጣሪያዎች አጽዳ", "Calaltuu Hundaa Qulqulleessi")}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/la/dashboard/properties/new")}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-app-dark font-bold text-xs uppercase tracking-wider rounded-none cursor-pointer transition-colors border border-app-muted/30"
                    >
                      {t("+ Register New Property", "+ አዲስ ይዞታ መዝግብ", "+ Qabeenya Haaraa Galmeessi")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
                  {/* Architectural Isometric Cadastral Blueprint Illustration */}
                  <div className="relative w-44 h-32 mb-4 flex items-center justify-center">
                    <svg className="w-full h-full text-app-dark overflow-visible" viewBox="0 0 240 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                      {/* Grid Ground Plane */}
                      <g opacity="0.4">
                        <line x1="20" y1="80" x2="120" y2="135" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="60" y1="60" x2="160" y2="115" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="100" y1="40" x2="200" y2="95" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="40" y1="90" x2="140" y2="35" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="80" y1="110" x2="180" y2="55" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="120" y1="130" x2="220" y2="75" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                      </g>

                      {/* Cadastral Parcel Polygon Area */}
                      <polygon
                        points="60,95 140,55 200,85 120,130"
                        fill="#003049"
                        fillOpacity="0.06"
                        stroke="#003049"
                        strokeWidth="1.5"
                        strokeDasharray="4 2"
                      />

                      {/* Boundary Corner Markers */}
                      <circle cx="60" cy="95" r="3" fill="#ffffff" stroke="#003049" strokeWidth="1.5" />
                      <circle cx="140" cy="55" r="3" fill="#ffffff" stroke="#003049" strokeWidth="1.5" />
                      <circle cx="200" cy="85" r="3" fill="#ffffff" stroke="#003049" strokeWidth="1.5" />
                      <circle cx="120" cy="130" r="3" fill="#ffffff" stroke="#003049" strokeWidth="1.5" />

                      {/* 3D Isometric Building Blueprint */}
                      {/* Left Wall */}
                      <polygon points="100,105 100,70 125,58 125,92" fill="#e2e8f0" stroke="#003049" strokeWidth="1.5" />
                      {/* Right Wall */}
                      <polygon points="125,92 125,58 160,75 160,110" fill="#cbd5e1" stroke="#003049" strokeWidth="1.5" />
                      {/* Roof Peak / Top Surface */}
                      <polygon points="100,70 125,42 160,58 135,85" fill="#003049" stroke="#003049" strokeWidth="1.5" />
                      <polygon points="100,70 125,42 125,58" fill="#669BBC" stroke="#003049" strokeWidth="1.2" />
                      <polygon points="125,42 160,58 160,75 125,58" fill="#003049" stroke="#003049" strokeWidth="1.2" />

                      {/* Building Windows & Door */}
                      <polygon points="106,82 106,75 116,70 116,77" fill="#38bdf8" fillOpacity="0.8" stroke="#003049" strokeWidth="0.8" />
                      <polygon points="135,84 135,76 148,82 148,90" fill="#38bdf8" fillOpacity="0.8" stroke="#003049" strokeWidth="0.8" />
                      <polygon points="112,100 112,88 120,84 120,95" fill="#C1121F" stroke="#003049" strokeWidth="1" />

                      {/* Cadastre Location Pin Marker with Pulse Ring */}
                      <ellipse cx="125" cy="40" rx="14" ry="7" fill="#C1121F" fillOpacity="0.15" />
                      <path d="M125,12 C120,12 116,16 116,21 C116,28 125,38 125,38 C125,38 134,28 134,21 C134,16 130,12 125,12 Z" fill="#C1121F" stroke="#ffffff" strokeWidth="1.5" />
                      <circle cx="125" cy="21" r="3" fill="#ffffff" />

                      {/* Dynamic Cadastre Hash Tag Badge */}
                      <g transform="translate(145, 18)">
                        <rect x="0" y="0" width="80" height="20" fill="#ffffff" stroke="#003049" strokeWidth="1.2" />
                        <rect x="0" y="0" width="4" height="20" fill="#C1121F" />
                        <text x="8" y="14" fill="#003049" fontFamily="monospace" fontSize="8.5" fontWeight="bold">UPI: P-000001</text>
                      </g>

                      {/* Compass Star Watermark */}
                      <g transform="translate(30, 25)" opacity="0.35">
                        <circle cx="12" cy="12" r="10" stroke="#003049" strokeWidth="1" strokeDasharray="2 2" />
                        <path d="M12,2 L14,10 L22,12 L14,14 L12,22 L10,14 L2,12 L10,10 Z" fill="#003049" />
                      </g>
                    </svg>
                  </div>

                  <h3 className="text-[15px] font-black text-app-dark uppercase tracking-tight">
                    {t("National Cadastre Property Registry is Empty", "የብሔራዊ ካዳስተር ይዞታ መዝገብ ባዶ ነው", "Galmeen Qabeenyaa Kaadaastara Biyyooleessaa Duwwaadha")}
                  </h3>

                  <div className="mt-3.5 flex flex-row items-center justify-center gap-2 flex-nowrap whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => navigate("/la/dashboard/properties/new")}
                      className="px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white font-bold text-[11px] uppercase tracking-wider rounded-none cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs shrink-0"
                    >
                      <Plus size={12} />
                      <span>{t("Register First Property", "የመጀመሪያውን ይዞታ አስመዝግብ", "Qabeenya Jalqabaa Galmeessi")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("/la/dashboard/master-map")}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-app-dark font-bold text-[11px] uppercase tracking-wider rounded-none cursor-pointer transition-colors border border-app-muted/30 flex items-center gap-1.5 shrink-0"
                    >
                      <Compass size={12} className="text-app-accent" />
                      <span>{t("Open Master Map 360", "ማስተር ካርታ 360 ክፈት", "Kaartaa Ol'aanaa Bani")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("/la/dashboard/terminals")}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 text-app-dark font-bold text-[11px] uppercase tracking-wider rounded-none cursor-pointer transition-colors border border-app-muted/30 flex items-center gap-1.5 shrink-0"
                    >
                      <Layers size={12} className="text-app-muted" />
                      <span>{t("View Terminal Units", "ተርሚናል ክፍሎች ተመልከት", "Kutaalee Xumuraa Ilaali")}</span>
                    </button>
                  </div>
                </div>
              )
            }
          />
          {meta && meta.total > 0 && (
            <div className="p-3 border-t border-slate-100 bg-slate-50">
              <TablePagination
                meta={meta}
                onPageChange={setPage}
                onPerPageChange={(pp) => {
                  setPerPage(pp as any);
                  setPage(1);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* ── OFFICIAL DOOR PLAQUE QR MODAL ── */}
      {qrModalProperty && (
        <PropertyQrModal
          isOpen={Boolean(qrModalProperty)}
          onClose={() => setQrModalProperty(null)}
          propertyId={qrModalProperty.id}
          fullCode={qrModalProperty.full_code || qrModalProperty.upi || String(qrModalProperty.id)}
          qrToken={qrModalProperty.qr_token || qrModalProperty.full_code}
          qrImageUrl={qrModalProperty.qr_image_path}
          categoryName={qrModalProperty.category?.name}
          propertyType={qrModalProperty.property_type?.name}
          fullAddress={qrModalProperty.building_name}
          status={qrModalProperty.status}
        />
      )}

      {/* ── HIERARCHY FILTER MODAL ── */}
      <HierarchyFilterModal
        isOpen={isHierarchyModalOpen}
        onClose={() => setIsHierarchyModalOpen(false)}
        selectedJurisdictionId={selectedJurisdictionId}
        onSelectJurisdiction={(id, name) => {
          setSelectedJurisdictionId(id);
          setSelectedJurisdictionName(name);
          setPage(1);
        }}
        treeData={treeNodes}
        isLoading={isTreeLoading}
      />

      {/* ── CATEGORY HIERARCHY FILTER MODAL ── */}
      <CategoryFilterModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        selectedCategoryId={selectedCategoryId}
        selectedTypeId={selectedTypeId}
        onSelectCategoryOrType={(catId, typeId, label) => {
          setSelectedCategoryId(catId);
          setSelectedTypeId(typeId);
          setSelectedCategoryLabel(label);
          setPage(1);
        }}
        categories={categories}
      />
    </div>
  );
}
