import * as React from "react";
import { 
  QrCode, 
  Search, 
  ShieldCheck, 
  LayoutGrid, 
  Home, 
  Briefcase, 
  Eye, 
  Printer, 
  Users,
  Table as TableIcon,
  Download,
  ExternalLink,
  MapPin,
  Calendar,
  Building2,
  Phone
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useDigitalIdentities } from "@/hooks/useResidents";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import { Breadcrumb, type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import DigitalIdVerificationModal from "./DigitalIdVerificationModal";
import DigitalIdBatchPrinterModal from "./DigitalIdBatchPrinterModal";

const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || "http://127.0.0.1:8000";

function resolveMediaUrl(path?: string | null): string {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return "";
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, "");
  if (clean.startsWith("storage/")) {
    return `${ASSET_BASE}/${clean}`;
  }
  return `${ASSET_BASE}/storage/${clean}`;
}

// ─── Deterministic Vector Barcode Component ──────────────────────────────────
function IdBarcode({ code }: { code: string }) {
  const cleanCode = code || "ET-RS-2026-000001";
  const barPattern: number[] = [];
  barPattern.push(2, 1, 1, 2);
  for (let i = 0; i < cleanCode.length; i++) {
    const c = cleanCode.charCodeAt(i);
    barPattern.push((c % 3) + 1);
    barPattern.push(((c >> 1) % 2) + 1);
    barPattern.push(((c >> 2) % 3) + 1);
    barPattern.push((c % 2) + 1);
  }
  barPattern.push(2, 1, 1, 2);

  let cursor = 2;
  const rects: { x: number; width: number }[] = [];
  for (let i = 0; i < barPattern.length; i++) {
    const width = barPattern[i];
    if (i % 2 === 0) {
      rects.push({ x: cursor, width });
    }
    cursor += width + 1;
  }

  return (
    <div className="flex flex-col items-center w-full">
      <svg
        className="w-full h-5"
        viewBox={`0 0 ${cursor + 4} 22`}
        preserveAspectRatio="none"
      >
        <rect x="0" y="0" width={cursor + 4} height="22" fill="#ffffff" />
        {rects.map((r, idx) => (
          <rect key={idx} x={r.x} y="0" width={r.width} height="22" fill="#003049" />
        ))}
      </svg>
      <span className="font-mono font-bold text-[7.5px] tracking-[0.5px] text-app-dark mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
        {cleanCode}
      </span>
    </div>
  );
}

