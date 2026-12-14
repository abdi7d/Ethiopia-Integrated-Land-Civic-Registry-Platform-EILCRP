import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  useCrosscheckPending, 
  useVerificationPropertyDetail, 
  useApproveCrosscheck,
  useRejectCrosscheck 
} from '../../../../hooks/useVerification';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Building2, 
  IdCard, 
  X, 
  FileText, 
  Maximize2, 
  XCircle, 
  AlertTriangle,
  ExternalLink,
  Columns,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ApprovalSuccessModal from '../shared/ApprovalSuccessModal';
import { Breadcrumb, type BreadcrumbItem } from '@/components/common/Breadcrumb';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { VerificationSkeleton } from '@/components/common/PageSkeleton';
import { TablePagination, ColumnToggleMenu, type ColumnToggleItem } from '@/E-service/land_administration/shared';
import type { PaginationMeta } from '@/api/pagination';
import { useTrilingual } from '@/store/useLanguageStore';
import toast from 'react-hot-toast';

const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || "http://127.0.0.1:8000";

function resolveMediaUrl(path?: any): string {
  if (!path) return "";
  if (Array.isArray(path)) {
    if (path.length === 0) return "";
    path = path[0];
  }
  if (typeof path === "object" && path !== null) {
    path = path.path || path.url || path.file_path || "";
  }
  const trimmed = String(path).replace(/\\/g, "/").trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined" || trimmed === "[object Object]") return "";
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, "");
  if (clean.startsWith("storage/")) {
    return `${ASSET_BASE}/${clean}`;
  }
  return `${ASSET_BASE}/storage/${clean}`;
}

export type VerificationScenario = "all" | "on_site_resident" | "intra_city_resident" | "external_commuter";

export function getOwnerData(prop: any): Record<string, any> | null {
  if (!prop) return null;

  // 1. Check resident_requests / residentRequests
  const reqData = prop.resident_requests?.[0]?.request_data 
    || prop.residentRequests?.[0]?.request_data;
  if (reqData) {
    if (typeof reqData === 'object') return reqData;
    if (typeof reqData === 'string') {
      try { return JSON.parse(reqData); } catch {}
    }
  }

  // 2. Check draft_owners / draftOwners
  const draftData = prop.draft_owners?.[0]?.owner_data 
    || prop.draftOwners?.[0]?.owner_data;
  if (draftData) {
    if (typeof draftData === 'object') return draftData;
    if (typeof draftData === 'string') {
      try { return JSON.parse(draftData); } catch {}
    }
  }

  // 3. Check dynamic_data
  const dyn = prop.dynamic_data;
  if (dyn) {
    if (typeof dyn === 'object') return dyn;
    if (typeof dyn === 'string') {
      try { return JSON.parse(dyn); } catch {}
    }
  }

  return null;
}

export function getPropertyScenario(prop: any): "on_site_resident" | "intra_city_resident" | "external_commuter" {
  const data = getOwnerData(prop);
  if (!data) return "on_site_resident";

  if (data.residency_scenario === "intra_city_resident" || data.residency_scenario === "external_commuter" || data.residency_scenario === "on_site_resident") {
    return data.residency_scenario;
  }

  if (data.attached_resident_id && String(data.attached_resident_id).trim().length > 0) {
    return "intra_city_resident";
  }

  if (data.is_local_resident === "no" || data.is_local_resident === false || data.commuter_home_city || data.external_kebele_id) {
    return "external_commuter";
  }

  return "on_site_resident";
}

