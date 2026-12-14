import * as React from "react";
import { QrCode, Search, Download, ShieldCheck, User, MapPin, Briefcase, ExternalLink, Printer } from "lucide-react";
import { useDigitalIdentities } from "../../../../hooks/useResidents";
import { motion } from "framer-motion";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";
import DigitalIdVerificationModal from "./DigitalIdVerificationModal";
import DigitalIdBatchPrinterModal from "./DigitalIdBatchPrinterModal";

const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || "http://localhost:8000";

// ─── Fayda-Style ID Card ──────────────────────────────────────────────────────

export function FaydaIdCard({ identity }: { identity: any }) {
  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = systemRoot?.name || "Gelan City";
  const adminLabel = systemRoot?.name ? `${systemRoot.name} Administration` : "Gelan City Administration";

  const person = identity.person;
  const residency = identity.residency_record;
  // DigitalIdResource returns photo_url already resolved; fall back to building from photo_path
  const photoUrl = person?.photo_url || (person?.photo_path ? `${ASSET_BASE}/storage/${person.photo_path}` : null);
  const propertyCode = residency?.property?.full_code ?? "—";

  const scanUrl = `${window.location.origin}/la/verify/${identity.qr_token}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden shadow-lg border border-slate-200 w-full font-sans"
    >
      {/* ── Card: Ethiopian flag-inspired header strip ── */}
      <div className="flex h-2">
        <div className="flex-1 bg-green-600" />
        <div className="flex-1 bg-amber-400" />
        <div className="flex-1 bg-red-600" />
      </div>

      {/* ── Card Header ── */}
      <div className="bg-[#062645] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/gelan_logo.png" alt={jurisdictionName} className="w-7 h-7 brightness-0 invert opacity-90" />
          <div>
            <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.2em]">{adminLabel}</p>
            <p className="text-[11px] font-black text-white uppercase tracking-widest">Resident Digital ID</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-emerald-400" />
          <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider">Verified</span>
        </div>
      </div>

      {/* ── Card Body ── */}
      <div className="bg-white p-4 flex gap-4">
        {/* Photo */}
        <div className="shrink-0 flex flex-col items-center gap-2">
          <div className="w-20 h-24 bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center">
            {photoUrl ? (
              <img src={photoUrl} alt="ID Photo" className="w-full h-full object-cover object-top" />
            ) : (
              <User size={32} className="text-slate-300" />
            )}
          </div>
          {/* QR Code */}
          <div className="w-20 h-20 bg-white border border-slate-100 flex items-center justify-center p-1 relative group">
            {identity.qr_image_url ? (
              <img src={identity.qr_image_url} alt="QR" className="w-full h-full" />
            ) : (
              <QrCode size={40} className="text-slate-200" />
            )}
            <a
              href={scanUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute inset-0 bg-black/60 hidden group-hover:flex items-center justify-center"
            >
              <ExternalLink size={14} className="text-white" />
            </a>
          </div>
          <p className="text-[7px] font-mono font-bold text-slate-400 uppercase text-center leading-tight">
            {identity.qr_token?.substring(0, 12)}...
          </p>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Name */}
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Full Name</p>
            <p className="text-[15px] font-black text-[#062645] uppercase leading-tight tracking-tight">
              {person?.first_name} {person?.middle_name} {person?.last_name}
            </p>
          </div>

          {/* Resident ID */}
          <div className="bg-[#062645] px-3 py-1.5 inline-block">
            <p className="text-[8px] font-black text-white/40 uppercase tracking-widest">Resident ID No.</p>
            <p className="text-[13px] font-black text-white font-mono tracking-widest">{identity.resident_id_number}</p>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1">
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Gender</p>
              <p className="text-[11px] font-bold text-slate-700 capitalize">{person?.gender || "—"}</p>
            </div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Nationality</p>
              <p className="text-[11px] font-bold text-slate-700">{person?.nationality || "Ethiopian"}</p>
            </div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Date of Birth</p>
              <p className="text-[11px] font-bold text-slate-700">
                {person?.date_of_birth ? new Date(person.date_of_birth).toLocaleDateString("en-GB") : "—"}
              </p>
            </div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fayda FIN</p>
              <p className="text-[11px] font-bold text-slate-700 font-mono">{person?.fayda_fin || "—"}</p>
            </div>
          </div>

          {/* Property Row */}
          <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
            <MapPin size={10} className="text-slate-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Registered Property</p>
              <p className="text-[11px] font-bold text-[#062645] font-mono">{propertyCode}</p>
            </div>
            {residency?.residency_type && (
              <span className="text-[8px] font-black px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 uppercase tracking-wider shrink-0">
                {residency.residency_type}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Card Footer ── */}
      <div className="bg-slate-50 border-t border-slate-100 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Issued</p>
            <p className="text-[10px] font-bold text-slate-700">
              {identity.issued_at ? new Date(identity.issued_at).toLocaleDateString("en-GB") : "—"}
            </p>
          </div>
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Expires</p>
            <p className="text-[10px] font-bold text-red-600">
              {identity.expires_at ? new Date(identity.expires_at).toLocaleDateString("en-GB") : "—"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={scanUrl}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white border border-transparent hover:border-slate-200 rounded transition-all"
            title="View public verification page"
          >
            <ExternalLink size={13} />
          </a>
          <button
            onClick={() => window.print()}
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white border border-transparent hover:border-slate-200 rounded transition-all"
            title="Print ID"
          >
            <Download size={13} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DigitalIdList() {
  const [search, setSearch] = React.useState("");
  const [showVerifyModal, setShowVerifyModal] = React.useState(false);
  const [showBatchPrintModal, setShowBatchPrintModal] = React.useState(false);
  const { data, isLoading } = useDigitalIdentities({ search: search || undefined });

  const ids: any[] = data?.data ?? [];

  return (
    <div className="space-y-5">
      {/* Verification & Batch Print Modals */}
      <DigitalIdVerificationModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
      />
      <DigitalIdBatchPrinterModal
        isOpen={showBatchPrintModal}
        onClose={() => setShowBatchPrintModal(false)}
        identities={ids}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-black text-[#0d2137] uppercase tracking-tight">Digital Resident IDs</h1>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            Ethiopian Fayda-style digital identity credentials & PKI QR signatures
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowVerifyModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 transition-colors rounded shadow-xs"
          >
            <ShieldCheck size={14} />
            <span>Verify Credential</span>
          </button>
          <button
            onClick={() => setShowBatchPrintModal(true)}
            disabled={ids.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-bold text-[#1a56db] bg-blue-50 border border-[#c5d6f0] hover:bg-blue-100 transition-colors rounded shadow-xs disabled:opacity-50"
          >
            <QrCode size={14} />
            <span>Batch CR80 Print</span>
          </button>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or ID..."
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 text-[12px] focus:outline-none focus:border-blue-500 w-48 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-4 py-2 border-b border-slate-100">
        <span className="text-[11px] font-bold text-slate-600">{ids.length} IDs Issued</span>
        <span className="w-1 h-1 rounded-full bg-slate-300" />
        <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
          <ShieldCheck size={11} /> All Verified
        </span>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-slate-50 animate-pulse border border-slate-100" />
          ))}
        </div>
      ) : ids.length === 0 ? (
        <div className="py-24 text-center bg-white border border-dashed border-slate-200">
          <QrCode size={48} className="mx-auto text-slate-200 mb-4" />
          <p className="text-[14px] font-black text-slate-400 uppercase tracking-widest">No Digital IDs Issued Yet</p>
          <p className="text-[12px] text-slate-400 mt-2">
            Approve resident requests via the Verification queue to generate IDs
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {ids.map((id: any) => (
            <FaydaIdCard key={id.id} identity={id} />
          ))}
        </div>
      )}
    </div>
  );
}