// ─── Fayda Sovereign Digital ID Card (System Compliant) ───────────────────────
export function SovereignIdCard({ 
  identity, 
  onView,
  onPrint
}: { 
  identity: any; 
  onView: () => void; 
  onPrint: () => void;
}) {
  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = systemRoot?.name || "Gelan City";
  const adminLabel = systemRoot?.name ? `${systemRoot.name} Administration` : "Gelan City Administration";

  const person = identity.person || {};
  const residency = identity.residency_record;
  const photoUrl = resolveMediaUrl(person.photo_path || person.photo_url || person.photo || identity.photo_path);
  const propertyCode = residency?.property?.full_code ?? "—";
  const scanUrl = `${window.location.origin}/la/verify/${identity.qr_token}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-app-muted/40 rounded-none shadow-xs flex flex-col justify-between overflow-hidden relative group hover:border-app-dark transition-all"
    >
      {/* ── Top Ethiopian Flag Strip ── */}
      <div className="flex h-1.5 w-full">
        <div className="flex-1 bg-app-success" />
        <div className="flex-1 bg-[#f59e0b]" />
        <div className="flex-1 bg-app-accent" />
      </div>

      {/* ── Card Header ── */}
      <div className="bg-app-dark px-3.5 py-2.5 flex items-center justify-between border-b border-app-dark/90">
        <div className="flex items-center gap-2">
          <img src="/gelan_logo.png" alt={jurisdictionName} className="w-6 h-6 brightness-0 invert opacity-90 object-contain" />
          <div>
            <p className="text-[8px] font-black text-white/50 uppercase tracking-[0.15em] leading-none">{adminLabel}</p>
            <p className="text-[10.5px] font-black text-white uppercase tracking-wider leading-tight mt-0.5">Resident Digital ID</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-app-dark px-2 py-0.5 border border-app-muted/30">
          <ShieldCheck size={11} className="text-emerald-400" />
          <span className="text-[8.5px] font-black text-emerald-400 uppercase tracking-wider">Verified</span>
        </div>
      </div>

      {/* ── Card Body ── */}
      <div className="p-3.5 flex gap-3.5 bg-white">
        {/* Left: Photo & Barcode */}
        <div className="shrink-0 flex flex-col items-center gap-2 w-24">
          <div className="w-24 h-28 bg-slate-100 border border-app-muted/40 overflow-hidden flex items-center justify-center relative">
            {photoUrl ? (
              <img src={photoUrl} alt="ID Photo" className="w-full h-full object-cover object-top" />
            ) : (
              <div className="text-center p-2 text-app-muted">
                <QrCode size={24} className="mx-auto mb-1 opacity-40" />
                <span className="text-[7.5px] font-bold uppercase tracking-wider block">No Photo</span>
              </div>
            )}
          </div>

          <div className="w-full">
            <IdBarcode code={identity.resident_id_number} />
          </div>
        </div>

        {/* Right: Personal & Residency Data */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Full Name */}
          <div>
            <p className="text-[7.5px] font-black text-app-muted uppercase tracking-widest leading-none">Full Legal Name</p>
            <p className="text-[12.5px] font-black text-app-dark uppercase leading-tight tracking-tight mt-0.5 truncate">
              {person.first_name || '—'} {person.middle_name || ''} {person.last_name || ''}
            </p>
          </div>

          {/* Resident ID Badge */}
          <div className="bg-slate-100 border-l-[3px] border-app-accent px-2.5 py-1">
            <p className="text-[7px] font-black text-app-muted uppercase tracking-widest leading-none">Digital Resident ID</p>
            <p className="text-[11.5px] font-black text-app-dark font-mono tracking-wider leading-none mt-0.5">
              {identity.resident_id_number}
            </p>
          </div>

          {/* Details 2-Column Grid */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 pt-0.5 text-[10.5px]">
            <div>
              <p className="text-[7.5px] font-bold text-app-muted uppercase tracking-wider">Gender</p>
              <p className="font-bold text-app-dark capitalize text-[10px]">{person.gender || "—"}</p>
            </div>
            <div>
              <p className="text-[7.5px] font-bold text-app-muted uppercase tracking-wider">Fayda FIN</p>
              <p className="font-bold text-app-dark font-mono text-[9.5px] truncate">{person.fayda_fin || "—"}</p>
            </div>
            <div>
              <p className="text-[7.5px] font-bold text-app-muted uppercase tracking-wider">Date of Birth</p>
              <p className="font-bold text-app-dark font-mono text-[9.5px]">
                {person.date_of_birth ? new Date(person.date_of_birth).toLocaleDateString("en-GB") : "—"}
              </p>
            </div>
            <div>
              <p className="text-[7.5px] font-bold text-app-muted uppercase tracking-wider">Nationality</p>
              <p className="font-bold text-app-dark text-[10px] truncate">{person.nationality || "Ethiopian"}</p>
            </div>
          </div>

          {/* Property Cadastre Link */}
          <div className="flex items-center gap-1.5 pt-1.5 border-t border-[#edf2f4]">
            <Building2 size={11} className="text-app-accent shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[7px] font-black text-app-muted uppercase tracking-widest">Cadastre Code</p>
              <p className="text-[10px] font-mono font-bold text-app-dark truncate">{propertyCode}</p>
            </div>
            {identity.digital_id_type && (
              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 bg-slate-100 text-app-dark uppercase tracking-wider shrink-0">
                {identity.digital_id_type.replace('_', ' ')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Card Action Footer ── */}
      <div className="bg-slate-50 border-t border-app-muted/20 px-3.5 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3 text-[9.5px]">
          <div>
            <span className="text-app-muted font-bold uppercase text-[7.5px] block">Issued</span>
            <span className="font-mono font-bold text-app-dark">
              {identity.issued_at ? new Date(identity.issued_at).toLocaleDateString("en-GB") : "—"}
            </span>
          </div>
          <div>
            <span className="text-app-muted font-bold uppercase text-[7.5px] block">Expires</span>
            <span className="font-mono font-bold text-app-accent">
              {identity.expires_at ? new Date(identity.expires_at).toLocaleDateString("en-GB") : "—"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <a
            href={scanUrl}
            target="_blank"
            rel="noreferrer"
            className="p-1 text-app-dark hover:text-white hover:bg-app-dark border border-app-muted/30 transition-colors"
            title="Verify Public Token"
          >
            <ExternalLink size={12} />
          </a>
          <button
            onClick={onPrint}
            className="p-1 text-app-dark hover:text-white hover:bg-app-dark border border-app-muted/30 transition-colors cursor-pointer"
            title="Print ID Card"
          >
            <Printer size={12} />
          </button>
          <button
            onClick={onView}
            className="px-2 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
          >
            View Details
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Digital IDs Management Page ─────────────────────────────────────────
export default function DigitalIdsPage() {
  const navigate = useNavigate();
  const [showVerifyModal, setShowVerifyModal] = React.useState(false);
  const [showBatchPrintModal, setShowBatchPrintModal] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Debounce search
  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Query filter
  const filterParams = React.useMemo(() => {
    const params: any = {};
    if (selectedType !== "all") {
      params.type = selectedType;
    }
    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }
    return params;
  }, [selectedType, debouncedSearch]);

  const { data, isLoading, refetch } = useDigitalIdentities(filterParams);
  const ids: any[] = data?.data ?? [];
  const total: number = data?.total ?? ids.length;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", code: "dash", onClick: () => navigate("/la/dashboard") },
    { label: "Identity & Civil Registry", code: "registry" },
    { label: "Digital Resident IDs", code: "digital_ids", isLast: true },
  ];

  // DataTable columns definition
  const tableColumns: ColumnDef<any>[] = [
    {
      id: "id_number",
      header: "Resident ID Number",
      sortable: true,
      cell: (row) => (
        <div className="text-left">
          <span className="font-mono font-black text-[12px] text-app-dark block truncate">
            {row.resident_id_number}
          </span>
          <span className="text-[9.5px] font-mono text-app-muted block">
            Token: {row.qr_token?.substring(0, 10)}...
          </span>
        </div>
      ),
    },
    {
      id: "citizen",
      header: "Citizen Legal Profile",
      cell: (row) => {
        const p = row.person;
        return (
          <div className="text-left min-w-0">
            <span className="text-[11.5px] font-bold text-app-dark block truncate">
              {p?.first_name || '—'} {p?.middle_name || ''} {p?.last_name || ''}
            </span>
            <span className="text-[9.5px] font-mono text-app-muted block">
              {p?.fayda_fin ? `FIN: ${p.fayda_fin}` : "No Fayda FIN"} • {p?.gender || 'N/A'}
            </span>
          </div>
        );
      },
    },
    {
      id: "property",
      header: "Registered Cadastre",
      cell: (row) => (
        <span className="font-mono font-bold text-[11px] text-app-dark text-left block truncate">
          {row.residency_record?.property?.full_code || `APP-${String(row.residency_record?.property_id || '').padStart(6, '0')}` || "—"}
        </span>
      ),
    },
    {
      id: "type",
      header: "Credential Type",
      cell: (row) => (
        <span className="font-mono font-bold text-[10px] text-app-dark uppercase text-left block">
          {(row.digital_id_type || 'Residential').replace('_', ' ')}
        </span>
      ),
    },
    {
      id: "issued",
      header: "Issuance & Status",
      cell: (row) => (
        <div className="text-left">
          <span className="font-mono font-bold text-[10px] text-app-success uppercase tracking-wider block">
            ● Active Verified
          </span>
          <span className="text-[9.5px] font-mono text-app-muted block">
            {row.issued_at ? new Date(row.issued_at).toLocaleDateString("en-GB") : "—"}
          </span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      className: "w-32 text-right",
      headerClassName: "text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => navigate(`/la/dashboard/digital-ids/${row.id}`)}
            className="px-2.5 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[10px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer shadow-xs"
          >
            View
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full max-w-full space-y-3 pb-8 text-[12px]">
      {/* ── 1. BREADCRUMB ── */}
      <Breadcrumb items={breadcrumbs} />

      {/* ── 2. HEADER BANNER (NO CONTAINER BORDER) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-1">
        <div>
          <h1 className="text-[13px] font-black tracking-wider uppercase leading-none text-app-dark">
            DIGITAL RESIDENT IDENTITY CREDENTIALS
          </h1>
          <p className="text-[10px] text-app-muted mt-0.5">
            Cryptographically signed Fayda-style resident identity credentials with PKI QR verification codes and CR80 badge issuance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowVerifyModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-colors rounded-none cursor-pointer shadow-xs"
          >
            <ShieldCheck size={13} className="text-app-success" />
            <span>Verify Token</span>
          </button>

          <button
            onClick={() => setShowBatchPrintModal(true)}
            disabled={ids.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Printer size={13} />
            <span>Batch CR80 Print</span>
          </button>
        </div>
      </div>

      {/* ── 3. FILTER & TOOLBAR BAR ── */}
      <div className="bg-white border border-app-muted/30 p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Left: Search & Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Name, FIN, or ID..."
              className="pl-8 pr-3 py-1.5 bg-slate-50 border border-app-muted/30 text-[11.5px] text-app-dark outline-none focus:border-app-accent w-64 rounded-none"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-app-muted/30 text-[11px] font-bold text-app-dark outline-none focus:border-app-accent rounded-none cursor-pointer"
          >
            <option value="all">All Credential Types</option>
            <option value="owner_residential">Residential Primary Owners</option>
            <option value="owner_institutional">Institutional / Commercial</option>
            <option value="secondary_residents">Secondary / Co-Residents</option>
          </select>
        </div>

        {/* Right: View Mode Toggle & Counter */}
        <div className="flex items-center gap-3">
          <div className="text-[10.5px] font-mono text-app-muted">
            Showing <span className="font-bold text-app-dark">{ids.length}</span> of <span className="font-bold text-app-dark">{total}</span> issued
          </div>

          <div className="flex items-center border border-app-muted/30 bg-white">
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 transition-colors cursor-pointer ${
                viewMode === "cards" ? "bg-app-dark text-white" : "text-app-muted hover:text-app-dark"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid size={13} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 transition-colors cursor-pointer ${
                viewMode === "table" ? "bg-app-dark text-white" : "text-app-muted hover:text-app-dark"
              }`}
              title="Table View"
            >
              <TableIcon size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. CONTENT VIEW (CARDS OR DATATABLE) ── */}
      {isLoading ? (
        <div className="p-16 text-center text-app-muted font-bold text-[12px] bg-white border border-app-muted/30">
          Loading sovereign digital identities...
        </div>
      ) : ids.length === 0 ? (
        <div className="py-20 text-center bg-white border border-dashed border-app-muted/40">
          <QrCode size={40} className="mx-auto text-app-muted mb-2 opacity-40" />
          <h3 className="text-[12px] font-black text-app-dark uppercase tracking-wider">No Digital Resident IDs Found</h3>
          <p className="text-[11px] text-app-muted mt-1 max-w-sm mx-auto">
            Digital IDs are automatically issued when crosscheck verifications are approved in the Verification Hub.
          </p>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {ids.map((identity) => (
            <SovereignIdCard
              key={identity.id}
              identity={identity}
              onView={() => navigate(`/la/dashboard/digital-ids/${identity.id}`)}
              onPrint={() => navigate(`/la/dashboard/digital-ids/${identity.id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-app-muted/30 shadow-xs">
          <DataTable
            data={ids}
            columns={tableColumns}
            getRowId={(row) => row.id}
            isLoading={isLoading}
            showCheckbox={false}
          />
        </div>
      )}

      {/* ── 5. MODALS ── */}
      <DigitalIdVerificationModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
      />

      <DigitalIdBatchPrinterModal
        isOpen={showBatchPrintModal}
        onClose={() => setShowBatchPrintModal(false)}
        identities={ids}
      />
    </div>
  );
}
