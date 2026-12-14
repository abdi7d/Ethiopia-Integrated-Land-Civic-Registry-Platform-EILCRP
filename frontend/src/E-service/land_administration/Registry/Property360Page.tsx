/**
 * Property360Page — Sovereign Cadastral Command & Profile Center (Unboxed Flat Design)
 *
 * Flat, clean 360° Cadastral Profile for Property Intelligence.
 * Provides complete visibility into property ownership, structural metadata,
 * resident identities, sectoral governance metrics, and SHA-256 cryptographic deeds.
 */
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Home, Users, QrCode, ClipboardList,
  Building2, ChevronDown, ChevronUp, MapPin, CheckCircle2,
  AlertCircle, History, ShieldCheck, Award, Printer, Copy,
  Navigation2, Check, Activity, FileText, Plus,
  UserCheck, ShieldAlert, Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useProperty360, type Property360Member, type Property360DigitalId } from '../../../hooks/useProperty360';
import PropertyTitleDeedModal from '../PropertyRegistration/shared/PropertyTitleDeedModal';
import PropertyOwnershipChainTimeline from '../PropertyRegistration/shared/PropertyOwnershipChainTimeline';
import { Map, MapMarker } from '@/components/ui/map';
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import PropertyQrModal from './PropertyQrModal';
import DigitalIdViewModal from './DigitalIdViewModal';

// ─── Status badge (Clean Text per AGENTS.md Rule 6) ────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase();
  const cls =
    s === 'active' || s === 'verified' ? 'text-app-success' :
    s === 'draft' ? 'text-amber-400' :
    s === 'pending' ? 'text-amber-300' :
    s === 'ended' ? 'text-app-muted' :
    'text-app-muted';
  return (
    <span className={`text-[10.5px] font-mono font-black uppercase tracking-wider ${cls}`}>
      {status}
    </span>
  );
}

// ─── Compliance Health Score Gauge (UNBOXED CLEAN TEXT) ────────────────────────
function ComplianceGauge({ score }: { score: number }) {
  const grade =
    score >= 100 ? { label: 'Grade A+ (Fully Compliant)', color: '#059669' } :
    score >= 75  ? { label: 'Grade A (High Compliance)', color: '#003049' } :
    score >= 50  ? { label: 'Grade B (Partial Compliance)', color: '#d97706' } :
                   { label: 'Grade C (Action Needed)', color: '#C1121F' };

  return (
    <div className="space-y-3 pb-5 border-b border-[#edf2f4]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-black uppercase tracking-widest text-app-dark flex items-center gap-1.5">
          <Activity size={14} className="text-app-accent" /> Cadastral Health Index
        </span>
        <span className="text-[10.5px] font-mono font-black uppercase tracking-wider" style={{ color: grade.color }}>
          {grade.label}
        </span>
      </div>
      <div className="flex items-baseline gap-2 pt-0.5">
        <span className="text-3xl font-black font-mono" style={{ color: grade.color }}>{score}%</span>
        <span className="text-[10.5px] font-bold text-app-muted">compliance complete</span>
      </div>
      <div className="w-full bg-slate-100 h-2 rounded-none overflow-hidden border border-app-muted/20">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full rounded-none"
          style={{ background: grade.color }}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 text-[10.5px]">
        <div className="flex items-center gap-1.5 font-bold text-app-dark">
          <CheckCircle2 size={12} className={score >= 25 ? 'text-app-success' : 'text-app-muted'} /> Primary Owner
        </div>
        <div className="flex items-center gap-1.5 font-bold text-app-dark">
          <CheckCircle2 size={12} className={score >= 50 ? 'text-app-success' : 'text-app-muted'} /> Title Deed Registry
        </div>
        <div className="flex items-center gap-1.5 font-bold text-app-dark">
          <CheckCircle2 size={12} className={score >= 75 ? 'text-app-success' : 'text-app-muted'} /> Digital ID Issued
        </div>
        <div className="flex items-center gap-1.5 font-bold text-app-dark">
          <CheckCircle2 size={12} className={score >= 100 ? 'text-app-success' : 'text-app-muted'} /> GIS Telemetry Mapped
        </div>
      </div>
    </div>
  );
}