export default function VerificationDashboard() {
  const { t } = useTrilingual();
  const navigate = useNavigate();
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useCrosscheckPending();
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<number | null>(null);
  const [activeScenarioTab, setActiveScenarioTab] = React.useState<VerificationScenario>("all");
  const [activeStatusTab, setActiveStatusTab] = React.useState<"all" | "pending" | "verified">("all");
  const [searchTerm, setSearchTerm] = React.useState<string>("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [selectedIds, setSelectedIds] = React.useState<(number | string)[]>([]);
  const [page, setPage] = React.useState<number>(1);
  const [perPage, setPerPage] = React.useState<number>(15);
  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    code: true,
    scenario: true,
    type: true,
    owner: true,
    status: true,
    actions: true,
  });

  // Sort queue: Pending/Draft FIRST (latest first), Verified UNDERNEATH (latest verified first)
  const allProperties = React.useMemo(() => {
    const list = [...(queueData?.properties || [])];
    return list.sort((a: any, b: any) => {
      const isVerifiedA = a.is_verified || a.status === 'active' || a.verification_state === 'verified';
      const isVerifiedB = b.is_verified || b.status === 'active' || b.verification_state === 'verified';

      // 1. Pending items ALWAYS before verified items
      if (!isVerifiedA && isVerifiedB) return -1;
      if (isVerifiedA && !isVerifiedB) return 1;

      // 2. Within same group, sort latest first
      const dateA = new Date(a.verified_at || a.created_at || a.updated_at || 0).getTime() || Number(a.id);
      const dateB = new Date(b.verified_at || b.created_at || b.updated_at || 0).getTime() || Number(b.id);
      return dateB - dateA;
    });
  }, [queueData?.properties]);

  // Counts
  const pendingCount = React.useMemo(() => {
    return allProperties.filter((p: any) => !(p.is_verified || p.status === 'active' || p.verification_state === 'verified')).length;
  }, [allProperties]);

  const verifiedCount = React.useMemo(() => {
    return allProperties.filter((p: any) => p.is_verified || p.status === 'active' || p.verification_state === 'verified').length;
  }, [allProperties]);

  // Scenario counts
  const scenarioCounts = React.useMemo(() => {
    const s1 = allProperties.filter((p: any) => getPropertyScenario(p) === "on_site_resident").length;
    const s2 = allProperties.filter((p: any) => getPropertyScenario(p) === "intra_city_resident").length;
    const s3 = allProperties.filter((p: any) => getPropertyScenario(p) === "external_commuter").length;
    return { all: allProperties.length, s1, s2, s3 };
  }, [allProperties]);

  // Extract unique categories for filter
  const availableCategories = React.useMemo(() => {
    const set = new Set<string>();
    allProperties.forEach((p: any) => {
      const cat = p.property_type?.name || p.property_type?.category?.name;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [allProperties]);

  // Filtered properties based on active scenario, status, search, and category
  const filteredProperties = React.useMemo(() => {
    return allProperties.filter((p: any) => {
      const isVer = p.is_verified || p.status === 'active' || p.verification_state === 'verified';
      if (activeStatusTab === "pending" && isVer) return false;
      if (activeStatusTab === "verified" && !isVer) return false;
      if (activeScenarioTab !== "all" && getPropertyScenario(p) !== activeScenarioTab) return false;

      if (selectedCategory !== "all") {
        const cat = p.property_type?.name || p.property_type?.category?.name;
        if (cat !== selectedCategory) return false;
      }

      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const code = (p.full_code || `APP-${p.id}`).toLowerCase();
        const ownerData = getOwnerData(p);
        const ownerName = ownerData ? `${ownerData.first_name || ''} ${ownerData.middle_name || ''} ${ownerData.last_name || ''}`.toLowerCase() : '';
        const fayda = (ownerData?.fayda_fin || '').toLowerCase();
        const terminal = (p.jurisdiction_snapshot?.jurisdiction_name_at_registration || p.jurisdiction_snapshot?.jurisdiction_code_at_registration || '').toLowerCase();
        if (!code.includes(term) && !ownerName.includes(term) && !fayda.includes(term) && !terminal.includes(term)) {
          return false;
        }
      }

      return true;
    });
  }, [allProperties, activeScenarioTab, activeStatusTab, selectedCategory, searchTerm]);

  // Paginated slice
  const totalPages = Math.ceil(filteredProperties.length / perPage) || 1;
  const paginatedProperties = React.useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredProperties.slice(start, start + perPage);
  }, [filteredProperties, page, perPage]);

  // Reset page when filters change
  React.useEffect(() => {
    setPage(1);
  }, [activeScenarioTab, activeStatusTab, selectedCategory, searchTerm, perPage]);

  // Checkbox selection handlers
  const handleToggleSelectId = (id: number | string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const currentPageIds = paginatedProperties.map((p) => p.id);
    const allSelected = currentPageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !currentPageIds.includes(id as number)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    const exportData = filteredProperties.map((p: any) => {
      const ownerData = getOwnerData(p);
      const isVer = p.is_verified || p.status === 'active' || p.verification_state === 'verified';
      return {
        "Property Code": p.full_code || `APP-${p.id}`,
        "Category / Type": p.property_type?.name || "Residential",
        "Terminal Unit": p.jurisdiction_snapshot?.jurisdiction_name_at_registration || p.jurisdiction_snapshot?.jurisdiction_code_at_registration || "—",
        "Workflow Scenario": getPropertyScenario(p),
        "Owner Name": ownerData ? `${ownerData.first_name || ''} ${ownerData.middle_name || ''} ${ownerData.last_name || ''}`.trim() : "—",
        "Fayda FIN": ownerData?.fayda_fin || "—",
        "Phone": ownerData?.phone || "—",
        "Origin / Home City": ownerData?.commuter_home_city || ownerData?.attached_resident_id || "Gelan",
        "Verification Status": isVer ? "VERIFIED" : "PENDING",
        "Created Date": p.created_at ? new Date(p.created_at).toLocaleDateString("en-GB") : "—",
      };
    });

    if (exportData.length === 0) {
      toast.error(t("No records to export.", "የሚላክ መረጃ የለም።", "Wanti baafamu hin jiru."));
      return;
    }

    const headers = Object.keys(exportData[0]);
    const csvContent = [
      headers.join(","),
      ...exportData.map((row) =>
        headers.map((h) => `"${String((row as any)[h] || '').replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `verification_queue_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(t("Exported verification queue successfully.", "የማረጋገጫ መዝገብ በተሳካ ሁኔታ ተልኳል።", "Milkaa'inaan baafameera."));
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Daashboordii"), code: "dash", onClick: () => setSelectedPropertyId(null) },
    { label: t("Verifications", "ማረጋገጫዎች", "Mirkaneessitoota"), code: "verifications" },
    { 
      label: t("Residential Crosscheck Hub", "የመኖሪያ ይዞታ ማመሳከሪያ ማዕከል", "Wiirtuu Mirkaneessa Qabeenyaa"), 
      code: "queue", 
      onClick: selectedPropertyId ? () => setSelectedPropertyId(null) : undefined,
      isLast: !selectedPropertyId 
    },
    ...(selectedPropertyId ? [{ label: `${t("Property", "ይዞታ", "Qabeenya")} #${selectedPropertyId}`, code: "detail", isLast: true }] : [])
  ];

  // Table Columns Definition for Queue
  const allQueueColumns: ColumnDef<any>[] = [
    {
      id: "code",
      header: t("Property Cadastre Code", "የይዞታ ካዳስተር ኮድ", "Koodii Kaadaastara Qabeenyaa"),
      sortable: true,
      visible: visibleColumns.code,
      cell: (prop) => {
        const terminalName = prop.jurisdiction_snapshot?.jurisdiction_name_at_registration || prop.jurisdiction_snapshot?.jurisdiction_code_at_registration;
        return (
          <div className="min-w-0 text-left">
            <span className="font-mono font-black text-[12px] text-app-dark block truncate">
              {prop.full_code || `APP-${String(prop.id).padStart(6, '0')}`}
            </span>
            {terminalName && (
              <span className="text-[10px] text-app-muted font-semibold block mt-0.5">
                {t("Unit", "ክፍል", "Kutaa")}: {terminalName}
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "scenario",
      header: t("Verification Workflow", "የማረጋገጫ የስራ ሂደት", "Adeemsa Mirkaneessaa"),
      visible: visibleColumns.scenario,
      cell: (prop) => {
        const sc = getPropertyScenario(prop);
        const ownerData = getOwnerData(prop);
        if (sc === "intra_city_resident") {
          return (
            <div className="text-left">
              <span className="font-mono font-black text-[11px] text-emerald-700 uppercase block">
                {t("In-City Resident", "የከተማው ነዋሪ ", "Lammii Magaalaa")}
              </span>
              {ownerData?.attached_resident_id && (
                <span className="font-mono text-[9.5px] text-emerald-900 font-bold block mt-0.5">
                  ID: {ownerData.attached_resident_id}
                </span>
              )}
            </div>
          );
        }
        if (sc === "external_commuter") {
          return (
            <div className="text-left">
              <span className="font-mono font-black text-[11px] text-slate-700 uppercase block">
                {t("External Commuter", "የውጭ ባለይዞታ", "Abbaa Qabeenyaa Alaa")}
              </span>
            </div>
          );
        }
        return (
          <div className="text-left">
            <span className="font-mono font-black text-[11px] text-app-accent uppercase block">
              {t("On-Site New Resident", "አዲስ ነዋሪ", "Lammii Haaraa")}
            </span>
          </div>
        );
      },
    },
    {
      id: "type",
      header: t("Property Category", "የይዞታ ዓይነት", "Gosa Qabeenyaa"),
      visible: visibleColumns.type,
      cell: (prop) => (
        <span className="font-mono font-bold text-[11px] text-app-dark uppercase text-left block">
          {prop.property_type?.name || t("Residential Private House", "የግል መኖሪያ ቤት", "Mana Jireenyaa Dhuunfaa")}
        </span>
      ),
    },
    {
      id: "owner",
      header: t("Cadastre Owner (Survey)", "የተመዘገበ ባለይዞታ (ዳሰሳ)", "Abbaa Qabeenyaa Galmaa'e"),
      visible: visibleColumns.owner,
      cell: (prop) => {
        const ownerData = getOwnerData(prop);
        if (ownerData) {
          const name = `${ownerData.first_name || ''} ${ownerData.middle_name || ''} ${ownerData.last_name || ''}`.trim();
          return (
            <div className="min-w-0 text-left">
              <span className="text-[11.5px] font-bold text-app-dark block truncate">{name || "—"}</span>
              <span className="text-[10px] font-mono text-app-muted block">{ownerData.fayda_fin || t("No Fayda", "ፋይዳ የለም", "Fayda Hin Qabu")}</span>
            </div>
          );
        }
        return <span className="text-[11px] italic text-app-muted text-left block">{t("Drafted on site", "በቦታው የተመዘገበ", "Bakkeetti Galmaa'e")}</span>;
      },
    },
    {
      id: "status",
      header: t("Status & Telemetry", "ሁኔታ", "Haala"),
      visible: visibleColumns.status,
      cell: (prop) => {
        const isVerified = prop.is_verified || prop.status === 'active' || prop.verification_state === 'verified';
        if (isVerified) {
          return (
            <div className="text-left">
              <span className="font-mono font-black text-[11px] text-app-success uppercase tracking-wide inline-block">
                ● {t("VERIFIED & ISSUED", "የተረጋገጠ እና የጸደቀ", "MIRKANAA'EERA")}
              </span>
            </div>
          );
        }
        return (
          <div className="text-left">
            <span className="font-mono font-black text-[11px] text-amber-700 uppercase tracking-wide inline-block">
              ○ {t("PENDING REVIEW", "ግምገማ በመጠባበቅ ላይ", "EEGGATA")}
            </span>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: t("Actions", "ተግባራት", "Tarkaanfiiwwan"),
      className: "w-36 text-right",
      headerClassName: "text-right",
      visible: visibleColumns.actions,
      cell: (prop) => {
        const isVerified = prop.is_verified || prop.status === 'active' || prop.verification_state === 'verified';
        return (
          <div className="flex items-center justify-end">
            {isVerified ? (
              <button
                onClick={() => setSelectedPropertyId(prop.id)}
                className="px-3 py-1 bg-app-dark hover:bg-black text-white text-[10.5px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Eye size={12} />
                {t("View Detail", "ዝርዝር ይመልከቱ", "Ilaali")}
              </button>
            ) : (
              <button
                onClick={() => setSelectedPropertyId(prop.id)}
                className="px-3 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[10.5px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer shadow-xs"
              >
                {t("Review & Verify", "መርምር እና አረጋግጥ", "Qoradhu")}
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const activeColumns = allQueueColumns.filter((c) => c.visible !== false);

  return (
    <div className="w-full max-w-full space-y-3 pb-8 text-[12px]">
      {/* ── 1. BREADCRUMB ── */}
      <Breadcrumb 
        items={breadcrumbs} 
        onBack={selectedPropertyId ? () => setSelectedPropertyId(null) : undefined}
        canBack={Boolean(selectedPropertyId)}
      />

      {/* ── 2. HEADER BANNER ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-1">
        <div>
          <h1 className="text-[13px] font-black tracking-wider uppercase leading-none text-app-dark">
            {t("GOVERNMENT CROSSCHECK & VERIFICATION HUB", "የመንግስት ማረጋገጫ እና ቁጥጥር ማዕከል", "WIIRTUU MIRKANEESSA FI TO'ANNOO MOOTUMMAA")}
          </h1>
          <p className="text-[10px] text-app-muted mt-0.5">
            {t(
              "Verify drafted properties across all workflows: On-Site Crosscheck, In-City Resident Linkage, and External Ownership.",
              "ይዞታዎችን በሁሉም የስራ ሂደቶች ያረጋግጡ፡ የቦታው ላይ ማመሳከር፣ የከተማ ውስጥ ነዋሪ ትስስር እና የውጭ ባለቤትነት።",
              "Qabeenyota mirkaneessaa: Bakkeetti, Magaalaa keessatti fi Abbaa qabeenyaa alaa."
            )}
          </p>
        </div>

        {!selectedPropertyId && (
          <button 
            onClick={() => refetchQueue()} 
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10.5px] font-black uppercase tracking-wider text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer transition-colors"
          >
            <RefreshCw size={11} className={queueLoading ? "animate-spin" : ""} />
            <span>{t("Refresh Queue", "ረድፉን አድስ", "Tarricha Haaromsi")}</span>
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!selectedPropertyId ? (
          <motion.div
            key="queue"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            {/* ── 3. METRIC STATS ── */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div className="bg-white border border-app-muted/30 p-3 flex items-center gap-3 rounded-none shadow-xs">
                <div className="w-8 h-8 bg-slate-100 text-app-dark border border-app-muted/30 flex items-center justify-center shrink-0">
                  <Building2 size={16} />
                </div>
                <div>
                  <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">{t("Total Registered", "አጠቃላይ የተመዘገቡ", "Walii Gala Galmaa'e")}</p>
                  <p className="text-[16px] font-mono font-black text-app-dark leading-none mt-0.5">{allProperties.length}</p>
                </div>
              </div>

              <div className="bg-white border border-app-muted/30 p-3 flex items-center gap-3 rounded-none shadow-xs">
                <div className="w-8 h-8 bg-slate-100 text-app-accent border border-app-muted/30 flex items-center justify-center shrink-0">
                  <IdCard size={16} />
                </div>
                <div>
                  <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">{t("On-Site Crosscheck", "አዲስ ነዋሪ ማመሳከሪያ", "Bakkeetti")}</p>
                  <p className="text-[16px] font-mono font-black text-app-accent leading-none mt-0.5">{scenarioCounts.s1}</p>
                </div>
              </div>

              <div className="bg-white border border-app-muted/30 p-3 flex items-center gap-3 rounded-none shadow-xs">
                <div className="w-8 h-8 bg-slate-100 text-emerald-700 border border-slate-200 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <p className="text-[9.5px] font-black text-emerald-800 uppercase tracking-wider">{t("In-City Citizen Link", "የከተማ ነዋሪ ትስስር", "Lammii Magaalaa")}</p>
                  <p className="text-[16px] font-mono font-black text-emerald-700 leading-none mt-0.5">{scenarioCounts.s2}</p>
                </div>
              </div>

              <div className="bg-white border border-app-muted/30 p-3 flex items-center gap-3 rounded-none shadow-xs">
                <div className="w-8 h-8 bg-slate-100 text-slate-700 border border-app-muted/30 flex items-center justify-center shrink-0">
                  <ExternalLink size={16} />
                </div>
                <div>
                  <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">{t("External Ownership", "የውጭ ይዞታ", "Abbaa Qabeenyaa Alaa")}</p>
                  <p className="text-[16px] font-mono font-black text-app-dark leading-none mt-0.5">{scenarioCounts.s3}</p>
                </div>
              </div>
            </div>

            {/* ── 4. UNIFIED BORDERLESS FILTER TOOLBAR ── */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-1 select-none">
              {/* Left Side: Search + Status Filter Pills + Scenario Select + Category Select */}
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                {/* Search Input */}
                <div className="relative min-w-[220px] max-w-xs flex-1">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("Search by code, owner, FIN, location...", "በኮድ፣ በስም፣ በፋይዳ፣ በቦታ ይፈልጉ...", "Koodii, maqaa, FIN barbaadaa...")}
                    className="w-full pl-3 pr-8 py-1.5 text-[11.5px] border border-app-muted/40 bg-white rounded-none outline-none focus:border-app-dark text-app-dark placeholder:text-app-muted"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-dark cursor-pointer text-[11px]"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Status Filter Buttons */}
                <div className="flex items-center border border-app-muted/40 divide-x divide-app-muted/30 rounded-none bg-white">
                  <button
                    type="button"
                    onClick={() => setActiveStatusTab("all")}
                    className={`px-3 py-1 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                      activeStatusTab === "all"
                        ? "bg-app-dark text-white"
                        : "text-app-dark hover:bg-slate-100"
                    }`}
                  >
                    {t("All", "ሁሉም", "Hunda")} ({allProperties.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveStatusTab("pending")}
                    className={`px-3 py-1 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                      activeStatusTab === "pending"
                        ? "bg-amber-700 text-white"
                        : "text-amber-800 hover:bg-slate-100"
                    }`}
                  >
                    {t("Pending Review", "በመጠባበቅ ላይ", "Eeggata")} ({pendingCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveStatusTab("verified")}
                    className={`px-3 py-1 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                      activeStatusTab === "verified"
                        ? "bg-app-success text-white"
                        : "text-app-success hover:bg-slate-100"
                    }`}
                  >
                    {t("Approved & Verified", "የተረጋገጡ", "Mirkanaa'an")} ({verifiedCount})
                  </button>
                </div>

                {/* Scenario Dropdown */}
                <select
                  value={activeScenarioTab}
                  onChange={(e) => setActiveScenarioTab(e.target.value as VerificationScenario)}
                  className="py-1 px-2.5 text-[11px] font-bold border border-app-muted/40 bg-white text-app-dark rounded-none outline-none cursor-pointer"
                >
                  <option value="all">{t("All Scenarios", "ሁሉም የስራ ሂደቶች", "Adeemsa Hunda")}</option>
                  <option value="on_site_resident">{t("On-Site Resident", "የቦታው ላይ ነዋሪ", "Bakkeetti")}</option>
                  <option value="intra_city_resident">{t("In-City Resident Link", "የከተማ ነዋሪ ትስስር", "Lammii Magaalaa")}</option>
                  <option value="external_commuter">{t("External Commuter", "የውጭ ባለይዞታ", "Abbaa Qabeenyaa Alaa")}</option>
                </select>

                {/* Category Dropdown */}
                {availableCategories.length > 1 && (
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="py-1 px-2.5 text-[11px] font-bold border border-app-muted/40 bg-white text-app-dark rounded-none outline-none cursor-pointer"
                  >
                    <option value="all">{t("All Categories", "ሁሉም ምድቦች", "Ramaddii Hunda")}</option>
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Right Side: Column Toggler & Export CSV */}
              <div className="flex items-center gap-2 shrink-0 border-l border-app-muted/30 pl-3">
                {/* Standard Shared Column Toggle Menu */}
                <ColumnToggleMenu
                  columns={[
                    { id: "code", label: t("Property Cadastre Code", "የይዞታ ካዳስተር ኮድ", "Koodii Kaadaastara Qabeenyaa"), visible: visibleColumns.code, toggle: () => setVisibleColumns(v => ({ ...v, code: !v.code })) },
                    { id: "scenario", label: t("Verification Workflow", "የማረጋገጫ የስራ ሂደት", "Adeemsa Mirkaneessaa"), visible: visibleColumns.scenario, toggle: () => setVisibleColumns(v => ({ ...v, scenario: !v.scenario })) },
                    { id: "type", label: t("Property Category", "የይዞታ ዓይነት", "Gosa Qabeenyaa"), visible: visibleColumns.type, toggle: () => setVisibleColumns(v => ({ ...v, type: !v.type })) },
                    { id: "owner", label: t("Cadastre Owner (Survey)", "የተመዘገበ ባለይዞታ (ዳሰሳ)", "Abbaa Qabeenyaa Galmaa'e"), visible: visibleColumns.owner, toggle: () => setVisibleColumns(v => ({ ...v, owner: !v.owner })) },
                    { id: "status", label: t("Status & Telemetry", "ሁኔታ", "Haala"), visible: visibleColumns.status, toggle: () => setVisibleColumns(v => ({ ...v, status: !v.status })) },
                    { id: "actions", label: t("Actions", "ተግባራት", "Tarkaanfiiwwan"), visible: visibleColumns.actions, toggle: () => setVisibleColumns(v => ({ ...v, actions: !v.actions })) },
                  ]}
                />

                {/* Export CSV Button */}
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-colors rounded-none cursor-pointer shadow-xs"
                >
                  <FileText size={12} className="text-app-accent" />
                  <span>{t("Export CSV", "በCSV አውርድ", "CSV Baasi")}</span>
                </button>
              </div>
            </div>

            {/* Selection Banner */}
            {selectedIds.length > 0 && (
              <div className="flex items-center justify-between p-2 bg-slate-100 border border-slate-300 text-[11px] font-bold text-app-dark">
                <span>{selectedIds.length} {t("properties selected", "ይዞታዎች ተመርጠዋል", "filataman")}</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-app-accent hover:underline text-[10.5px] font-black uppercase cursor-pointer"
                >
                  {t("Clear Selection", "ምርጫን ሰርዝ", "Haqi")}
                </button>
              </div>
            )}

            {/* ── 5. QUEUE DATA TABLE (PAGINATED & LATEST FIRST) ── */}
            <div className="bg-white border border-[#8d99ae]/30 shadow-xs">
              <DataTable
                data={paginatedProperties}
                columns={activeColumns}
                getRowId={(p) => p.id}
                isLoading={queueLoading}
                showCheckbox={true}
                selectedIds={selectedIds}
                onToggleSelectId={handleToggleSelectId}
                onToggleSelectAll={handleToggleSelectAll}
                page={page}
                perPage={perPage}
                pagination={
                  <TablePagination
                    meta={{
                      current_page: page,
                      last_page: totalPages,
                      per_page: perPage,
                      total: filteredProperties.length,
                      from: filteredProperties.length > 0 ? (page - 1) * perPage + 1 : 0,
                      to: Math.min(page * perPage, filteredProperties.length),
                    }}
                    onPageChange={(newPage) => setPage(newPage)}
                    onPerPageChange={(newPerPage) => {
                      setPerPage(newPerPage);
                      setPage(1);
                    }}
                  />
                }
                emptyState={
                  <div className="py-12 text-center text-[#8d99ae] font-medium text-[11.5px]">
                    {t(
                      "No drafted properties found matching active search and filter criteria.",
                      "ከተመረጡት ማጣሪያዎች ጋር የሚዛመድ ረቂቅ ይዞታ አልተገኘም።",
                      "Qabeenyi barbaadame hin argamne."
                    )}
                  </div>
                }
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="detail"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <VerificationDetailView 
              propertyId={selectedPropertyId} 
              onBack={() => setSelectedPropertyId(null)} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ComparisonItem {
  title: string;
  leftLabel: string;
  leftUrl?: string;
  rightLabel: string;
  rightUrl?: string;
}

/**
 * Converts an unknown dynamic_data key to a human-readable label.
 * Known fields (total_area_sqm, floor_count, etc.) are never passed here because
 * they are already rendered individually via explicit <FieldRow> calls above.
 * This is only called for any remaining custom/admin-configured fields.
 */
function formatDynamicFieldLabel(key: string): string {
  return key
    .replace(/_sqm$/i, ' (m²)')
    .replace(/_etb$/i, ' (ETB)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDynamicFieldValue(val: any): string {
  if (val === true || val === 'true' || val === 'yes') return 'Yes';
  if (val === false || val === 'false' || val === 'no') return 'No';
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'number') return val.toLocaleString();
  return String(val);
}

function FieldRow({ 
  label, 
  value, 
  matchWith, 
  capitalize, 
  isMono 
}: { 
  label: string; 
  value?: string | null; 
  matchWith?: string | null; 
  capitalize?: boolean; 
  isMono?: boolean; 
}) {
  const displayValue = value && String(value).trim().length > 0 && String(value).trim() !== 'null' ? String(value) : '—';
  
  let matchStatus = null;
  if (matchWith !== undefined && value !== undefined && value !== null && matchWith !== null) {
    if (String(value).toLowerCase().trim() === String(matchWith).toLowerCase().trim() && String(value).trim() !== '' && String(value).trim() !== '—') {
      matchStatus = 'match';
    } else if (value && matchWith && String(value).trim() !== '' && String(matchWith).trim() !== '') {
      matchStatus = 'mismatch';
    }
  }

  return (
    <div className="grid grid-cols-12 items-center border-b border-slate-200 py-1.5 text-[11.5px] gap-2">
      <span className="col-span-4 text-[10px] font-bold text-app-muted uppercase tracking-wider text-left">
        {label}
      </span>
      <div className="col-span-8 flex items-center justify-between text-left">
        <span className={`font-bold text-app-dark text-left truncate ${capitalize ? 'capitalize' : ''} ${isMono ? 'font-mono' : ''}`}>
          {displayValue}
        </span>
        {matchStatus === 'match' && (
          <span className="font-mono font-bold text-[9.5px] text-emerald-700 uppercase shrink-0 ml-2">
            ✓ Match
          </span>
        )}
        {matchStatus === 'mismatch' && (
          <span className="font-mono font-bold text-[9.5px] text-app-accent-dark uppercase shrink-0 ml-2">
            ⚠ Mismatch
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * 1-Row Evidence Card: displays Left (Surveyor) & Right (Citizen) side by side
 * with a prominent "Zoom & Compare Side-by-Side" button.
 */
function EvidenceRowCard({
  item,
  onZoomSideBySide,
}: {
  item: ComparisonItem;
  onZoomSideBySide: () => void;
}) {
  const { t } = useTrilingual();
  const { title, leftLabel, leftUrl, rightLabel, rightUrl } = item;
  const hasLeft = Boolean(leftUrl && leftUrl.trim().length > 0);
  const hasRight = Boolean(rightUrl && rightUrl.trim().length > 0);

  const isLeftPdf = Boolean(leftUrl && leftUrl.toLowerCase().endsWith('.pdf'));
  const isRightPdf = Boolean(rightUrl && rightUrl.toLowerCase().endsWith('.pdf'));

  return (
    <div className="border border-app-muted/30 bg-slate-50 flex flex-col">
      {/* Row Header */}
      <div className="bg-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
        <h4 className="text-[11px] font-black text-app-dark uppercase tracking-wider">
          {title}
        </h4>
        
        <div className="flex items-center gap-2">
          {hasLeft && hasRight && (
            <button
              type="button"
              onClick={onZoomSideBySide}
              className="flex items-center gap-1 px-2 py-0.5 bg-app-dark hover:bg-black text-white text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Columns size={10} />
              <span>Compare Side-by-Side</span>
            </button>
          )}
        </div>
      </div>

      {/* Row Body: Left & Right Preview Containers */}
      <div className="p-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-44">
          {/* Left Preview Box (Surveyor Stage) */}
          <div className="border border-app-muted/20 bg-white flex flex-col items-center justify-center overflow-hidden relative group">
            {hasLeft ? (
              isLeftPdf ? (
                <div className="text-center p-3">
                  <FileText size={32} className="mx-auto mb-1 text-app-accent" />
                  <span className="text-[9.5px] font-bold text-app-dark block">PDF Document</span>
                  <a
                    href={leftUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 bg-app-dark text-white text-[8.5px] font-bold uppercase tracking-wider hover:bg-black"
                  >
                    <ExternalLink size={10} /> Open PDF
                  </a>
                </div>
              ) : (
                <>
                  <img
                    src={leftUrl}
                    alt={leftLabel}
                    className="max-w-full max-h-full object-contain p-1.5"
                  />
                  <button
                    type="button"
                    onClick={onZoomSideBySide}
                    className="absolute inset-0 bg-app-dark/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[9.5px] font-bold uppercase gap-1 cursor-pointer"
                  >
                    <Maximize2 size={12} />
                    <span>Zoom</span>
                  </button>
                </>
              )
            ) : (
              <div className="text-center p-2 text-app-muted">
                <FileText size={18} className="mx-auto mb-0.5 opacity-40" />
                <span className="text-[9px] font-bold uppercase tracking-wider block">No File Uploaded</span>
              </div>
            )}
            <div className="absolute top-0 left-0 right-0 bg-app-dark/90 py-0.5 px-2 text-center">
              <span className="text-white text-[8.5px] font-black uppercase tracking-wider">
                {leftLabel}
              </span>
            </div>
          </div>

          {/* Right Preview Box (Resident ID Stage) */}
          <div className="border border-app-muted/20 bg-white flex flex-col items-center justify-center overflow-hidden relative group">
            {hasRight ? (
              isRightPdf ? (
                <div className="text-center p-3">
                  <FileText size={32} className="mx-auto mb-1 text-app-accent" />
                  <span className="text-[9.5px] font-bold text-app-dark block">PDF Document</span>
                  <a
                    href={rightUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 bg-app-dark text-white text-[8.5px] font-bold uppercase tracking-wider hover:bg-black"
                  >
                    <ExternalLink size={10} /> Open PDF
                  </a>
                </div>
              ) : (
                <>
                  <img
                    src={rightUrl}
                    alt={rightLabel}
                    className="max-w-full max-h-full object-contain p-1.5"
                  />
                  <button
                    type="button"
                    onClick={onZoomSideBySide}
                    className="absolute inset-0 bg-app-dark/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[9.5px] font-bold uppercase gap-1 cursor-pointer"
                  >
                    <Maximize2 size={12} />
                    <span>Zoom</span>
                  </button>
                </>
              )
            ) : (
              <div className="text-center p-2 text-app-muted">
                <FileText size={18} className="mx-auto mb-0.5 opacity-40" />
                <span className="text-[9px] font-bold uppercase tracking-wider block">
                  {t("Pending Resident Registration", "የነዋሪ ምዝገባ በመጠባበቅ ላይ", "Galmee Jiraattotaa Eegaa")}
                </span>
              </div>
            )}
            <div className="absolute top-0 left-0 right-0 bg-app-dark/90 py-0.5 px-2 text-center">
              <span className="text-white text-[8.5px] font-black uppercase tracking-wider">
                {rightLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Dedicated Single Document Vault Card:
 * Used for Scenario 3 (External Holdings) and single-document inspection.
 */
function SingleDocumentVaultCard({
  title,
  subtitle,
  url,
  onZoom,
}: {
  title: string;
  subtitle?: string;
  url?: string | null;
  onZoom: () => void;
}) {
  const { t } = useTrilingual();
  const hasFile = Boolean(url && url.trim().length > 0);
  const isPdf = Boolean(url && url.toLowerCase().endsWith('.pdf'));

  return (
    <div className="border border-app-muted/30 bg-slate-50 flex flex-col">
      <div className="bg-slate-200 border-b border-slate-300 px-3 py-2 flex items-center justify-between">
        <div className="min-w-0 pr-2">
          <h4 className="text-[11px] font-black text-app-dark uppercase tracking-wider truncate">{title}</h4>
          {subtitle && <p className="text-[9.5px] text-app-muted truncate">{subtitle}</p>}
        </div>
        {hasFile ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase">
              {isPdf ? "PDF" : t("Image", "ምስል", "Suuraa")}
            </span>
            <button
              type="button"
              onClick={onZoom}
              className="flex items-center gap-1 px-2 py-0.5 bg-app-dark hover:bg-black text-white text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Maximize2 size={10} />
              <span>{t("Zoom", "አጉላ", "Guddisi")}</span>
            </button>
          </div>
        ) : (
          <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-500 border border-slate-200 uppercase shrink-0">
            {t("Not Uploaded", "አልተጫነም", "Hin Fe'amne")}
          </span>
        )}
      </div>

      <div className="p-3">
        <div className="h-44 border border-app-muted/20 bg-white flex flex-col items-center justify-center overflow-hidden relative group">
          {hasFile ? (
            isPdf ? (
              <div className="text-center p-4">
                <FileText size={34} className="mx-auto mb-1.5 text-app-accent" />
                <span className="text-[10px] font-bold text-app-dark block mb-2">{t("Legal Document (PDF)", "ህጋዊ ሰነድ (PDF)", "Sanada Seeraa (PDF)")}</span>
                <a
                  href={url!}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 bg-app-dark text-white text-[9.5px] font-bold uppercase tracking-wider hover:bg-black transition-colors"
                >
                  <ExternalLink size={11} /> {t("Open PDF", "ፒዲኤፉን ክፈት", "PDF Bani")}
                </a>
              </div>
            ) : (
              <>
                <img
                  src={url!}
                  alt={title}
                  className="max-w-full max-h-full object-contain p-2"
                />
                <button
                  type="button"
                  onClick={onZoom}
                  className="absolute inset-0 bg-app-dark/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10.5px] font-bold uppercase gap-1.5 cursor-pointer"
                >
                  <Maximize2 size={14} />
                  <span>{t("Enlarge Document", "ሰነዱን አጉላ", "Sanada Guddisi")}</span>
                </button>
              </>
            )
          ) : (
            <div className="text-center p-4 text-app-muted">
              <FileText size={22} className="mx-auto mb-1 opacity-40" />
              <span className="text-[9.5px] font-bold uppercase tracking-wider block">{t("No File Uploaded for this Record", "ምንም ሰነድ አልተጫነም", "Faayilli Hin Fe'amne")}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Side-by-Side Zoom Modal: displays ONLY the two files/images enlarged side-by-side.
 */
function SideBySideZoomModal({
  item,
  onClose,
}: {
  item: ComparisonItem;
  onClose: () => void;
}) {
  const { t } = useTrilingual();
  const { title, leftLabel, leftUrl, rightLabel, rightUrl } = item;
  const hasLeft = Boolean(leftUrl && leftUrl.trim().length > 0);
  const hasRight = Boolean(rightUrl && rightUrl.trim().length > 0);

  const isLeftPdf = Boolean(leftUrl && leftUrl.toLowerCase().endsWith('.pdf'));
  const isRightPdf = Boolean(rightUrl && rightUrl.toLowerCase().endsWith('.pdf'));

  return (
    <div 
      className="fixed inset-0 z-50 bg-app-dark/85 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white border border-app-muted max-w-5xl w-full p-4 space-y-3 shadow-2xl rounded-none flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div className="flex items-center gap-2">
            <Columns size={16} className="text-app-accent" />
            <h3 className="text-[13px] font-black text-app-dark uppercase tracking-wide">
              {title} — {t("Side-by-Side Zoom Comparison", "ጎን ለጎን የማጉላት ንፅፅር", "Walbira Qabiinsa Guddisaa")}
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="px-2 py-1 bg-white border border-app-muted/30 hover:bg-slate-100 text-app-dark text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
          >
            <X size={14} />
            <span>{t("Close (ESC)", "ዝጋ (ESC)", "Cufi (ESC)")}</span>
          </button>
        </div>

        {/* Dual Enlarged Side-by-Side Viewing Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 overflow-auto p-1">
          {/* Left Large Column (Surveyor Stage) */}
          <div className="border border-app-muted/30 bg-slate-50 flex flex-col rounded-none overflow-hidden">
            <div className="bg-app-dark text-white px-3 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider">{leftLabel}</span>
              {isLeftPdf && leftUrl && (
                <a 
                  href={leftUrl} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-[9px] text-app-accent hover:underline flex items-center gap-1"
                >
                  <ExternalLink size={10} /> {t("Full PDF", "ሙሉ ፒዲኤፍ", "PDF Guutuu")}
                </a>
              )}
            </div>
            
            <div className="flex-1 flex items-center justify-center p-3 bg-white min-h-[360px] max-h-[65vh] overflow-auto">
              {hasLeft ? (
                isLeftPdf ? (
                  <iframe src={leftUrl} title={leftLabel} className="w-full h-[60vh] border-0" />
                ) : (
                  <img src={leftUrl} alt={leftLabel} className="max-w-full max-h-[62vh] object-contain shadow-xs" />
                )
              ) : (
                <div className="text-center p-8 text-app-muted">
                  <FileText size={32} className="mx-auto mb-1.5 opacity-30" />
                  <span className="text-[10.5px] font-bold uppercase tracking-wider block">{t("No File Uploaded in Survey Stage", "በዳሰሳ ደረጃ ምንም ፋይል አልተጫነም", "Sadarkaa daawwannaatti faayilli hin fe'amne")}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Large Column (Resident ID Stage) */}
          <div className="border border-app-muted/30 bg-slate-50 flex flex-col rounded-none overflow-hidden">
            <div className="bg-app-dark text-white px-3 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider">{rightLabel}</span>
              {isRightPdf && rightUrl && (
                <a 
                  href={rightUrl} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-[9px] text-app-accent hover:underline flex items-center gap-1"
                >
                  <ExternalLink size={10} /> {t("Full PDF", "ሙሉ ፒዲኤፍ", "PDF Guutuu")}
                </a>
              )}
            </div>
            
            <div className="flex-1 flex items-center justify-center p-3 bg-white min-h-[360px] max-h-[65vh] overflow-auto">
              {hasRight ? (
                isRightPdf ? (
                  <iframe src={rightUrl} title={rightLabel} className="w-full h-[60vh] border-0" />
                ) : (
                  <img src={rightUrl} alt={rightLabel} className="max-w-full max-h-[62vh] object-contain shadow-xs" />
                )
              ) : (
                <div className="text-center p-8 text-app-muted">
                  <FileText size={32} className="mx-auto mb-1.5 opacity-30" />
                  <span className="text-[10.5px] font-bold uppercase tracking-wider block">{t("No File Uploaded in Resident ID Stage", "በነዋሪ ምዝገባ ደረጃ ምንም ፋይል አልተጫነም", "Sadarkaa galmee jiraataatti faayilli hin fe'amne")}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[10.5px] text-app-muted">
          <span className="font-mono">{t("Comparing Surveyor Submission vs Resident Citizen Submission", "የሰርቬየር መስክ ዳሰሳ ከዜጋው ማመልከቻ ጋር በማነፃፀር ላይ", "Daawwannaa fi Iyyannoo Lammii Walbira Qabaa Jira")}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
          >
            {t("Done Comparing", "ንፅፅሩን ጨርስ", "Walbira Qabuu Xumuri")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Single-Document Zoom Modal:
 * Displays a single document full-screen/enlarged with direct PDF iframe or high-res image view.
 */
function SingleDocumentZoomModal({
  doc,
  onClose,
}: {
  doc: { title: string; subtitle?: string; url: string };
  onClose: () => void;
}) {
  const { t } = useTrilingual();
  const { title, subtitle, url } = doc;
  const isPdf = Boolean(url && url.toLowerCase().endsWith('.pdf'));

  return (
    <div 
      className="fixed inset-0 z-50 bg-app-dark/85 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white border border-app-muted max-w-4xl w-full p-4 space-y-3 shadow-2xl rounded-none flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div>
            <h3 className="text-[13px] font-black text-app-dark uppercase tracking-wide flex items-center gap-2">
              <FileText size={16} className="text-app-accent" />
              {title}
            </h3>
            {subtitle && <p className="text-[10.5px] text-app-muted">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 bg-app-dark text-white hover:bg-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
              >
                <ExternalLink size={12} /> {t("Open Original", "ዋናውን ክፈት", "Bani")}
              </a>
            )}
            <button 
              onClick={onClose}
              className="px-2 py-1 bg-white border border-app-muted/30 hover:bg-slate-100 text-app-dark text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <X size={14} />
              <span>{t("Close (ESC)", "ዝጋ (ESC)", "Cufi (ESC)")}</span>
            </button>
          </div>
        </div>

        {/* Document Display Panel */}
        <div className="flex-1 flex items-center justify-center p-3 bg-slate-50 min-h-[400px] max-h-[68vh] overflow-auto border border-app-muted/20">
          {isPdf ? (
            <iframe src={url} title={title} className="w-full h-[65vh] border-0" />
          ) : (
            <img src={url} alt={title} className="max-w-full max-h-[65vh] object-contain shadow-xs" />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[10.5px] text-app-muted">
          <span className="font-mono">{t("Verified Legal Document Review", "የተረጋገጠ ህጋዊ ሰነድ ምርመራ", "Qorannoo Sanada Seeraa")}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
          >
            {t("Close Viewer", "መመልከቻውን ዝጋ", "Cufi")}
          </button>
        </div>
      </div>
    </div>
  );
}

function VerificationDetailView({ propertyId, onBack }: { propertyId: number; onBack: () => void }) {
  const { t } = useTrilingual();
  const navigate = useNavigate();
  const { data, isLoading } = useVerificationPropertyDetail(propertyId);
  const approveMut = useApproveCrosscheck();
  const rejectMut = useRejectCrosscheck();
  
  const [selectedOwnerIndex, setSelectedOwnerIndex] = React.useState(0);
  const [selectedRequestId, setSelectedRequestId] = React.useState<number | null>(null);
  const [searchCode, setSearchCode] = React.useState('');
  const [comments, setComments] = React.useState('');
  const [showModal, setShowModal] = React.useState(false);
  const [showRejectModal, setShowRejectModal] = React.useState(false);
  const [rejectionReason, setRejectionReason] = React.useState('');
  const [successData, setSuccessData] = React.useState<any>(null);
  const [previewComparison, setPreviewComparison] = React.useState<ComparisonItem | null>(null);
  const [previewSingleDoc, setPreviewSingleDoc] = React.useState<{ title: string; subtitle?: string; url: string } | null>(null);

  const property = data?.property;
  const allRequests = data?.resident_requests || [];
  const linkedResidentProfile = data?.linked_resident_profile || null;
  
  const draftOwners = data?.draft_owners || [];
  const effectiveDraftOwners = draftOwners.length > 0
    ? draftOwners
    : (data?.resident_requests || [])
        .filter((r: any) => r.property_id && String(r.property_id) === String(propertyId))
        .map((r: any) => ({ id: r.id, owner_data: r.request_data }));
  const propertyOwnerData = effectiveDraftOwners.length > 0 ? effectiveDraftOwners[selectedOwnerIndex]?.owner_data : null;

  // Auto-fill draft code when viewing property detail
  React.useEffect(() => {
    if (property?.id && !searchCode) {
      setSearchCode(`APP-${String(property.id).padStart(6, '0')}`);
    }
  }, [property, searchCode]);

  // Strictly filter independent resident requests to ONLY those linked to this property draft
  // Note: Exclude property survey drafts (is_property_draft === true) so Scenario 1 displays "Awaiting Resident Desk Registration"
  const linkedRequests = (allRequests || []).filter((r: any) => {
    if (r.request_data?.is_property_draft === true || r.is_property_draft === true) {
      return false;
    }
    const code = searchCode.trim().toLowerCase();
    const reqCode = (r.request_data?.draft_application_code || '').trim().toLowerCase();
    const isCodeMatch = code && reqCode === code;
    const isPropMatch = r.property_id && String(r.property_id) === String(propertyId);
    return isCodeMatch || isPropMatch;
  });

  const combinedProp = React.useMemo(() => {
    if (!property) return null;
    return {
      ...property,
      draft_owners: effectiveDraftOwners,
      resident_requests: linkedRequests.length > 0 ? linkedRequests : allRequests,
    };
  }, [property, effectiveDraftOwners, linkedRequests, allRequests]);

  const scenario = getPropertyScenario(combinedProp);
  const isScenario2 = scenario === "intra_city_resident" || Boolean(propertyOwnerData?.attached_resident_id);
  const isScenario3 = scenario === "external_commuter";

  // Auto-select matching linked request for the selected owner tab
  React.useEffect(() => {
    if (linkedRequests.length > 0) {
      const matchByFayda = linkedRequests.find((r: any) => r.request_data?.fayda_fin && r.request_data?.fayda_fin === propertyOwnerData?.fayda_fin);
      if (matchByFayda) {
        setSelectedRequestId(matchByFayda.id);
      } else {
        const matchByName = linkedRequests.find((r: any) => 
          r.request_data?.first_name?.toLowerCase() === propertyOwnerData?.first_name?.toLowerCase()
        );
        setSelectedRequestId(matchByName ? matchByName.id : linkedRequests[0].id);
      }
    } else {
      setSelectedRequestId(null);
    }
  }, [linkedRequests, propertyOwnerData]);

  const selectedRequest = linkedRequests.find((r: any) => r.id === selectedRequestId);
  const reqData = selectedRequest?.request_data || {};

  const handleApprove = async () => {
    if (!propertyId) return;
    try {
      const res = await approveMut.mutateAsync({
        propertyId: Number(propertyId),
        payload: { resident_request_id: selectedRequestId || undefined, comments }
      });
      setSuccessData(res?.data || res);
      setShowModal(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || t("Approval failed. Please try again.", "ማጽደቅ አልተሳካም። እባክዎ እንደገና ይሞክሩ።", "Mirkaneessuun hin milkoofne."));
    }
  };

  const handleReject = async () => {
    if (!propertyId) return;
    try {
      await rejectMut.mutateAsync({
        propertyId: Number(propertyId),
        payload: {
          resident_request_id: selectedRequestId || undefined,
          rejection_reason: rejectionReason.trim(),
        }
      });
      toast.success(t("Application returned for amendment.", "ማመልከቻው ለማሻሻያ ተመልሷል።", "Iyyannoon sirreeffamaaf deebi'eera."));
      setShowRejectModal(false);
      onBack();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t("Rejection failed.", "ውድቅ ማድረግ አልተሳካም።", "Kufaa gochuun hin milkoofne."));
    }
  };

  if (isLoading) {
    return <VerificationSkeleton />;
  }

  if (!property) {
    return (
      <div className="p-16 text-center text-app-muted font-bold text-[12px] bg-white border border-app-muted/30">
        {t("Property record not found.", "የይዞታ መዝገብ አልተገኘም።", "Galmeen qabeenyaa hin argamne.")}
      </div>
    );
  }

  // Define Evidence Comparison Rows (Matching the 4 actual registration uploads)
  const evidenceList: ComparisonItem[] = [
    {
      title: t("1. Biometric Citizen Portrait", "1. የዜጋው የቀጥታ ፎቶ", "1. Suuraa Fuula Lammii"),
      leftLabel: t("Surveyor Field Photo", "የሰርቬየር የመስክ ፎቶ", "Suuraa Dirree"),
      leftUrl: resolveMediaUrl(
        propertyOwnerData?.person_photo_path ||
        propertyOwnerData?.person_photo ||
        propertyOwnerData?.photo_path ||
        propertyOwnerData?.photo ||
        propertyOwnerData?.person?.photo_path ||
        linkedResidentProfile?.photo_path
      ),
      rightLabel: isScenario2 
        ? t("Central Master Portrait", "ማዕከላዊ ዋና ፎቶ", "Suuraa Gidduugaleessaa") 
        : selectedRequest 
        ? t("Resident ID Portrait", "የነዋሪ መታወቂያ ፎቶ", "Suuraa Eenyummaa Jiraataa")
        : t("Resident ID Stage (Pending)", "የዜጋ ምዝገባ ደረጃ (በመጠባበቅ ላይ)", "Sadarkaa Galmee Lammii (Eeggataarra)"),
      rightUrl: isScenario2
        ? resolveMediaUrl(linkedResidentProfile?.photo_path)
        : selectedRequest
        ? resolveMediaUrl(reqData.person_photo_path || reqData.person_photo || reqData.photo_path || reqData.photo)
        : "",
    },
    {
      title: t("2. Fayda / Kebele National ID Card", "2. የፋይዳ ወይም የቀበሌ መታወቂያ", "2. Waraqaa Eenyummaa Fayda / Gandaa"),
      leftLabel: t("Surveyor Stage", "የመስክ ዳሰሳ ደረጃ", "Sadarkaa Daawwannaa"),
      leftUrl: resolveMediaUrl(
        propertyOwnerData?.id_card_path ||
        propertyOwnerData?.id_card ||
        propertyOwnerData?.id_document_path
      ),
      rightLabel: isScenario2 
        ? t("Central Verified ID", "የተረጋገጠ መታወቂያ", "Eenyummaa Mirkanaa'e") 
        : selectedRequest
        ? t("Resident ID Stage", "የዜጋ ምዝገባ ደረጃ", "Sadarkaa Galmee Lammii")
        : t("Resident ID Stage (Pending)", "የዜጋ ምዝገባ ደረጃ (በመጠባበቅ ላይ)", "Sadarkaa Galmee Lammii (Eeggataarra)"),
      rightUrl: isScenario2
        ? resolveMediaUrl(linkedResidentProfile?.id_card_path)
        : selectedRequest
        ? resolveMediaUrl(reqData.id_card_path || reqData.id_card || reqData.id_document_path)
        : "",
    },
    {
      title: t("3. Marital Status / Civil Certificate", "3. የጋብቻ ወይም የነጠላነት ማስረጃ", "3. Waraqaa Ragaa Fuudhaa fi Heerumaa"),
      leftLabel: t("Surveyor Stage", "የመስክ ዳሰሳ ደረጃ", "Sadarkaa Daawwannaa"),
      leftUrl: resolveMediaUrl(
        propertyOwnerData?.marital_proof_path ||
        propertyOwnerData?.marital_status_path ||
        propertyOwnerData?.marital_status_doc ||
        propertyOwnerData?.marriage_certificate_path
      ),
      rightLabel: isScenario2 
        ? t("Civil Registry Record", "የሲቪል መዝገብ", "Galmee Siiviilii") 
        : selectedRequest
        ? t("Resident ID Stage", "የዜጋ ምዝገባ ደረጃ", "Sadarkaa Galmee Lammii")
        : t("Resident ID Stage (Pending)", "የዜጋ ምዝገባ ደረጃ (በመጠባበቅ ላይ)", "Sadarkaa Galmee Lammii (Eeggataarra)"),
      rightUrl: isScenario2
        ? resolveMediaUrl(linkedResidentProfile?.marital_status_path)
        : selectedRequest
        ? resolveMediaUrl(reqData.marital_proof_path || reqData.marital_status_path || reqData.marital_status_doc || reqData.marriage_certificate_path)
        : "",
    },
    {
      title: t("4. Property Title Deed / Sales Agreement", "4. የይዞታ ደብተር ወይም የሽያጭ ውል", "4. Waraqaa Qabiyyee ykn Waliigaltee Gurgurtaa"),
      leftLabel: t("Surveyor Stage", "የመስክ ዳሰሳ ደረጃ", "Sadarkaa Daawwannaa"),
      leftUrl: resolveMediaUrl(
        propertyOwnerData?.title_deed_path ||
        propertyOwnerData?.title_deed ||
        propertyOwnerData?.sales_contract_path ||
        propertyOwnerData?.sales_contract ||
        propertyOwnerData?.acquisition_method_path ||
        propertyOwnerData?.acquisition_method_doc ||
        property?.title_deed_path ||
        property?.sales_contract_path ||
        property?.acquisition_proof_path
      ),
      rightLabel: isScenario2 
        ? t("Central Registry", "ማዕከላዊ መዝገብ", "Galmee Gidduugaleessaa") 
        : selectedRequest
        ? t("Resident ID Stage", "የዜጋ ምዝገባ ደረጃ", "Sadarkaa Galmee Lammii")
        : t("Resident ID Stage (Pending)", "የዜጋ ምዝገባ ደረጃ (በመጠባበቅ ላይ)", "Sadarkaa Galmee Lammii (Eeggataarra)"),
      rightUrl: isScenario2
        ? resolveMediaUrl(linkedResidentProfile?.title_deed_path || linkedResidentProfile?.sales_contract_path)
        : selectedRequest
        ? resolveMediaUrl(reqData.title_deed_path || reqData.title_deed_file || reqData.sales_contract_path || reqData.sales_contract || reqData.acquisition_method_path)
        : "",
    },
  ];

  // Dedicated single-vault documents for Scenario 3 (External / Commuter Holdings)
  const scenario3Documents = [
    {
      title: t("1. Land Title Deed Scan / Certificate", "1. የይዞታ ማረጋገጫ ደብተር", "1. Waraqaa Ragaa Qabiyyee"),
      subtitle: t("Official registered land tenure document", "ይፋዊ የይዞታ ባለቤትነት ደብተር", "Ragaa qabiyyee lafaa seeraa"),
      url: resolveMediaUrl(propertyOwnerData?.title_deed_path || propertyOwnerData?.title_deed || property?.title_deed_path),
    },
    {
      title: t("2. Sales Agreement / Acquisition Contract", "2. የሽያጭ ውል / የይዞታ ማግኛ ሰነድ", "2. Waliigaltee Gurgurtaa / Sanada Qabiyyee"),
      subtitle: t("Notarized sales contract or transfer deed", "በውልና ማስረጃ የተረጋገጠ የሽያጭ ውል", "Waliigaltee gurgurtaa mirkanaa'e"),
      url: resolveMediaUrl(propertyOwnerData?.sales_contract_path || propertyOwnerData?.sales_contract || propertyOwnerData?.acquisition_method_path || property?.sales_contract_path),
    },
    {
      title: t("3. External National ID / Passport / Fayda FIN", "3. ብሔራዊ መታወቂያ / ፓስፖርት / ፋይዳ", "3. Waraqaa Eenyummaa Biyyooleessaa / Paaspoortii"),
      subtitle: t("Commuter legal identity document", "የውጭ ባለይዞታ ህጋዊ መታወቂያ", "Sanada eenyummaa seeraa"),
      url: resolveMediaUrl(propertyOwnerData?.id_card_path || propertyOwnerData?.id_card || propertyOwnerData?.id_document_path),
    },
    {
      title: t("4. Marital Status Proof / Civil Certificate", "4. የጋብቻ / የሲቪል ሁኔታ ማረጋገጫ", "4. Waraqaa Ragaa Fuudhaa fi Heerumaa"),
      subtitle: t("Civil status document", "የጋብቻ ወይም የነጠላነት ማረጋገጫ", "Sanada gaa'elaa"),
      url: resolveMediaUrl(propertyOwnerData?.marital_proof_path || propertyOwnerData?.marital_status_path || propertyOwnerData?.marital_status_doc || propertyOwnerData?.marriage_certificate_path),
    },
    {
      title: t("5. Cadastral Boundary Map & Plot Survey Plan", "5. የካዳስተር ድንበር ካርታ እና የቦታ ፕላን", "5. Kaartaa Daangaa Kaadaastaraa fi Pilaanii Lafaa"),
      subtitle: t("Official surveyor boundary coordinate drawing", "የሰርቬየር ካዳስተር ድንበር ካርታ", "Fakkii daangaa kaadaastaraa"),
      url: resolveMediaUrl(property?.boundary_map_path),
    },
  ];

  return (
    <div className="space-y-3">
      {/* ── TOP SCENARIO STATUS ALERT ── */}
      {!property?.property_type?.generates_residency_ledger ? (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-blue-50 border border-blue-200 rounded-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
            <div>
              <span className="font-mono font-black text-[11.5px] text-blue-950 uppercase tracking-wide">
                ● {t("NON-RESIDENTIAL INSTITUTIONAL DOSSIER VALIDATION", "መኖሪያ ያልሆነ የተቋም ይዞታ ማረጋገጫ", "MIRKANEESSA QABEENYA DHAABBATAA")}
              </span>
              <p className="text-[10px] text-blue-800 font-semibold mt-0.5">
                {t(
                  "Institutional / commercial property verification. Direct cadastral compliance and authorized representative review with zero resident cards issued.",
                  "የተቋም/ንግድ ይዞታ ማረጋገጫ። የካዳስተር ተገቢነት እና የህጋዊ ወኪል ስልጣን ማረጋገጫ።",
                  "Mirkaneessa qabeenya dhaabbataa fi bakka bu'aa seeraa."
                )}
              </p>
            </div>
          </div>
          {propertyOwnerData?.fayda_fin && (
            <span className="font-mono font-black text-[10px] px-2.5 py-1 bg-blue-900 text-white rounded-none">
              FAYDA: {propertyOwnerData.fayda_fin}
            </span>
          )}
        </div>
      ) : isScenario2 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-emerald-50 border border-emerald-300 rounded-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
            <div>
              <span className="font-mono font-black text-[11.5px] text-emerald-900 uppercase tracking-wide">
                ● {t("IN-CITY RESIDENT LINKAGE VERIFICATION", "የከተማ ውስጥ ነዋሪ ትስስር ማረጋገጫ", "MIRKANEESSA WALQABSIISA LAMMII MAGAALAA")}
              </span>
              <p className="text-[10px] text-emerald-800 font-semibold mt-0.5">
                {t(
                  `Directly linking this parcel to verified citizen ${propertyOwnerData?.first_name || ''} ${propertyOwnerData?.last_name || ''} (ID: ${propertyOwnerData?.attached_resident_id || 'ET-RS'}). No duplicate resident enrollment needed.`,
                  `ይህንን ይዞታ ከተረጋገጠው ነዋሪ (${propertyOwnerData?.first_name || ''} ${propertyOwnerData?.last_name || ''}) ጋር በቀጥታ ማገናኘት። አዲስ መታወቂያ ማውጣት አያስፈልግም።`,
                  `Qabeenya kana lammii mirkanaa'e ${propertyOwnerData?.first_name || ''} waliin kallattiin walqabsiisaa.`
                )}
              </p>
            </div>
          </div>
          {propertyOwnerData?.attached_resident_id && (
            <span className="font-mono font-black text-[11px] px-2.5 py-1 bg-emerald-700 text-white rounded-none">
              {propertyOwnerData.attached_resident_id}
            </span>
          )}
        </div>
      ) : isScenario3 ? (
        <div className="flex items-center justify-between p-3 bg-slate-100 border border-slate-300 rounded-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700 shrink-0" />
            <div>
              <span className="font-mono font-black text-[11.5px] text-slate-900 uppercase tracking-wide">
                ● {t("EXTERNAL / COMMUTER PROPERTY DOSSIER VALIDATION", "የውጭ ባለይዞታ ማረጋገጫ ሰነድ", "MIRKANEESSA ABBAA QABEENYAA ALAA")}
              </span>
              <p className="text-[10px] text-slate-600 font-semibold mt-0.5">
                {t(
                  "External property holding registered for non-local stakeholder. Direct cadastral and legal title review.",
                  "ከሌላ ከተማ/ክልል ለተመዘገበ ባለይዞታ የቀረበ የይዞታ ሰነድ ማረጋገጫ።",
                  "Qabeenya nama alaa jiraatuuf galmaa'e mirkaneessaa."
                )}
              </p>
            </div>
          </div>
          {(propertyOwnerData?.commuter_home_city || propertyOwnerData?.external_kebele_id) && (
            <span className="font-mono font-bold text-[10px] px-2 py-0.5 bg-slate-800 text-white uppercase">
              {propertyOwnerData.commuter_home_city || propertyOwnerData.external_kebele_id}
            </span>
          )}
        </div>
      ) : selectedRequest ? (
        <div className="flex items-center justify-between pb-1">
          <span className="font-mono font-bold text-[11px] text-emerald-700 uppercase tracking-wide">
            ● {t("Telemetry Active • Citizen Application Linked", "ቴሌሜትሪ ንቁ ነው • የዜጋው ማመልከቻ ተገናኝቷል", "Telemeteriin Hojiirra Jira • Iyyannoo Lammii Walqabateera")}
          </span>
          <span className="font-mono font-bold text-[10.5px] text-app-muted">
            {t("Draft Code", "የረቂቅ ኮድ", "Koodii Waraqaa")}: {searchCode}
          </span>
        </div>
      ) : null}

      {/* ── MULTI-OWNER TABS (IF CO-OWNERSHIP) ── */}
      {effectiveDraftOwners.length > 1 && (
        <div className="flex items-center gap-1.5 border-b border-app-muted/20 pb-2">
          {effectiveDraftOwners.map((owner: any, idx: number) => (
            <button
              key={owner.id || idx}
              type="button"
              onClick={() => {
                setSelectedOwnerIndex(idx);
                setSelectedRequestId(null);
              }}
              className={`px-3 py-1 text-[11px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer border ${
                selectedOwnerIndex === idx
                  ? "bg-app-dark text-white border-app-dark"
                  : "bg-white text-app-dark border-app-muted/30 hover:bg-slate-100"
              }`}
            >
              {t("Owner", "ባለይዞታ", "Abbaa Qabeenyaa")} #{idx + 1}: {owner.owner_data?.first_name} {owner.owner_data?.last_name}
            </button>
          ))}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════════
          SCENARIO 3: UNIFIED SINGLE-COLUMN EXTERNAL PROPERTY DOSSIER VALIDATION
      ══════════════════════════════════════════════════════════════════════════════ */}
      {isScenario3 ? (
        <div className="space-y-4">
          {/* Section 1: Cadastral Land & Structural Asset Specifications (With Dynamic Fields) */}
          <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
            <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
              <h2 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <Building2 size={14} className="text-app-dark" /> 
                {t("1. Cadastral Land & Structural Asset Specifications", "1. የይዞታ እና የካዳስተር መረጃ", "1. Ibsa Qabeenyaa fi Kaadaastaraa")}
              </h2>
              <span className="font-mono font-bold text-[10px] text-app-dark uppercase">
                {property.full_code || `APP-${String(property.id).padStart(6, '0')}`}
              </span>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-slate-200">
                <div className="text-left">
                  <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Property Category", "የይዞታ ዓይነት", "Gosa Qabeenyaa")}</p>
                  <p className="text-[11.5px] font-bold text-app-dark mt-0.5">{property.property_type?.name || t("Residential", "መኖሪያ", "Jireenyaa")}</p>
                </div>
                <div className="text-left">
                  <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Terminal Unit", "ተርሚናል ክፍል", "Kutaa Xumuraa")}</p>
                  <p className="text-[11.5px] font-bold text-app-dark mt-0.5">{property.jurisdiction_snapshot?.jurisdiction_name_at_registration || property.jurisdiction_snapshot?.jurisdiction_code_at_registration || "—"}</p>
                </div>
                <div className="text-left">
                  <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Total Plot Area", "ጠቅላላ የቦታ ስፋት", "Bal'ina Lafaa")}</p>
                  <p className="text-[11.5px] font-mono font-bold text-app-dark mt-0.5">{property.dynamic_data?.total_area_sqm || property.area_sqm || propertyOwnerData?.total_area_sqm || "—"} m²</p>
                </div>
                <div className="text-left">
                  <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Holding Type", "የይዞታ ደረጃ", "Sadarkaa Qabiyyee")}</p>
                  <p className="text-[11.5px] font-bold text-slate-800 mt-0.5">{t("External Commuter Holding", "የውጭ ባለይዞታ", "Qabiyyee Alaa")}</p>
                </div>
              </div>

              {/* All Dynamic Technical Specifications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                <FieldRow 
                  label={t("Zoning / Land Use", "የዞን አገልግሎት", "Tajaajila Lafaa")} 
                  value={property.property_type?.category?.name || property.property_type?.name || "Residential Zone"} 
                />
                
                <FieldRow 
                  label={t("Structure Condition", "የግንባታ ሁኔታ", "Haala Ijaarsaa")} 
                  value={property.physical_condition || property.dynamic_data?.condition_status || property.construction_status || "Standard Built"} 
                  capitalize 
                />

                {(property.year_of_construction || property.dynamic_data?.construction_year || property.dynamic_data?.year_built || property.dynamic_data?.year_of_construction || property.dynamic_data?.building_year) && (
                  <FieldRow 
                    label={t("Construction Year", "የተገነባበት ዓመት", "Bara Ijaarame")} 
                    value={property.year_of_construction || property.dynamic_data?.construction_year || property.dynamic_data?.year_built || property.dynamic_data?.year_of_construction || property.dynamic_data?.building_year} 
                    isMono 
                  />
                )}

                {(property.total_floors || property.dynamic_data?.floor_count) && (
                  <FieldRow 
                    label={t("Floor Count", "የፎቅ ብዛት", "Baay'ina Darii")} 
                    value={`${property.total_floors || property.dynamic_data?.floor_count} Floors`} 
                  />
                )}

                {property.dynamic_data?.living_area_sqm && (
                  <FieldRow 
                    label={t("Living Area", "የቤት ስፋት", "Bal'ina Manaa")} 
                    value={`${property.dynamic_data.living_area_sqm} m²`} 
                    isMono 
                  />
                )}

                {property.dynamic_data?.bedroom_count && (
                  <FieldRow 
                    label={t("Bedrooms / Units", "የመኝታ ክፍሎች", "Kutaalee")} 
                    value={`${property.dynamic_data.bedroom_count} Bedrooms`} 
                  />
                )}

                {property.dynamic_data?.bathroom_count && (
                  <FieldRow 
                    label={t("Bathrooms", "የመታጠቢያ ክፍሎች", "Mana Fincaan")} 
                    value={`${property.dynamic_data.bathroom_count} Bathrooms`} 
                  />
                )}

                {(property.structure_type || property.dynamic_data?.structure_type) && (
                  <FieldRow 
                    label={t("Structure Type", "የግንባታ አይነት", "Gosa Ijaarsaa")} 
                    value={property.structure_type || property.dynamic_data?.structure_type} 
                    capitalize 
                  />
                )}

                {(property.dynamic_data?.fence_type || property.dynamic_data?.has_fence) && (
                  <FieldRow 
                    label={t("Fence Construction", "የአጥር ዓይነት", "Gosa Dhaaba")} 
                    value={property.dynamic_data?.fence_type || (property.dynamic_data?.has_fence ? "Fenced" : null)} 
                  />
                )}

                {property.dynamic_data?.parking_capacity && (
                  <FieldRow 
                    label={t("Parking Capacity", "የመኪና ማቆሚያ", "Iddoo Dhaabbii")} 
                    value={`${property.dynamic_data.parking_capacity} Vehicles`} 
                  />
                )}

                {property.dynamic_data?.backup_power_system && (
                  <FieldRow 
                    label={t("Power Backup System", "ተጨማሪ የሃይል ምንጭ", "Madda Humna Dabalataa")} 
                    value={property.dynamic_data.backup_power_system} 
                  />
                )}

                {property.dynamic_data?.water_source && (
                  <FieldRow 
                    label={t("Water Supply Source", "የውሃ አቅርቦት", "Madda Bishaanii")} 
                    value={property.dynamic_data.water_source} 
                  />
                )}

                {property.dynamic_data?.sewage_system && (
                  <FieldRow 
                    label={t("Drainage / Sewage", "የፍሳሽ መስመር", "Dhangala'aa")} 
                    value={property.dynamic_data.sewage_system} 
                  />
                )}

                {property.dynamic_data?.estimated_value_etb && (
                  <FieldRow 
                    label={t("Estimated Valuation", "የተገመተ ዋጋ", "Gatii Tilmaamaa")} 
                    value={`${Number(property.dynamic_data.estimated_value_etb).toLocaleString()} ETB`} 
                    isMono 
                  />
                )}

                {property.water_utility_id && (
                  <FieldRow 
                    label={t("Water Utility Meter #", "የውሃ ቆጣሪ ቁጥር", "Lakk Bishaanii")} 
                    value={property.water_utility_id} 
                    isMono 
                  />
                )}

                {property.electricity_utility_id && (
                  <FieldRow 
                    label={t("Electric Utility Meter #", "የኤሌክትሪክ ቆጣሪ ቁጥር", "Lakk Ibsaa")} 
                    value={property.electricity_utility_id} 
                    isMono 
                  />
                )}

                {/* Any Other Populated Dynamic Fields present in dynamic_data */}
                {Object.entries(property.dynamic_data || {})
                  .filter(([k, v]) => 
                    v !== null && 
                    v !== undefined && 
                    String(v).trim() !== '' &&
                    ![
                      'total_area_sqm', 'living_area_sqm', 'floor_count', 'bedroom_count', 
                      'bathroom_count', 'condition_status', 'fence_type', 'has_fence', 
                      'parking_capacity', 'backup_power_system', 'water_source', 
                      'sewage_system', 'construction_year', 'estimated_value_etb',
                      'structure_type', 'year_built', 'year_of_construction', 'building_year',
                      'residency_scenario', 'is_local_resident'
                    ].includes(k)
                  )
                  .map(([k, v]) => (
                    <FieldRow 
                      key={k} 
                      label={formatDynamicFieldLabel(k)} 
                      value={formatDynamicFieldValue(v)} 
                    />
                  ))}
              </div>
            </div>
          </div>

          {/* Section 2: External Stakeholder & Commuter Identity Profile */}
          <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
            <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
              <h2 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <IdCard size={14} className="text-slate-800" /> 
                {t("2. External Stakeholder & Commuter Legal Profile", "2. የውጭ ባለይዞታ ህጋዊ መረጃ", "2. Ragaa Seeraa Abbaa Qabeenyaa Alaa")}
              </h2>
              {(propertyOwnerData?.commuter_home_city || propertyOwnerData?.external_kebele_id) && (
                <span className="font-mono font-bold text-[10px] px-2 py-0.5 bg-slate-800 text-white uppercase">
                  {propertyOwnerData.commuter_home_city || propertyOwnerData.external_kebele_id}
                </span>
              )}
            </div>

            <div className="p-4 space-y-3">
              {propertyOwnerData ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                  <FieldRow label={t("Full Legal Name", "ሙሉ ስም", "Maqaa Guutuu")} value={`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()} />
                  <FieldRow label={t("Mother's Name", "የእናት ስም", "Maqaa Haadhaa")} value={propertyOwnerData.mother_name || propertyOwnerData.mothers_name || "—"} />
                  <FieldRow label={t("Gender", "ጾታ", "Saala")} value={propertyOwnerData.gender} capitalize />
                  <FieldRow label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} value={propertyOwnerData.date_of_birth} isMono />
                  <FieldRow label={t("Fayda FIN / Passport / ID", "ፋይዳ / መታወቂያ", "Fayda FIN / ID")} value={propertyOwnerData.fayda_fin || propertyOwnerData.external_kebele_id || "—"} isMono />
                  <FieldRow label={t("Contact Phone", "ስልክ ቁጥር", "Bilbila")} value={propertyOwnerData.phone} isMono />
                  {propertyOwnerData.alternative_phone && (
                    <FieldRow label={t("Alternative Phone", "ተጨማሪ ስልክ", "Bilbila Dabalataa")} value={propertyOwnerData.alternative_phone} isMono />
                  )}
                  <FieldRow label={t("Home City / Origin Jurisdiction", "የመኖሪያ ከተማ / ክልል", "Magaalaa Jireenyaa")} value={propertyOwnerData.commuter_home_city || propertyOwnerData.external_kebele_id || null} />
                  {propertyOwnerData.birth_place && (
                    <FieldRow label={t("Origin Sub-City / Woreda", "የመነሻ ክፍለ ከተማ / ወረዳ", "Kutaa Magaalaa / Aanaa")} value={propertyOwnerData.birth_place} />
                  )}
                  {propertyOwnerData.external_kebele_id && (
                    <FieldRow label={t("External Kebele / ID #", "የውጭ ቀበሌ / መታወቂያ", "Ganda Alaa / Lakk ID")} value={propertyOwnerData.external_kebele_id} isMono />
                  )}
                  <FieldRow label={t("Nationality", "ዜግነት", "Lammummaa")} value={propertyOwnerData.nationality || "Ethiopian"} />
                  <FieldRow label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Gaa'elaa")} value={propertyOwnerData.marital_status} capitalize />
                  {propertyOwnerData.occupation && (
                    <FieldRow label={t("Occupation", "የሥራ መስክ", "Hojii")} value={propertyOwnerData.occupation} />
                  )}
                  {propertyOwnerData.education_level && (
                    <FieldRow label={t("Education Level", "የትምህርት ደረጃ", "Sadarkaa Barnootaa")} value={propertyOwnerData.education_level} />
                  )}
                  <FieldRow label={t("Acquisition Method", "የይዞታ ማግኛ መንገድ", "Haala Qabiyyee")} value={propertyOwnerData.acquisition_method || "Direct Registration"} capitalize />
                  <FieldRow label={t("Title Deed Number", "የይዞታ ደብተር ቁጥር", "Lakkoofsa Waraqaa Ragaa")} value={propertyOwnerData.title_deed_number || "—"} isMono />
                  <FieldRow label={t("Land Holding Certificate", "የይዞታ ማረጋገጫ ሰርተፊኬት", "Sartafikeetii Qabiyyee")} value={propertyOwnerData.land_holding_certificate_number || "—"} isMono />
                  <FieldRow label={t("Ownership Type", "የባለቤትነት ዓይነት", "Gosa Abbaa Qabeenyummaa")} value={propertyOwnerData.ownership_type || "Primary / Sole"} capitalize />
                  <FieldRow label={t("Ownership Share", "የይዞታ ድርሻ", "Qooda Qabeenyaa")} value={propertyOwnerData.ownership_share ? `${propertyOwnerData.ownership_share}%` : "100%"} isMono />

                  {propertyOwnerData.emergency_contact_name && (
                    <div className="col-span-full pt-2 border-t border-slate-200">
                      <FieldRow label={t("Authorized Representative / Emergency Contact", "ህጋዊ ተወካይ / የአደጋ ጊዜ ተጠሪ", "Bakka Bu'aa Seeraa")} value={`${propertyOwnerData.emergency_contact_name} (${propertyOwnerData.emergency_contact_phone || '—'})`} />
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 text-center text-app-muted italic text-[11.5px]">
                  {t("No stakeholder profile attached to this draft property.", "ከዚህ ረቂቅ ይዞታ ጋር የተያያዘ የባለይዞታ መረጃ የለም።", "Ragaan abbaa qabeenyaa hin dhiyaanne.")}
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Legal Chain-of-Title & Acquisition Document Vault (Single-View Grid) */}
          <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
            <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
              <h3 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-app-dark" /> 
                {t("3. Legal Chain-of-Title & Acquisition Document Vault", "3. የይዞታ ባለቤትነት እና ግዢ ህጋዊ ሰነዶች", "3. Sanadoota Seeraa Abbaa Qabeenyummaa")}
              </h3>
              <span className="text-[10px] text-app-dark font-mono font-bold uppercase tracking-wider">
                {t("Single-Pane Direct Review", "ቀጥተኛ የሰነድ ምርመራ", "Qorannoo Sanadaa")}
              </span>
            </div>

            <div className="p-4 space-y-4">
              <p className="text-[11px] text-app-muted">
                {t("Review verified legal title deeds, purchase contracts, commuter identification, and survey plots for this external property holding:", "ለዚህ የውጭ ይዞታ የቀረቡ ህጋዊ የይዞታ ደብተሮች፣ የሽያጭ ውሎች፣ መታወቂያዎች እና የካዳስተር ፕላኖችን ይመርምሩ፡", "Sanadoota qabiyyee alaa kanaaf dhiyaatan qoradhaa:")}
              </p>

              {/* Grid of Dedicated Single Document Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {scenario3Documents.map((doc, idx) => (
                  <SingleDocumentVaultCard
                    key={idx}
                    title={doc.title}
                    subtitle={doc.subtitle}
                    url={doc.url}
                    onZoom={() => doc.url && setPreviewSingleDoc({ title: doc.title, subtitle: doc.subtitle, url: doc.url })}
                  />
                ))}
              </div>

              {/* Section 4: Approval & Action Bar for Scenario 3 */}
              {property?.status === 'active' || property?.is_verified ? (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="p-3 bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-app-success shrink-0" />
                      <div>
                        <p className="text-[11.5px] font-black uppercase text-app-success">
                          {t("External Commuter Holding Approved & Certified", "የውጭ ባለይዞታ ጸድቋል እና ተረጋግጧል", "Qabiyyee Alaa Mirkanaa'eera")}
                        </p>
                        <p className="text-[10.5px] text-emerald-800">
                          {t("This external property holding is verified and active in the central cadastre.", "ይህ የውጭ ይዞታ ተረጋግጦ በማዕከላዊ ካዳስተር ውስጥ ነቅቷል።", "Qabeenyi kun mirkanaa'ee hojii irra jira.")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onBack}
                        className="px-3.5 py-2 text-[10.5px] font-bold uppercase tracking-wider text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-colors rounded-none cursor-pointer"
                      >
                        ← {t("Back to Queue", "ወደ ረድፉ ተመለስ", "Gara Tarreetti")}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/la/dashboard/properties/${property.id}`)}
                        className="px-4 py-2 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1.5 shadow-xs"
                      >
                        <Building2 size={13} />
                        <span>{t("Open Cadastre Record", "የይዞታ መዝገቡን ክፈት", "Qabeenya Bani")} →</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-app-muted uppercase tracking-wider block mb-1">
                      {t("Registrar Endorsement Remarks (External Holding)", "የመዝጋቢው ማረጋገጫ ማስታወሻ (የውጭ ይዞታ)", "Yaada Mirkaneessa Registrar")}
                    </label>
                    <textarea
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      placeholder={t("Enter external ownership verification remarks, title deed authenticity notes, or stamp details...", "የውጭ ይዞታ ማረጋገጫ አስተያየት ወይም ማስታወሻ ያስገቡ...", "Yaada mirkaneessaa galchaa...")}
                      rows={2}
                      className="w-full p-2.5 text-[11.5px] border border-app-muted/30 bg-white rounded-none outline-none focus:border-app-accent text-app-dark"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowRejectModal(true)}
                      disabled={rejectMut.isPending || approveMut.isPending}
                      className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-app-accent-dark bg-white hover:bg-red-50 border border-red-300 disabled:opacity-50 transition-colors rounded-none cursor-pointer flex items-center gap-1.5"
                    >
                      <XCircle size={13} />
                      <span>{t("Reject / Return for Amendment", "ውድቅ አድርግ / ለማሻሻያ መልስ", "Kufaa Taasisi / Sirreeffamaaf Deebisi")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApprove}
                      disabled={approveMut.isPending || rejectMut.isPending}
                      className="px-5 py-2 text-[11px] font-black uppercase tracking-wider text-white bg-slate-900 hover:bg-black disabled:opacity-50 transition-colors rounded-none cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={13} />
                      <span>
                        {approveMut.isPending 
                          ? t("Approving External Holding...", "የውጭ ይዞታን በማጽደቅ ላይ...", "Qabiyyee Mirkaneessaa Jira...") 
                          : t("Approve External Property Holding", "የውጭ ይዞታን አጽድቅ", "Qabiyyee Alaa Mirkaneessi")
                        }
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ══════════════════════════════════════════════════════════════════════════════
            SCENARIO 1 & 2: DUAL-COLUMN VERIFICATION LAYOUT
        ══════════════════════════════════════════════════════════════════════════════ */
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* LEFT COLUMN: CADASTRAL SURVEYOR RECORD */}
            <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
              <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
                <h2 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 size={14} className="text-app-accent" /> {t("1. Property Registration Data (Survey)", "1. የይዞታ ምዝገባ መረጃ (የመስክ ዳሰሳ)", "1. Ragaa Galmee Qabeenyaa (Daawwannaa)")}
                </h2>
                <span className="font-mono font-bold text-[10px] text-app-dark uppercase">
                  {property.full_code || `APP-${String(property.id).padStart(6, '0')}`}
                </span>
              </div>

              <div className="p-4 flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200">
                  <div className="text-left">
                    <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Property Category", "የይዞታ ዓይነት", "Gosa Qabeenyaa")}</p>
                    <p className="text-[11.5px] font-bold text-app-dark mt-0.5">{property.property_type?.name || t("Residential", "መኖሪያ", "Jireenyaa")}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider">{t("Terminal Unit", "ተርሚናል ክፍል", "Kutaa Xumuraa")}</p>
                    <p className="text-[11.5px] font-bold text-app-dark mt-0.5">{property.jurisdiction_snapshot?.jurisdiction_name_at_registration || property.jurisdiction_snapshot?.jurisdiction_code_at_registration || "—"}</p>
                  </div>
                </div>

                {propertyOwnerData ? (
                  <div className="space-y-1">
                    <FieldRow label={t("Full Name", "ሙሉ ስም", "Maqaa Guutuu")} value={`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()} />
                    <FieldRow label={t("Mother's Name", "የእናት ስም", "Maqaa Haadhaa")} value={propertyOwnerData.mother_name || propertyOwnerData.mothers_name || propertyOwnerData.mother_full_name || propertyOwnerData.person?.mother_name} />
                    <FieldRow label={t("Gender", "ጾታ", "Saala")} value={propertyOwnerData.gender} capitalize />
                    <FieldRow label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} value={propertyOwnerData.date_of_birth} isMono />
                    <FieldRow label={t("Place of Birth", "የትውልድ ቦታ", "Bakka Dhalootaa")} value={propertyOwnerData.birth_place || propertyOwnerData.place_of_birth || propertyOwnerData.person?.place_of_birth} />
                    <FieldRow label={t("Fayda FIN / ID", "የፋይዳ ቁጥር / መታወቂያ", "Lakkoofsa Fayda FIN / ID")} value={propertyOwnerData.fayda_fin} isMono />
                    <FieldRow label={t("Phone Number", "ስልክ ቁጥር", "Lakkoofsa Bilbilaa")} value={propertyOwnerData.phone} isMono />
                    <FieldRow label={t("Nationality", "ዜግነት", "Lammummaa")} value={propertyOwnerData.nationality || "Ethiopian"} />
                    <FieldRow label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Gaa'elaa")} value={propertyOwnerData.marital_status} capitalize />
                    <FieldRow label={t("Occupation", "የሥራ መስክ", "Hojii")} value={propertyOwnerData.occupation || propertyOwnerData.person?.occupation} />
                    <FieldRow label={t("Ownership Type", "የባለቤትነት ዓይነት", "Gosa Abbaa Qabeenyummaa")} value={propertyOwnerData.ownership_type} capitalize />
                    <FieldRow label={t("Ownership Share", "የይዞታ ድርሻ", "Qooda Qabeenyaa")} value={propertyOwnerData.ownership_share} isMono />
                    
                    {propertyOwnerData.emergency_contact_name && (
                      <div className="pt-2 border-t border-slate-200">
                        <FieldRow label={t("Emergency Contact", "የአደጋ ጊዜ ተጠሪ", "Nama Yeroo Balaa Qunnamamu")} value={`${propertyOwnerData.emergency_contact_name} (${propertyOwnerData.emergency_contact_phone || '—'})`} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 text-center text-app-muted italic text-[11.5px]">
                    {t("No owner profile was submitted during cadastral survey.", "በመስክ ዳሰሳ ወቅት ምንም የባለይዞታ መረጃ አልተላከም።", "Yeroo daawwannaa kaadaastaraa ragaan abbaa qabeenyaa hin dhiyaanne.")}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: CITIZEN / CENTRAL RESIDENT REGISTRY DOSSIER */}
            <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
              <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
                <h2 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                  <IdCard size={14} className={isScenario2 ? "text-emerald-700" : !property?.property_type?.generates_residency_ledger ? "text-blue-700" : "text-app-accent"} /> 
                  {isScenario2 
                    ? t("2. Central Municipal Resident Dossier", "2. የማዕከላዊ ማዘጋጃ ቤት ነዋሪ መረጃ", "2. Galmee Eenyummaa Jiraataa Gidduugaleessaa")
                    : !property?.property_type?.generates_residency_ledger
                    ? t("2. Institutional Representative & Signatory Authority", "2. የተቋም ህጋዊ ወኪል እና የፈራሚነት ስልጣን", "2. Bakka Bu'aa Dhaabbataa Seeraa")
                    : t("2. Stakeholder Identity & Authority Dossier", "2. የባለይዞታ ማንነት እና የባለቤትነት ማረጋገጫ", "2. Ragaa Eenyummaa fi Abbaa Qabeenyummaa")
                  }
                </h2>
                {isScenario2 ? (
                  <span className="font-mono font-black text-[10px] text-emerald-800 uppercase">
                    {propertyOwnerData?.attached_resident_id || "VERIFIED CITIZEN"}
                  </span>
                ) : !property?.property_type?.generates_residency_ledger ? (
                  <span className="font-mono font-black text-[10px] text-blue-900 uppercase">
                    {propertyOwnerData?.fayda_fin || "REPRESENTATIVE"}
                  </span>
                ) : linkedRequests.length > 1 && (
                  <select
                    value={selectedRequestId || ''}
                    onChange={(e) => setSelectedRequestId(e.target.value ? Number(e.target.value) : null)}
                    className="text-[10px] bg-white text-app-dark border border-app-muted py-0.5 px-2 font-bold outline-none cursor-pointer"
                  >
                    {linkedRequests.map((req: any) => (
                      <option key={req.id} value={req.id}>
                        {req.request_data?.first_name} {req.request_data?.last_name} ({req.request_data?.fayda_fin})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-center">
                {isScenario2 && propertyOwnerData ? (
                  /* SCENARIO 2 DIRECT CITIZEN DOSSIER DISPLAY */
                  <div className="space-y-1">
                    <div className="mb-2 p-2 bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1">
                        <CheckCircle2 size={12} className="text-emerald-700" />
                        {t("Citizen Biometrics & Profile Verified", "የዜጋ ባዮሜትሪክ እና መረጃ ተረጋግጧል", "Eenyummaan Mirkanaa'eera")}
                      </span>
                      <span className="font-mono text-[9.5px] font-bold text-emerald-800">
                        {propertyOwnerData.kebele || "Gelan Primary Residence"}
                      </span>
                    </div>

                    <FieldRow 
                      label={t("Full Name", "ሙሉ ስም", "Maqaa Guutuu")} 
                      value={`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()} 
                      matchWith={`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()} 
                    />
                    <FieldRow 
                      label={t("Mother's Name", "የእናት ስም", "Maqaa Haadhaa")} 
                      value={propertyOwnerData.mother_name} 
                      matchWith={propertyOwnerData.mother_name} 
                    />
                    <FieldRow 
                      label={t("Gender", "ጾታ", "Saala")} 
                      value={propertyOwnerData.gender} 
                      matchWith={propertyOwnerData.gender} 
                      capitalize 
                    />
                    <FieldRow 
                      label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} 
                      value={propertyOwnerData.date_of_birth} 
                      matchWith={propertyOwnerData.date_of_birth} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Place of Birth", "የትውልድ ቦታ", "Bakka Dhalootaa")} 
                      value={propertyOwnerData.birth_place} 
                      matchWith={propertyOwnerData.birth_place} 
                    />
                    <FieldRow 
                      label={t("Fayda FIN / ID", "የፋይዳ ቁጥር / መታወቂያ", "Lakkoofsa Fayda FIN / ID")} 
                      value={propertyOwnerData.fayda_fin} 
                      matchWith={propertyOwnerData.fayda_fin} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Phone Number", "ስልክ ቁጥር", "Lakkoofsa Bilbilaa")} 
                      value={propertyOwnerData.phone} 
                      matchWith={propertyOwnerData.phone} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Nationality", "ዜግነት", "Lammummaa")} 
                      value={propertyOwnerData.nationality || "Ethiopian"} 
                      matchWith={propertyOwnerData.nationality || "Ethiopian"} 
                    />
                    <FieldRow 
                      label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Gaa'elaa")} 
                      value={propertyOwnerData.marital_status} 
                      matchWith={propertyOwnerData.marital_status} 
                      capitalize 
                    />
                    <FieldRow 
                      label={t("Occupation", "የሥራ መስክ", "Hojii")} 
                      value={propertyOwnerData.occupation} 
                      matchWith={propertyOwnerData.occupation} 
                    />
                    <FieldRow 
                      label={t("Holding Status", "የይዞታ ሁኔታ", "Haala Qabiyyee")} 
                      value={t("Secondary In-City Holding", "ሁለተኛ የከተማ ይዞታ", "Qabiyyee Magaalaa Lammaffaa")} 
                    />
                  </div>
                ) : !property?.property_type?.generates_residency_ledger && propertyOwnerData ? (
                  /* NON-RESIDENTIAL INSTITUTIONAL REPRESENTATIVE DOSSIER */
                  <div className="space-y-1">
                    <div className="mb-2 p-2.5 bg-blue-50 border border-blue-200 text-blue-950 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wide flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-blue-700" />
                        {t("Authorized Institutional Representative / Signatory", "የተቋም ህጋዊ ወኪል / ፈራሚ", "Bakka Bu'aa Dhaabbataa Seeraa")}
                      </span>
                      <span className="font-mono text-[9.5px] font-bold text-blue-800">
                        {propertyOwnerData.fayda_fin || "FAYDA FIN"}
                      </span>
                    </div>

                    <FieldRow 
                      label={t("Representative Name", "የወኪል ሙሉ ስም", "Maqaa Bakka Bu'aa")} 
                      value={`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()} 
                    />
                    <FieldRow 
                      label={t("Fayda FIN / National ID", "ፋይዳ FIN / ብሔራዊ መታወቂያ", "Fayda FIN / ID")} 
                      value={propertyOwnerData.fayda_fin} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Mobile Phone", "ስልክ ቁጥር", "Bilbila")} 
                      value={propertyOwnerData.phone} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Institutional Role / Position", "የተቋም የሥራ ኃላፊነት", "Gahee Dhaabbata")} 
                      value={propertyOwnerData.occupation || t("Principal / Institutional Director", "ርእሰ መምህር / የድርጅት ዳይሬክተር", "Daarektara / Barsiisaa")} 
                    />
                    <FieldRow 
                      label={t("Nationality", "ዜግነት", "Lammummaa")} 
                      value={propertyOwnerData.nationality || "Ethiopian"} 
                    />
                    <FieldRow 
                      label={t("Property Domicile Status", "የይዞታ መኖሪያ ሁኔታ", "Haala Jireenyaa")} 
                      value={t("Non-Residential Parcel (Zero Civil Domicile Created)", "መኖሪያ ያልሆነ ይዞታ (የመኖሪያ መዝገብ አይፈጠርም)", "Iddoo Jireenyaa Miti")} 
                    />
                    <FieldRow 
                      label={t("Civil Residence Linkage", "የግል መኖሪያ ትስስር", "Jireenya Dhuunfaa")} 
                      value={linkedResidentProfile?.primary_domicile_property ? `${linkedResidentProfile.primary_domicile_property.property_code} (${linkedResidentProfile.primary_domicile_property.jurisdiction || 'Primary Residence'})` : t("Independent Personal Domicile", "ገለልተኛ የግል መኖሪያ", "Jireenya Of Danda'e")} 
                    />
                  </div>
                ) : linkedRequests.length > 0 && selectedRequest ? (
                  <div className="space-y-1">
                    <FieldRow 
                      label={t("Full Name", "ሙሉ ስም", "Maqaa Guutuu")} 
                      value={`${reqData.first_name || ''} ${reqData.middle_name || ''} ${reqData.last_name || ''}`.trim()} 
                      matchWith={`${propertyOwnerData?.first_name || ''} ${propertyOwnerData?.middle_name || ''} ${propertyOwnerData?.last_name || ''}`.trim()} 
                    />
                    <FieldRow 
                      label={t("Mother's Name", "የእናት ስም", "Maqaa Haadhaa")} 
                      value={reqData.mother_name} 
                      matchWith={propertyOwnerData?.mother_name} 
                    />
                    <FieldRow 
                      label={t("Gender", "ጾታ", "Saala")} 
                      value={reqData.gender} 
                      matchWith={propertyOwnerData?.gender} 
                      capitalize 
                    />
                    <FieldRow 
                      label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} 
                      value={reqData.date_of_birth} 
                      matchWith={propertyOwnerData?.date_of_birth} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Place of Birth", "የትውልድ ቦታ", "Bakka Dhalootaa")} 
                      value={reqData.birth_place} 
                      matchWith={propertyOwnerData?.birth_place} 
                    />
                    <FieldRow 
                      label={t("Fayda FIN / ID", "የፋይዳ ቁጥር / መታወቂያ", "Lakkoofsa Fayda FIN / ID")} 
                      value={reqData.fayda_fin} 
                      matchWith={propertyOwnerData?.fayda_fin} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Phone Number", "ስልክ ቁጥር", "Lakkoofsa Bilbilaa")} 
                      value={reqData.phone} 
                      matchWith={propertyOwnerData?.phone} 
                      isMono 
                    />
                    <FieldRow 
                      label={t("Nationality", "ዜግነት", "Lammummaa")} 
                      value={reqData.nationality || "Ethiopian"} 
                      matchWith={propertyOwnerData?.nationality || "Ethiopian"} 
                    />
                    <FieldRow 
                      label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Gaa'elaa")} 
                      value={reqData.marital_status} 
                      matchWith={propertyOwnerData?.marital_status} 
                      capitalize 
                    />
                    <FieldRow 
                      label={t("Occupation", "የሥራ መስክ", "Hojii")} 
                      value={reqData.occupation} 
                      matchWith={propertyOwnerData?.occupation} 
                    />
                    <FieldRow 
                      label={t("Enrollment Type", "የምዝገባ ዓይነት", "Gosa Galmee")} 
                      value={selectedRequest.request_type?.replace('add_', '') || t("Primary Owner", "ዋና ባለይዞታ", "Abbaa Qabeenyaa")} 
                      capitalize 
                    />
                  </div>
                ) : propertyOwnerData ? (
                  /* SCENARIO 1: ON-SITE HOUSEHOLD RESIDENT (PENDING MUNICIPAL RESIDENT REGISTRATION) */
                  <div className="space-y-4">
                    {/* Status Alert Banner */}
                    <div className="p-3 bg-amber-50 border border-amber-300 text-amber-950">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                          <AlertCircle size={14} className="text-amber-700 shrink-0" />
                          {t("Citizen Not Yet Registered in Municipal Resident Ledger", "የዜጋው የመኖሪያ መዝገብ በማዘጋጃ ቤቱ ገና አልተመዘገበም", "Lammiin Kun Galmee Jiraattootaa Keessatti Hin Galmoofne")}
                        </span>
                        <span className="font-mono text-[9px] font-bold bg-amber-200/80 text-amber-900 px-1.5 py-0.5 uppercase">
                          {t("Awaiting Resident Desk", "የነዋሪ ምዝገባ በመጠባበቅ ላይ", "Galmee Eegaa")}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900/90 leading-relaxed font-medium">
                        {t(
                          "This owner was submitted under the On-Site Household Resident workflow. The citizen holds the Application Code below to complete their residency registration at the Kebele Resident Office.",
                          "ይህ ባለይዞታ በቦታው ላይ ነዋሪ (On-Site Resident) ተብሎ ተመዝግቧል። ዜጋው ከዚህ በታች የተሰጠውን የመተግበሪያ መለያ ኮድ በመያዝ በቀበሌው የነዋሪነት ምዝገባ ያጠናቅቃል።",
                          "Abbaan qabeenyaa kun akka jiraataa iddootti galmaa'eera. Koodii armaan gadii qabachuun galmee jiraattummaa ni xumura."
                        )}
                      </p>
                    </div>

                    {/* Application Reference & Tracking Metadata */}
                    <div className="space-y-1 bg-slate-50 p-3 border border-slate-200">
                      <div className="flex justify-between items-center py-1 border-b border-slate-200/80 text-[11.5px]">
                        <span className="font-bold text-app-muted text-[11px]">{t("Application Tracking Code", "የማመልከቻ መለያ ኮድ", "Koodii Iyyannoo")}:</span>
                        <span className="font-mono font-black text-app-accent text-[12px]">
                          {property?.full_code || `APP-${property?.id ? String(property.id).padStart(6, '0') : '000001'}`}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-b border-slate-200/80 text-[11.5px]">
                        <span className="font-bold text-app-muted text-[11px]">{t("Citizen Full Name (Survey)", "የዜጋ ሙሉ ስም (ዳሰሳ)", "Maqaa Lammii")}:</span>
                        <span className="font-bold text-app-dark">
                          {`${propertyOwnerData.first_name || ''} ${propertyOwnerData.middle_name || ''} ${propertyOwnerData.last_name || ''}`.trim()}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-b border-slate-200/80 text-[11.5px]">
                        <span className="font-bold text-app-muted text-[11px]">{t("National ID / Fayda FIN", "የፋይዳ FIN / ብሔራዊ መታወቂያ", "Fayda FIN")}:</span>
                        <span className="font-mono font-bold text-app-dark">
                          {propertyOwnerData.fayda_fin || t("Pending Capture", "በመጠባበቅ ላይ", "Eeggataarra")}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 border-b border-slate-200/80 text-[11.5px]">
                        <span className="font-bold text-app-muted text-[11px]">{t("Release Letter / Ref #", "የመልቀቂያ ደብዳቤ / መለያ ቁጥር", "Lakk. Xalayaa")}:</span>
                        <span className="font-mono font-bold text-app-dark">
                          {propertyOwnerData.kebele_release_letter_ref || propertyOwnerData.kebele_id || "—"}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1 text-[11.5px]">
                        <span className="font-bold text-app-muted text-[11px]">{t("Assigned Residence Node", "የተመደበበት የመኖሪያ ክልል", "Aangoo Jireenyaa")}:</span>
                        <span className="font-bold text-app-dark">
                          {property?.jurisdiction_snapshot?.parent_name_at_registration || property?.jurisdiction_snapshot?.jurisdiction_name_at_registration || propertyOwnerData.kebele || "Gelan Woreda 01"}
                        </span>
                      </div>
                    </div>

                    {/* Workflow Verification Independence Note */}
                    <div className="p-2.5 bg-slate-100 border border-slate-300 text-[11px] text-app-muted font-medium flex items-center justify-between gap-3">
                      <span>
                        {t(
                          "Property cadastral ownership & surveyor data can be reviewed and approved independently.",
                          "የይዞታው ካዳስተር መረጃ እና ባለቤትነት በቀጥታ ተረጋግጦ ሊጸድቅ ይችላል።",
                          "Ragaan kaadaastaraa fi abbummaa qabeenyaa of danda'ee mirkanaa'uu danda'a."
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/la/dashboard/residents/new?property_id=${property.id}&draft_code=${encodeURIComponent(property.full_code || `APP-${String(property.id).padStart(6, '0')}`)}`)}
                        className="shrink-0 px-2.5 py-1 text-[10.5px] font-bold text-white bg-app-dark hover:bg-app-dark/80 transition-colors uppercase tracking-wider rounded-none cursor-pointer"
                      >
                        {t("Resident Desk →", "የነዋሪዎች ገጽ →", "Gara Jiraattootaatti →")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-app-muted text-[11.5px]">
                    {t("No stakeholder identity submitted for this parcel.", "ለዚህ ይዞታ የቀረበ የባለድርሻ መረጃ የለም።", "Ragaan abbaa qabeenyaa hin dhiyaanne.")}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* LOWER SECTION: DEDICATED EVIDENCE & DOCUMENT VALIDATION */}
          {(selectedRequest || isScenario2 || propertyOwnerData) && (
            <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
              <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
                <h3 className="text-[11.5px] font-black uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-app-accent" /> {t("Document & Biometric Evidence Comparison", "የሰነድ እና የባዮሜትሪክ ማስረጃ ንፅፅር", "Walbira Qabiinsa Ragaa Sanadaa fi Baayoomitiriikii")}
                </h3>
                <span className="text-[10px] text-app-dark font-mono font-bold uppercase tracking-wider">
                  {isScenario2 ? t("Verified Central Dossier", "የተረጋገጠ ማዕከላዊ ሰነድ", "Sanada Mirkanaa'e") : t("Dual-Stage Evidence Match", "የሁለት ደረጃ ማስረጃ ንፅፅር", "Walbira Qabiinsa Sadarkaa Lamaa")}
                </span>
              </div>

              <div className="p-4 space-y-3">
                {evidenceList.map((item, idx) => (
                  <EvidenceRowCard
                    key={idx}
                    item={item}
                    onZoomSideBySide={() => setPreviewComparison(item)}
                  />
                ))}

                {/* Cadastral Boundary Survey Map Row */}
                <div className="border border-app-muted/30 bg-slate-50 flex flex-col">
                  <div className="bg-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
                    <h4 className="text-[11px] font-black text-app-dark uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 size={13} className="text-app-accent" /> {t("Cadastral Boundary Map & Plot Survey Plan", "የካዳስተር ድንበር ካርታ እና የቦታ ፕላን", "Kaartaa Daangaa Kaadaastaraa fi Pilaanii Lafaa")}
                    </h4>
                    {property?.boundary_map_path && (
                      <button
                        type="button"
                        onClick={() => setPreviewComparison({
                          title: t("Cadastral Boundary Map & Plot Plan", "የካዳስተር ድንበር ካርታ እና የቦታ ፕላን", "Kaartaa Daangaa Kaadaastaraa fi Pilaanii Lafaa"),
                          leftLabel: t("Surveyor Cadastral Drawing", "የሰርቬየር ካዳስተር ስዕል", "Fakkii Kaadaastaraa"),
                          leftUrl: resolveMediaUrl(property.boundary_map_path),
                          rightLabel: t("Surveyor Plot Layout Spec", "የቦታው አቀማመጥ ዝርዝር", "Ibsa Pilaanii"),
                          rightUrl: resolveMediaUrl(property.boundary_map_path),
                        })}
                        className="flex items-center gap-1 px-2 py-0.5 bg-app-dark hover:bg-black text-white text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        <Maximize2 size={10} />
                        <span>{t("Zoom Plan", "ፕላኑን አጉላ", "Pilaanii Guddisi")}</span>
                      </button>
                    )}
                  </div>

                  <div className="p-3">
                    <div className="h-44 border border-app-muted/20 bg-white flex items-center justify-center overflow-hidden relative group">
                      {property?.boundary_map_path ? (
                        <>
                          <img
                            src={resolveMediaUrl(property.boundary_map_path)}
                            alt="Boundary Map"
                            className="max-w-full max-h-full object-contain p-2"
                          />
                          <button
                            type="button"
                            onClick={() => setPreviewComparison({
                              title: t("Cadastral Boundary Map & Plot Plan", "የካዳስተር ድንበር ካርታ እና የቦታ ፕላን", "Kaartaa Daangaa Kaadaastaraa fi Pilaanii Lafaa"),
                              leftLabel: t("Surveyor Cadastral Drawing", "የሰርቬየር ካዳስተር ስዕል", "Fakkii Kaadaastaraa"),
                              leftUrl: resolveMediaUrl(property.boundary_map_path),
                              rightLabel: t("Surveyor Plot Layout Spec", "የቦታው አቀማመጥ ዝርዝር", "Ibsa Pilaanii"),
                              rightUrl: resolveMediaUrl(property.boundary_map_path),
                            })}
                            className="absolute inset-0 bg-app-dark/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase gap-1.5 cursor-pointer"
                          >
                            <Maximize2 size={13} />
                            <span>{t("Enlarge Cadastral Map", "የካዳስተር ካርታውን አጉላ", "Kaartaa Guddisi")}</span>
                          </button>
                        </>
                      ) : (
                        <div className="text-center p-4 text-app-muted">
                          <FileText size={20} className="mx-auto mb-1 opacity-40" />
                          <span className="text-[9.5px] font-bold uppercase tracking-wider block">{t("No Cadastral Map File Uploaded", "ምንም የካዳስተር ካርታ ፋይል አልተጫነም", "Faayilli Kaartaa Hin Fe'amne")}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Approval & Action Bar for Scenario 1 & 2 */}
                {property?.status === 'active' || property?.is_verified ? (
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div className="p-3 bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={18} className="text-app-success shrink-0" />
                        <div>
                          <p className="text-[11.5px] font-black uppercase text-app-success">
                            {t("Application Approved & Verified", "ማመልከቻው ጸድቋል እና ተረጋግጧል", "Iyyannoon Mirkanaa'eera")}
                          </p>
                          <p className="text-[10.5px] text-emerald-800">
                            {t("This property is active in the municipal cadastre. All title deed and digital ID records are issued.", "ይህ ይዞታ በማዘጋጃ ቤት ካዳስተር ውስጥ ነቅቷል። የይዞታ ደብተር እና ዲጂታል መታወቂያ ተሰጥቷል።", "Qabeenyi kun kaadaastara keessatti hojii irra jira.")}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.open(`/la/dashboard/properties/${property.id}`, '_blank')}
                        className="px-4 py-2 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1.5 shadow-xs"
                      >
                        <Building2 size={13} />
                        <span>{t("Open Cadastre Record", "የይዞታ መዝገቡን ክፈት", "Qabeenya Bani")} →</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-app-muted uppercase tracking-wider block mb-1">
                        {t("Registrar Approval Notes / Endorsement Remarks", "የመዝጋቢው ማረጋገጫ ማስታወሻ / አስተያየት", "Yaada Mirkaneessa Registrar")}
                      </label>
                      <textarea
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        placeholder={t("Enter official registrar remarks, endorsement stamp details, or notes...", "ይፋዊ የመዝጋቢ አስተያየት ወይም ማስታወሻ ያስገቡ...", "Yaada mirkaneessaa galchaa...")}
                        rows={2}
                        className="w-full p-2.5 text-[11.5px] border border-app-muted/30 bg-white rounded-none outline-none focus:border-app-accent text-app-dark"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setShowRejectModal(true)}
                        disabled={rejectMut.isPending || approveMut.isPending}
                        className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-app-accent-dark bg-white hover:bg-red-50 border border-red-300 disabled:opacity-50 transition-colors rounded-none cursor-pointer flex items-center gap-1.5"
                      >
                        <XCircle size={13} />
                        <span>{t("Reject / Return for Amendment", "ውድቅ አድርግ / ለማሻሻያ መልስ", "Kufaa Taasisi / Sirreeffamaaf Deebisi")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={approveMut.isPending || rejectMut.isPending}
                        className="px-5 py-2 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-50 transition-colors rounded-none cursor-pointer shadow-xs flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={13} />
                        <span>
                          {approveMut.isPending 
                            ? t("Activating Cadastre & Ownership...", "ይዞታ እና ባለቤትነት በማጽደቅ ላይ...", "Qabiyyee Mirkaneessaa Jira...") 
                            : isScenario2
                              ? t("Approve Property & In-City Secondary Holding", "ይዞታውን እና ተጨማሪ ይዞታውን አጽድቅ", "Qabiyyee Dabalataa Mirkaneessi")
                              : !property?.property_type?.generates_residency_ledger
                                ? t("Approve Institutional Property & Stakeholder", "የተቋም ይዞታ እና ባለድርሻ አጽድቅ", "Qabiyyee Dhaabbataa Mirkaneessi")
                                : t("Approve Property & Title Deed", "ይዞታውን እና የባለቤትነት ሰነዱን አጽድቅ", "Qabiyyee fi Waraqaa Qabiyyee Mirkaneessi")
                          }
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── REJECTION MODAL ── */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 bg-app-dark/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-app-muted max-w-md w-full p-5 space-y-4 shadow-2xl rounded-none">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-[12px] font-black text-app-accent-dark uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle size={15} /> {t("Reject Verification Application", "የማረጋገጫ ማመልከቻን ውድቅ አድርግ", "Iyyannoo Mirkaneessaa Kufaa Taasisi")}
              </h4>
              <button onClick={() => setShowRejectModal(false)} className="text-app-muted hover:text-app-dark cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <p className="text-[11px] text-app-dark">
              {t("Please state the specific reason for rejecting this verification or returning it for citizen correction:", "ይህን ማረጋገጫ ውድቅ ያደረጉበትን ወይም ለዜጋው ማሻሻያ የመለሱበትን ምክንያት ይግለጹ፡", "Sababa iyyannoon kun kufaa itti ta'e ykn sirreeffamaaf deebi'e ibsaa:")}
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={t("e.g. Fayda FIN mismatch, missing marital document, unclear land title deed scan...", "ለምሳሌ፡ የፋይዳ ቁጥር አለመዛመድ፣ የጋብቻ ሰነድ አለመኖር፣ ግልጽ ያልሆነ የይዞታ ደብተር...", "fk. Lakkoofsi Fayda walhinsimne, sanadii gaa'elaa dhabamuu...")}
              rows={3}
              className="w-full p-2.5 text-[11.5px] border border-app-muted/40 bg-white rounded-none outline-none focus:border-app-accent-dark text-app-dark"
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer"
              >
                {t("Cancel", "ሰርዝ", "Haqi")}
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={rejectMut.isPending || !rejectionReason.trim()}
                className="px-4 py-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent-dark hover:bg-red-800 disabled:opacity-50 transition-colors rounded-none cursor-pointer shadow-xs"
              >
                {rejectMut.isPending ? t("Submitting...", "በመላክ ላይ...", "Ergaa Jira...") : t("Confirm Rejection", "ውድቅ ማድረጉን አረጋግጥ", "Kufaa Taasisuu Mirkaneessi")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SUCCESS MODAL ── */}
      <ApprovalSuccessModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          onBack();
        }}
        data={successData}
      />

      {/* ── SIDE-BY-SIDE ZOOM COMPARISON MODAL (SCENARIO 1 & 2) ── */}
      {previewComparison && (
        <SideBySideZoomModal
          item={previewComparison}
          onClose={() => setPreviewComparison(null)}
        />
      )}

      {/* ── SINGLE DOCUMENT ZOOM MODAL (SCENARIO 3 & DIRECT REVIEWS) ── */}
      {previewSingleDoc && (
        <SingleDocumentZoomModal
          doc={previewSingleDoc}
          onClose={() => setPreviewSingleDoc(null)}
        />
      )}
    </div>
  );
}