// ─── Collapsible Section (UNBOXED FLAT HEADER & DIVIDER) ───────────────────────
function Section({ title, count, icon: Icon, children, defaultOpen = true }: {
  title: string; count?: number; icon: React.ElementType;
  children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="space-y-3">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between border-b border-[#edf2f4] pb-2.5 hover:opacity-80 transition-opacity cursor-pointer text-left"
      >
        <div className="flex items-center gap-2">
          <Icon size={15} className="text-app-accent" />
          <h3 className="text-[13.5px] font-black uppercase tracking-wide text-app-dark">{title}</h3>
          {count !== undefined && (
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-none bg-app-dark text-white">{count}</span>
          )}
        </div>
        {open ? <ChevronUp size={15} className="text-app-muted" /> : <ChevronDown size={15} className="text-app-muted" />}
      </button>
      {open && <div>{children}</div>}
    </div>
  );
}

// ─── Member Card (UNBOXED FLAT ITEM) ──────────────────────────────────────────
function MemberCard({ m, showStatus = false }: { m: Property360Member; showStatus?: boolean }) {
  return (
    <div className={`p-3.5 border-b border-[#edf2f4] text-[12px] transition-all ${m.status === 'active' || !showStatus ? 'bg-transparent' : 'opacity-70'}`}>
      <div className="flex items-start justify-between gap-3 mb-1.5">
        <div className="flex items-center gap-3">
          {m.person?.photo_url
            ? <img src={m.person.photo_url} className="w-9 h-9 rounded-none object-cover border border-app-muted/30 shrink-0" alt="" />
            : <div className="w-9 h-9 rounded-none bg-app-dark text-white flex items-center justify-center font-black text-[12px] shrink-0">{m.person?.full_name?.[0] ?? '?'}</div>
          }
          <div className="min-w-0">
            {m.person ? (
              <Link
                to={`/la/dashboard/persons/${m.person.id}`}
                className="font-black text-app-dark hover:text-app-accent text-[13px] block truncate transition-colors"
              >
                {m.person.full_name}
              </Link>
            ) : <span className="font-bold text-app-muted">Unknown Individual</span>}
            <p className="text-app-muted text-[10.5px] capitalize font-semibold tracking-wider mt-0.5">{m.membership_type.replace(/_/g, ' ')}</p>
          </div>
        </div>
        <div className="flex items-end gap-1 flex-col shrink-0">
          {m.is_primary && <span className="text-[10px] font-black text-app-success uppercase tracking-wider">PRIMARY OWNER</span>}
          {showStatus && m.status && <StatusBadge status={m.status} />}
        </div>
      </div>
      {m.digital_id && (
        <p className="text-app-dark font-mono text-[10.5px] font-bold mt-1 uppercase">
          Digital ID: {m.digital_id}
        </p>
      )}
      {m.person?.phone && <p className="text-app-muted text-[10.5px] font-medium mt-1">📞 {m.person.phone}</p>}
    </div>
  );
}

// ─── Stat Card (UNBOXED FLAT BADGE) ───────────────────────────────────────────
function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    blue:   'bg-slate-100 text-app-dark',
    green:  'bg-emerald-500/10 text-emerald-800',
    amber:  'bg-amber-500/10 text-amber-800',
    purple: 'bg-slate-100 text-app-dark',
    slate:  'bg-slate-50 text-app-dark',
  };
  const cls = colors[color] ?? colors.slate;
  return (
    <div className={`p-3 rounded-none text-center ${cls}`}>
      <p className="text-[9.5px] font-black uppercase tracking-wider opacity-80">{label}</p>
      <p className="text-xl font-black font-mono mt-0.5">{value}</p>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Property360Page() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showTitleDeedModal, setShowTitleDeedModal] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedDigitalId, setSelectedDigitalId] = useState<Property360DigitalId | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);
  const { data, isLoading, error } = useProperty360(id);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", code: "dash" },
    { label: "Property Registry", code: "props" },
    { label: "Properties", code: "props_list" },
    { label: data?.property?.full_code || `Property #${id}`, isLast: true },
  ];

  if (isLoading) return (
    <div className="p-16 text-center">
      <div className="animate-spin rounded-none h-12 w-12 border-b-2 border-app-accent mx-auto mb-4" />
      <p className="text-app-muted font-black uppercase tracking-wider text-[12px]">Loading Property 360 Command Center...</p>
    </div>
  );

  if (error || !data) return (
    <div className="p-12 text-center max-w-md mx-auto my-12 bg-white border border-app-muted/30 shadow-xs rounded-none">
      <AlertCircle size={36} className="text-app-accent mx-auto mb-3" />
      <h3 className="text-[15px] font-black text-app-dark uppercase tracking-wide mb-1">Property Profile Unavailable</h3>
      <p className="text-[12px] text-app-muted mb-4">
        {(error as any)?.response?.data?.message || (error as any)?.message || "Property not found or failed to load."}
      </p>
      <div className="flex justify-center gap-2">
        <button
          onClick={() => navigate('/la/dashboard/properties')}
          className="px-4 py-2 bg-app-success hover:bg-app-success-hover text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer"
        >
          &larr; Back to Properties
        </button>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer"
        >
          Retry
        </button>
      </div>
    </div>
  );

  const { property, summary, units, primary_member, active_members, historical_members, ownerships, digital_ids, request_history } = data;
  const complianceScore = property.compliance_score ?? 85;
  const lat = property.latitude ?? 8.8706;
  const lng = property.longitude ?? 38.8236;

  // Standard backend username format
  const propAny = property as Record<string, any>;
  const portalUsername = propAny.portal_username || propAny.uic || `ET-OR-SHG-GL-W01-Z01-GC02-${property.full_code || 'BLK-C1-001001'}`;
  const ownerNameDisplay = primary_member?.person?.full_name || ownerships?.[0]?.person?.full_name || propAny.primary_owner?.full_name || propAny.registered_owner_name || "Unassigned / Pending Verification";

  const copyCryptoHash = () => {
    if (property.crypto_hash) {
      navigator.clipboard.writeText(property.crypto_hash);
      setCopiedHash(true);
      toast.success("Cryptographic SHA-256 deed hash copied");
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const handlePrintDossier = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-full space-y-6 text-app-dark">
      {/* Title Deed Modal */}
      <PropertyTitleDeedModal
        isOpen={showTitleDeedModal}
        onClose={() => setShowTitleDeedModal(false)}
        property={{
          ...property,
          primaryOwnerName: ownerNameDisplay,
        }}
      />

      {/* Property QR Modal */}
      <PropertyQrModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        propertyId={property.id}
        fullCode={property.full_code}
        qrToken={(property as any).qr_token}
        qrImageUrl={(property as any).qr_image_url}
        categoryName={property.category_name}
        propertyType={property.property_type}
        fullAddress={property.full_address}
        jurisdiction={property.jurisdiction}
        status={typeof property.status === 'object' ? (property.status as any).value ?? String(property.status) : property.status}
      />

      {/* Digital ID View Modal */}
      <DigitalIdViewModal
        isOpen={!!selectedDigitalId}
        onClose={() => setSelectedDigitalId(null)}
        digitalId={selectedDigitalId}
        propertyId={property.id}
      />

      {/* ── Standalone Top Breadcrumbs Bar (Background-Free) ── */}
      <div className="px-8 pt-2 flex items-center justify-between bg-transparent">
        <Breadcrumb items={breadcrumbs} />
        <button
          onClick={() => navigate('/la/dashboard/properties')}
          className="flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover rounded-none cursor-pointer uppercase tracking-wider shadow-xs transition-colors"
        >
          <ArrowLeft size={13} /> Back
        </button>
      </div>

      {/* ── High-Tech Cyber Hero Banner Strip ── */}
      <div className="mx-8 bg-app-dark border border-app-muted/30 text-white p-5 relative overflow-hidden shadow-md rounded-none">
        {/* Subtle Cyber Grid Lines Overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#669BBC_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[10.5px] font-mono font-black text-app-accent uppercase tracking-widest">
                PROPERTY 360 COMMAND
              </span>
              <span className="text-white/30">•</span>
              <StatusBadge status={typeof property.status === 'object' ? (property.status as { value?: string }).value ?? String(property.status) : property.status} />
              <span className="text-white/30">•</span>
              <span className="text-[11px] font-mono font-bold text-white/90 uppercase tracking-wider">
                {property.category_name} → {property.property_type}
              </span>
            </div>

            <h1 className="text-xl lg:text-2xl font-black font-mono tracking-wide text-white">
              {property.full_code}
            </h1>

            <div className="flex items-center gap-3 text-[11.5px] text-app-light flex-wrap pt-0.5">
              <p className="flex items-center gap-1.5 font-medium">
                <MapPin size={13} className="text-app-accent" />
                {property.full_address || property.jurisdiction || 'Gelan Sub-City, Kebele 01'}
              </p>
              <span className="text-app-muted">•</span>
              <p className="flex items-center gap-1.5 font-medium text-emerald-400">
                <UserCheck size={13} /> Registered Owner: <strong className="text-white">{ownerNameDisplay}</strong>
              </p>
              <span className="text-app-muted">•</span>
              <p className="font-mono text-app-light">
                Portal ID: <strong className="text-white font-mono">{portalUsername}</strong>
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              onClick={() => setShowMap(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider transition-colors border cursor-pointer ${
                showMap ? 'bg-amber-400 text-app-dark border-amber-400' : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
            >
              <MapPin size={12} /> {showMap ? 'Hide Map' : 'GIS Map'}
            </button>
            <button
              onClick={() => setShowQrModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-black text-[10.5px] uppercase tracking-wider border border-white/20 rounded-none cursor-pointer transition-colors"
            >
              <QrCode size={12} /> Property QR
            </button>
            <button
              onClick={() => setShowTitleDeedModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white font-black text-[10.5px] uppercase tracking-wider rounded-none cursor-pointer shadow-xs transition-colors"
            >
              <Award size={13} /> Title Deed
            </button>
            <button
              onClick={handlePrintDossier}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-black text-[10.5px] uppercase tracking-wider border border-white/20 rounded-none cursor-pointer transition-colors"
            >
              <Printer size={12} /> Print Dossier
            </button>
          </div>
        </div>
      </div>

      {/* ── Light Gray Stat Bar Strip (Directly under Hero Header) ── */}
      <div className="mx-8 bg-slate-100 border border-app-muted/30 py-3.5 px-8 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-app-muted/30 text-center gap-3 md:gap-0">
        <div className="space-y-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-app-muted block">TOTAL STORIES</span>
          <span className="text-[14px] font-black text-app-dark font-mono">{property.total_floors || 3} Floors</span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-app-muted block">CONSTRUCTION YEAR</span>
          <span className="text-[14px] font-black text-app-dark font-mono">{property.year_of_construction || 2007}</span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-app-muted block">REGISTERED OWNER</span>
          <span className="text-[13.5px] font-black text-app-dark truncate max-w-[200px] mx-auto block">{ownerNameDisplay}</span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-app-muted block">CADASTRE STATUS</span>
          {(() => {
            const rawStatus = typeof property.status === 'object' ? (property.status as any).value ?? String(property.status) : property.status;
            const s = (rawStatus || '').toLowerCase();
            const isAct = s === 'active' || s === 'verified';
            const isDft = s === 'draft';
            return (
              <span className={`text-[12.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 ${
                isAct ? 'text-app-success' : isDft ? 'text-amber-600' : 'text-app-muted'
              }`}>
                ● {isAct ? 'Verified Active' : isDft ? 'Draft / Pending Verification' : rawStatus.toUpperCase()}
              </span>
            );
          })()}
        </div>
      </div>

      {/* GIS Spatial Map Section (Toggleable) */}
      <AnimatePresence>
        {showMap && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 380 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mx-8 overflow-hidden border border-app-muted/30 bg-white relative shadow-xs rounded-none"
          >
            <div className="p-3 bg-slate-50 border-b border-[#edf2f4] flex items-center justify-between text-[12px]">
              <span className="font-black text-app-dark uppercase tracking-wide flex items-center gap-2">
                <Navigation2 size={14} className="text-app-accent" /> GIS Telemetry Coordinates: {lat.toFixed(4)}°N, {lng.toFixed(4)}°E
              </span>
              <span className="text-[11px] font-mono font-bold text-app-muted uppercase">Block Code: {property.block || 'BLK-C1'}</span>
            </div>
            <div className="h-[330px] relative">
              <Map>
                <MapMarker
                  position={[lng, lat]}
                  icon="pin"
                  color="#C1121F"
                  size={32}
                  label={property.full_code}
                />
              </Map>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── UNBOXED FLAT CONTENT CONTAINER ── */}
      <div className="mx-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-12">

        {/* ── LEFT SIDEBAR (4 COLUMNS - UNBOXED) ── */}
        <div className="lg:col-span-4 space-y-6">

          {/* Compliance Health Score Gauge */}
          <ComplianceGauge score={complianceScore} />

          {/* Physical & Spatial Metadata (UNBOXED) */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-3 pb-5 border-b border-[#edf2f4]">
            <h3 className="text-[11px] font-black text-app-dark uppercase tracking-wider flex items-center gap-2">
              <FileText size={14} className="text-app-accent" /> Physical & Spatial Metadata
            </h3>
            <div className="space-y-2 text-[12.5px]">
              <div className="flex justify-between items-center py-1 border-b border-[#edf2f4]/60">
                <span className="text-app-muted font-semibold">Property Code</span>
                <span className="font-bold font-mono text-app-dark">{property.property_number}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#edf2f4]/60">
                <span className="text-app-muted font-semibold">Category</span>
                <span className="font-bold text-app-dark">{property.category_name}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#edf2f4]/60">
                <span className="text-app-muted font-semibold">Sub-Type</span>
                <span className="font-bold text-app-dark">{property.property_type}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#edf2f4]/60">
                <span className="text-app-muted font-semibold">Structure Type</span>
                <span className="font-bold text-app-dark">{property.is_multi_unit ? 'Multi-Unit Building' : 'Single Plot'}</span>
              </div>
              {property.total_floors && (
                <div className="flex justify-between items-center py-1 border-b border-[#edf2f4]/60">
                  <span className="text-app-muted font-semibold">Total Floors</span>
                  <span className="font-bold text-app-dark">{property.total_floors} Floors</span>
                </div>
              )}
              {property.year_of_construction && (
                <div className="flex justify-between items-center py-1">
                  <span className="text-app-muted font-semibold">Year Built</span>
                  <span className="font-bold text-app-dark">{property.year_of_construction}</span>
                </div>
              )}
            </div>
          </motion.div>

          {/* Cryptographic SHA-256 Deed Seal */}
          <div className="bg-app-dark text-white p-4 border border-app-muted/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <ShieldCheck size={13} /> SHA-256 Ledger Seal
              </span>
              <button
                onClick={copyCryptoHash}
                className="p-1 hover:bg-white/10 transition-colors text-slate-300 cursor-pointer"
                title="Copy cryptographic hash"
              >
                {copiedHash ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
            <p className="font-mono text-[10px] break-all text-app-light bg-black/40 p-2.5 border border-white/10">
              {property.crypto_hash || 'SHA256:7F8E9A0B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F'}
            </p>
          </div>

          {/* Occupancy Metrics (UNBOXED) */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="space-y-3.5 pb-4">
            <h3 className="text-[11px] font-black text-app-dark uppercase tracking-wider flex items-center gap-2 border-b border-[#edf2f4] pb-2">
              <Users size={14} className="text-app-accent" /> Occupancy & Residency Metrics
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <StatCard label="Active Members"   value={summary.total_active_members} color="blue" />
              <StatCard label="Ownerships"        value={summary.total_ownerships}     color="amber" />
              <StatCard label="Active IDs"        value={summary.active_digital_ids}   color="green" />
              <StatCard label="Total IDs"         value={summary.total_digital_ids}    color="slate" />
            </div>

            {Object.entries(summary.occupancy_by_type).length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#edf2f4]">
                <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">Role Breakdown</p>
                {Object.entries(summary.occupancy_by_type).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between text-[11.5px] py-1 border-b border-[#edf2f4]/60">
                    <span className="text-app-dark font-semibold capitalize">{type.replace(/_/g, ' ')}</span>
                    <span className="font-bold text-app-accent font-mono">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* ── RIGHT MAIN CONTENT (8 COLUMNS - UNBOXED) ── */}
        <div className="lg:col-span-8 space-y-6">

          {/* Registered Primary Owner */}
          {primary_member && (
            <Section title="Registered Primary Owner & Title Holder" icon={ShieldCheck} defaultOpen>
              <MemberCard m={primary_member} />
            </Section>
          )}

          {/* Multi-Unit Blueprint Grid (if multi-unit) */}
          {property.is_multi_unit && units && units.length > 0 && (
            <Section title="Multi-Unit Building Blueprint Matrix" count={units.length} icon={Building2} defaultOpen>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {units.map(u => (
                  <div key={u.id} className="p-3 border border-[#8d99ae]/30 bg-white hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-black text-[12.5px] text-app-dark">Unit {u.unit_number}</span>
                      <StatusBadge status={u.status} />
                    </div>
                    <p className="text-[10.5px] text-app-muted font-semibold capitalize">{u.unit_type.replace(/_/g, ' ')} · Floor {u.floor_number}</p>
                    <div className="mt-2 pt-1.5 border-t border-[#edf2f4] flex items-center justify-between text-[10px]">
                      <span className="text-app-muted font-bold">{u.members_count} residents</span>
                      <Link to={`/la/dashboard/properties/${property.id}?unit_id=${u.id}`} className="text-app-accent font-black hover:underline uppercase tracking-wider">
                        View Unit &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Historical Ownership Chain & Audit Ledger */}
          <PropertyOwnershipChainTimeline
            propertyId={Number(id)}
            property={property}
            primaryMember={primary_member}
            ownerships={ownerships}
            historicalMembers={historical_members}
          />

          {/* Active Registered Members */}
          <Section title="Active Registered Members & Affiliates" count={active_members.length} icon={Users} defaultOpen>
            {active_members.length === 0
              ? <p className="text-app-muted text-sm font-semibold italic py-4 text-center">No active members registered under this property.</p>
              : (
                <div className="divide-y divide-[#edf2f4] border-t border-b border-[#edf2f4]">
                  {active_members.map(m => <MemberCard key={m.id} m={m} />)}
                </div>
              )}
          </Section>

          {/* Property Ownerships */}
          {ownerships.length > 0 && (
            <Section title="Legal Title Deed Ownership Records" count={ownerships.length} icon={Home} defaultOpen={false}>
              <div className="overflow-x-auto border-t border-b border-[#edf2f4]">
                <table className="w-full text-sm">
                  <thead className="text-[10px] font-black uppercase text-app-dark bg-[#cbd5e1] border-b border-[#8d99ae]">
                    <tr>
                      <th className="px-3.5 py-2.5 text-left">Primary Owner</th>
                      <th className="px-3.5 py-2.5 text-left">Ownership Type</th>
                      <th className="px-3.5 py-2.5 text-right">Share %</th>
                      <th className="px-3.5 py-2.5 text-left">Title Deed #</th>
                      <th className="px-3.5 py-2.5 text-left">Status</th>
                      <th className="px-3.5 py-2.5 text-left">Effective Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f4] bg-white">
                    {ownerships.map(o => (
                      <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3.5 py-2.5">
                          {o.person ? (
                            <Link to={`/la/dashboard/persons/${o.person.id}`} className="font-bold text-app-dark hover:text-app-accent text-[12px] transition-colors">
                              {o.person.full_name}
                            </Link>
                          ) : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 capitalize text-app-dark text-[11.5px] font-medium">{o.ownership_type?.replace(/_/g, ' ')}</td>
                        <td className="px-3.5 py-2.5 text-right font-black text-app-accent text-[12px] font-mono">{o.ownership_share}%</td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-app-dark font-bold">{o.title_deed || '—'}</td>
                        <td className="px-3.5 py-2.5"><StatusBadge status={o.status} /></td>
                        <td className="px-3.5 py-2.5 text-[11px] text-app-muted font-mono">{o.started_at || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* Digital IDs */}
          <Section title="Issued Digital Identity Credentials" count={digital_ids.length} icon={QrCode} defaultOpen>
            {/* Issue new ID button */}
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10.5px] text-app-muted font-semibold">
                Click any credential to view the full digital ID card & QR code.
              </p>
              <button
                onClick={() => navigate(`/la/dashboard/digital-ids/new?property_id=${property.id}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2b2d42] hover:bg-[#12131a] text-white font-black text-[10px] uppercase tracking-wider border border-[#8d99ae]/30 cursor-pointer transition-colors"
              >
                <Plus size={11} /> Issue New ID
              </button>
            </div>

            {digital_ids.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[#edf2f4] space-y-2">
                <QrCode size={28} className="text-app-muted/40 mx-auto" />
                <p className="text-app-muted text-[12px] font-semibold">No digital IDs issued for this property yet.</p>
                <button
                  onClick={() => navigate(`/la/dashboard/digital-ids/new?property_id=${property.id}`)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-[#ef233c] hover:bg-[#d90429] text-white font-black text-[11px] uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <Plus size={13} /> Issue First Digital ID
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto border-t border-b border-[#edf2f4]">
                <table className="w-full text-sm">
                  <thead className="text-[10px] font-black uppercase text-app-dark bg-[#cbd5e1] border-b border-[#8d99ae]">
                    <tr>
                      <th className="px-3.5 py-2.5 text-left">Resident ID Number</th>
                      <th className="px-3.5 py-2.5 text-left">Resident Name</th>
                      <th className="px-3.5 py-2.5 text-left">Credential Type</th>
                      <th className="px-3.5 py-2.5 text-left">Status</th>
                      <th className="px-3.5 py-2.5 text-left">Issued Date</th>
                      <th className="px-3.5 py-2.5 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f4] bg-white">
                    {digital_ids.map(d => (
                      <tr
                        key={d.id}
                        className="hover:bg-slate-100 transition-colors cursor-pointer group"
                        onClick={() => setSelectedDigitalId(d)}
                      >
                        <td className="px-3.5 py-2.5">
                          <span className="font-mono font-black text-[11px] text-app-accent group-hover:underline">
                            {d.resident_id_number}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          {d.person ? (
                            <span
                              onClick={e => e.stopPropagation()}
                            >
                              <Link
                                to={`/la/dashboard/persons/${d.person.id}`}
                                className="font-bold text-app-dark hover:text-app-accent text-[12px] transition-colors"
                              >
                                {d.person.full_name}
                              </Link>
                            </span>
                          ) : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-[11px] text-app-dark capitalize font-medium">
                          {d.digital_id_type?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <StatusBadge status={d.status} />
                        </td>
                        <td className="px-3.5 py-2.5 text-[11px] text-app-muted font-mono">
                          {d.issued_at || '—'}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <button
                            onClick={e => { e.stopPropagation(); setSelectedDigitalId(d); }}
                            className="flex items-center gap-1 text-[10px] font-black text-app-dark hover:text-app-accent uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            <Eye size={12} /> View Card
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {/* Historical Members */}
          {historical_members.length > 0 && (
            <Section title="Historical & Deprecated Resident Members" count={historical_members.length} icon={History} defaultOpen={false}>
              <div className="divide-y divide-[#edf2f4] border-t border-b border-[#edf2f4]">
                {historical_members.map(m => <MemberCard key={m.id} m={m} showStatus />)}
              </div>
            </Section>
          )}

          {/* Request History */}
          <Section title="Registry Audit & Workflow Log" count={request_history.length} icon={ClipboardList} defaultOpen={false}>
            {request_history.length === 0
              ? <p className="text-app-muted text-sm font-semibold italic py-4 text-center">No audit requests recorded.</p>
              : (
                <div className="space-y-2.5 pt-1">
                  {request_history.map(r => (
                    <div key={r.id} className="flex items-start gap-3 text-[12px] border-b border-[#edf2f4] pb-2.5 last:border-0">
                      <div className="mt-1 w-2 h-2 rounded-none bg-[#ef233c] shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-app-dark capitalize">{r.request_type?.replace(/_/g, ' ')}</span>
                          {r.membership_type && <span className="text-app-muted capitalize">({r.membership_type.replace(/_/g, ' ')})</span>}
                          <StatusBadge status={r.status} />
                        </div>
                        {r.requester && <p className="text-app-muted text-[11px] mt-0.5">Requested by: {r.requester}</p>}
                        {r.target_person && <p className="text-app-muted text-[11px]">Target: {r.target_person}</p>}
                        <p className="text-app-muted text-[10px] font-mono mt-0.5">{r.created_at}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </Section>
        </div>
      </div>
    </div>
  );
}
