/**
 * UniversalPortalDashboard — Sprint 6.8
 *
 * Dashboard content rendered inside PortalLayout.
 * The layout provides sidebar + topnav — this component is content-only.
 * Table-driven, management-focused, zero hardcoding.
 *
 * Sections:
 *   1. Property + Primary Member header card
 *   2. Active Members table
 *   3. Pending Requests table
 *   4. Property Ownership table (residential only)
 *   5. Digital IDs table
 */
import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Clock, QrCode, UserPlus, ArrowRight,
  Building2, Home, GraduationCap, Briefcase,
  ShieldCheck, Activity, Leaf, Zap, User, AlertCircle,
  Loader2, Eye, Plus, RefreshCw,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';
import {
  usePortalDashboard,
  groupMembersByType,
  secondaryTypes,
} from '../../../hooks/usePortalDashboard';
import type { ActiveMember, PendingRequest, OwnershipRecord, PortalDigitalId } from '../../../hooks/usePortalDashboard';
import type { AllowedMembershipType } from '../../../store/usePortalAuthStore';

// ─── Category icon + colour ───────────────────────────────────────────────────
const CAT: Record<string, { icon: React.ElementType; accent: string; light: string; border: string }> = {
  residential:    { icon: Home,         accent: 'text-emerald-700', light: 'bg-emerald-50',  border: 'border-emerald-200' },
  educational:    { icon: GraduationCap,accent: 'text-blue-700',    light: 'bg-blue-50',     border: 'border-blue-200' },
  commercial:     { icon: Briefcase,    accent: 'text-amber-700',   light: 'bg-amber-50',    border: 'border-amber-200' },
  government:     { icon: ShieldCheck,  accent: 'text-indigo-700',  light: 'bg-indigo-50',   border: 'border-indigo-200' },
  healthcare:     { icon: Activity,     accent: 'text-red-700',     light: 'bg-red-50',      border: 'border-red-200' },
  religious:      { icon: Building2,    accent: 'text-purple-700',  light: 'bg-purple-50',   border: 'border-purple-200' },
  industrial:     { icon: Zap,          accent: 'text-orange-700',  light: 'bg-orange-50',   border: 'border-orange-200' },
  agricultural:   { icon: Leaf,         accent: 'text-lime-700',    light: 'bg-lime-50',     border: 'border-lime-200' },
  infrastructure: { icon: Zap,          accent: 'text-cyan-700',    light: 'bg-cyan-50',     border: 'border-cyan-200' },
};
const getCat = (c: string) => CAT[c] ?? CAT.residential;

// ─── Table helpers ────────────────────────────────────────────────────────────
const TH = ({ children }: { children: React.ReactNode }) => (
  <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-50/80 border-b border-slate-100">
    {children}
  </th>
);
const TD = ({ children, mono }: { children: React.ReactNode; mono?: boolean }) => (
  <td className={`px-4 py-3.5 text-[12.5px] text-slate-700 ${mono ? 'font-mono' : ''}`}>
    {children}
  </td>
);

const StatusBadge = ({ status }: { status: string }) => {
  const cls =
    status === 'active'    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
    status === 'submitted' ? 'bg-amber-50 text-amber-700 border-amber-200' :
    status === 'approved'  ? 'bg-blue-50 text-blue-700 border-blue-200' :
    status === 'rejected'  ? 'bg-red-50 text-red-700 border-red-200' :
                             'bg-slate-50 text-slate-500 border-slate-200';
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${cls}`}>
      {status}
    </span>
  );
};

const EmptyRow = ({ cols, msg }: { cols: number; msg: string }) => (
  <tr>
    <td colSpan={cols} className="px-4 py-10 text-center text-slate-400 text-[12px] italic">{msg}</td>
  </tr>
);

// ─── Section wrapper ──────────────────────────────────────────────────────────
function Section({ title, count, icon: Icon, accent, action, children }: {
  title: string; count?: number; icon: React.ElementType;
  accent: string; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Icon size={16} className={accent} />
          <h3 className="text-[13px] font-black text-[#0d2137]">{title}</h3>
          {count !== undefined && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${accent.replace('text-', 'bg-').replace('700', '100')} ${accent}`}>
              {count}
            </span>
          )}
        </div>
        {action}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </motion.div>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────────────────
export default function UniversalPortalDashboard() {
  const navigate  = useNavigate();
  const store     = usePortalAuthStore();
  const { data, isLoading, error, refetch } = usePortalDashboard();

  const [memberFilter, setMemberFilter] = React.useState('all');
  const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:8000';

  const dashData = data ?? store;
  const category = dashData.category ?? 'residential';
  const cfg      = getCat(category);
  const labels   = dashData.labels;
  const property = dashData.property;
  const primary  = dashData.primary_member;

  const members    = (data?.active_members  ?? []) as ActiveMember[];
  const pending    = (data?.pending_requests ?? []) as PendingRequest[];
  const ownerships = (data?.ownerships       ?? []) as OwnershipRecord[];
  const digitalIds = (data?.digital_ids      ?? []) as PortalDigitalId[];
  const allowed    = (dashData as any).allowed_membership_types ?? store.allowed_membership_types ?? [];
  const grouped    = groupMembersByType(members);
  const secTypes   = secondaryTypes(allowed as AllowedMembershipType[]);

  const filteredMembers = memberFilter === 'all' ? members
    : members.filter(m => m.membership_type === memberFilter);

  if (isLoading) return (
    <div className="flex items-center justify-center p-20">
      <Loader2 size={28} className="animate-spin text-[#0d2137]" />
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center flex-col gap-3 p-20">
      <AlertCircle size={32} className="text-red-400" />
      <p className="text-slate-500 text-sm">Failed to load dashboard</p>
      <button onClick={() => refetch()} className="px-4 py-2 bg-[#0d2137] text-white rounded-lg text-sm font-bold flex items-center gap-2">
        <RefreshCw size={13} /> Retry
      </button>
    </div>
  );

  return (
    <div className="p-6 space-y-5">

      {/* ── Property + Primary Member ───────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className={`bg-white rounded-xl border ${cfg.border} shadow-sm p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            {/* Primary member */}
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 ${cfg.light} rounded-xl flex items-center justify-center border ${cfg.border}`}>
                <User size={24} className={cfg.accent} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`text-[9px] font-black uppercase tracking-widest ${cfg.accent}`}>
                    {labels?.primary_label ?? 'Primary Member'}
                  </span>
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${cfg.light} ${cfg.accent} border ${cfg.border}`}>PRIMARY</span>
                </div>
                <h2 className="text-[17px] font-black text-[#0d2137]">{primary?.full_name ?? '—'}</h2>
                <p className="text-slate-400 text-[11px] capitalize mt-0.5">
                  {primary?.membership_type?.replace(/_/g, ' ')} · Since {primary?.started_at ?? '—'}
                </p>
                {primary?.digital_id_number && (
                  <p className="font-mono text-[10px] text-emerald-700 mt-1">{primary.digital_id_number}</p>
                )}
              </div>
            </div>
            {/* Property details */}
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Property</p>
              <p className="text-[14px] font-black font-mono text-[#0d2137]">{property?.full_code}</p>
              <p className="text-[11px] text-slate-400">{property?.address ?? '—'}</p>
              <div className="flex items-center gap-1 justify-end mt-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600 uppercase">{property?.status}</span>
              </div>
            </div>
          </div>

          {/* Quick stats row */}
          <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
            {[
              { label: labels?.members_label ?? 'Members', value: members.length, onClick: () => {} },
              { label: 'Pending', value: pending.length, onClick: () => {} },
              { label: 'Digital IDs', value: digitalIds.length, onClick: () => navigate('/la/property-portal/digital-ids') },
              { label: 'Ownerships', value: ownerships.length, onClick: () => {} },
            ].map(({ label, value, onClick }) => (
              <button key={label} onClick={onClick}
                className="text-center p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-100">
                <p className="text-[20px] font-black text-[#0d2137]">{value}</p>
                <p className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${cfg.accent}`}>{label}</p>
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── Section 1: Active Members ───────────────────────────────────── */}
        <Section
          title={`Active ${labels?.members_label ?? 'Members'}`}
          count={filteredMembers.length}
          icon={Users}
          accent={cfg.accent}
          action={
            <div className="flex items-center gap-2">
              <select
                value={memberFilter}
                onChange={e => setMemberFilter(e.target.value)}
                className="text-[11px] border border-slate-200 rounded-lg px-2 py-1.5 outline-none bg-white"
              >
                <option value="all">All Types</option>
                {Object.keys(grouped).map(t => (
                  <option key={t} value={t}>
                    {t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} ({grouped[t].length})
                  </option>
                ))}
              </select>
              <button
                onClick={() => navigate('/la/property-portal/members/add')}
                className={`flex items-center gap-1.5 px-3 py-1.5 ${cfg.light} ${cfg.accent} ${cfg.border} border rounded-lg text-[11px] font-bold`}
              >
                <Plus size={12} /> {labels?.add_member_label ?? 'Add'}
              </button>
            </div>
          }
        >
          <table className="w-full">
            <thead>
              <tr>
                <TH>Name</TH>
                <TH>Role / Type</TH>
                <TH>Digital ID</TH>
                <TH>Status</TH>
                <TH>Since</TH>
                <TH>Actions</TH>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredMembers.length === 0 ? (
                <EmptyRow cols={6} msg={`No active ${(labels?.members_label ?? 'members').toLowerCase()} yet. Register the first one.`} />
              ) : filteredMembers.map(m => (
                <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                        {m.photo_url
                          ? <img
                              src={m.photo_url.startsWith('http') ? m.photo_url : `${ASSET_BASE}${m.photo_url}`}
                              className="w-8 h-8 rounded-full object-cover"
                              alt={m.name ?? ''}
                            />
                          : <User size={13} className="text-slate-400" />}
                      </div>
                      <span className="font-semibold text-[#0d2137]">{m.name ?? '—'}</span>
                    </div>
                  </TD>
                  <TD>
                    <span className={`text-[11px] font-bold capitalize px-2 py-0.5 rounded-full ${cfg.light} ${cfg.accent}`}>
                      {m.membership_type?.replace(/_/g, ' ')}
                    </span>
                  </TD>
                  <TD mono>
                    {m.digital_id
                      ? <span className="text-emerald-700 font-bold text-[11px]">{m.digital_id}</span>
                      : <span className="text-amber-500 text-[10px] font-bold uppercase">Not Issued</span>}
                  </TD>
                  <TD>
                    {m.digital_id
                      ? <StatusBadge status={m.digital_id_status ?? 'active'} />
                      : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase bg-amber-50 text-amber-700 border-amber-200">Awaiting Admin</span>
                    }
                  </TD>
                  <TD>{m.started_at ?? '—'}</TD>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => navigate(`/la/property-portal/members/${m.id}`)}
                      className="flex items-center gap-1 text-[11px] font-bold text-[#1a56db] hover:underline"
                    >
                      <Eye size={12} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {members.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
              <p className="text-[11px] text-slate-400">
                {filteredMembers.length} of {members.length} {labels?.members_label?.toLowerCase() ?? 'members'}
              </p>
              <button onClick={() => navigate('/la/property-portal/members')}
                className="text-[11px] font-bold text-[#1a56db] hover:underline flex items-center gap-1">
                Manage All <ArrowRight size={11} />
              </button>
            </div>
          )}
        </Section>

        {/* ── Section 2: Pending Requests ─────────────────────────────────── */}
        <Section
          title="Pending Requests"
          count={pending.length}
          icon={Clock}
          accent="text-amber-700"
          action={
            <button onClick={() => navigate('/la/property-portal/members/add')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[11px] font-bold">
              <Plus size={12} /> New Request
            </button>
          }
        >
          <table className="w-full">
            <thead>
              <tr>
                <TH>Applicant</TH>
                <TH>Requested Role</TH>
                <TH>Submitted</TH>
                <TH>Status</TH>
                <TH>Notes</TH>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pending.length === 0 ? (
                <EmptyRow cols={5} msg="No pending requests. All submissions have been reviewed." />
              ) : pending.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                  <TD><span className="font-semibold text-[#0d2137]">{r.name || '—'}</span></TD>
                  <TD>
                    <span className="text-[11px] capitalize bg-slate-100 px-2 py-0.5 rounded-full text-slate-600">
                      {r.membership_type?.replace(/_/g, ' ')}
                    </span>
                  </TD>
                  <TD>{r.submitted_at ?? '—'}</TD>
                  <TD><StatusBadge status={r.status} /></TD>
                  <TD>{r.review_notes ? <span className="text-slate-400 italic text-[11px]">{r.review_notes}</span> : '—'}</TD>
                </tr>
              ))}
            </tbody>
          </table>
          {pending.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-amber-50/30">
              <p className="text-[11px] text-amber-700">
                {pending.length} request(s) are awaiting admin approval. You will be notified when they are reviewed.
              </p>
            </div>
          )}
        </Section>

        {/* ── Section 3: Property Ownership (residential only) ────────────── */}
        {ownerships.length > 0 && (
          <Section title="Property Ownership" count={ownerships.length} icon={Building2} accent={cfg.accent}>
            <table className="w-full">
              <thead>
                <tr>
                  <TH>Owner</TH>
                  <TH>Type</TH>
                  <TH>Share</TH>
                  <TH>Title Deed</TH>
                  <TH>Status</TH>
                  <TH>Since</TH>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {ownerships.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                    <TD><span className="font-semibold text-[#0d2137]">{o.owner_name ?? '—'}</span></TD>
                    <TD><span className="text-[11px] capitalize">{o.ownership_type?.replace(/_/g, ' ')}</span></TD>
                    <TD><span className="font-bold text-[#1a56db]">{o.ownership_share_pct}%</span></TD>
                    <TD mono>{o.title_deed_number ?? '—'}</TD>
                    <TD><StatusBadge status={o.status} /></TD>
                    <TD>{o.started_at ?? '—'}</TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        )}

        {/* ── Section 4: Digital IDs ──────────────────────────────────────── */}
        <Section
          title="Digital Identities"
          count={digitalIds.length}
          icon={QrCode}
          accent="text-emerald-700"
          action={
            <button onClick={() => navigate('/la/property-portal/digital-ids')}
              className="flex items-center gap-1 text-[11px] font-bold text-[#1a56db] hover:underline">
              View All <ArrowRight size={11} />
            </button>
          }
        >
          <table className="w-full">
            <thead>
              <tr>
                <TH>ID Number</TH>
                <TH>Person</TH>
                <TH>Type</TH>
                <TH>Status</TH>
                <TH>Issued</TH>
                <TH>Expires</TH>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {digitalIds.length === 0 ? (
                <EmptyRow cols={6} msg="No digital IDs issued yet. Approve member requests to generate IDs." />
              ) : digitalIds.slice(0, 8).map(d => (
                <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                  <TD mono>
                    <span className="text-[11px] font-bold text-[#0d2137]">{d.resident_id_number}</span>
                  </TD>
                  <TD>{d.person_name ?? '—'}</TD>
                  <TD>
                    <span className="text-[11px] capitalize text-slate-500">
                      {d.digital_id_type?.replace(/_/g, ' ')}
                    </span>
                  </TD>
                  <TD>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                      d.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      'bg-slate-50 text-slate-500 border-slate-200'
                    }`}>
                      {d.status}
                    </span>
                  </TD>
                  <TD>{d.issued_at ?? '—'}</TD>
                  <TD>{d.expires_at ?? '—'}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* ── Register types quick panel ──────────────────────────────────── */}
        {secTypes.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-[12px] font-black text-slate-400 uppercase tracking-wider mb-3">
              Register {labels?.members_label ?? 'Members'} by Type
            </h3>
            <div className="flex flex-wrap gap-2">
              {secTypes.map(t => (
                <button
                  key={t.resident_type}
                  onClick={() => navigate('/la/property-portal/members/add')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${cfg.border} ${cfg.light} hover:opacity-80 transition-opacity`}
                >
                  <UserPlus size={13} className={cfg.accent} />
                  <span className={`text-[11px] font-bold ${cfg.accent} capitalize`}>
                    {t.resident_type.replace(/_/g, ' ')}
                  </span>
                  {t.generates_digital_id && (
                    <span className="text-[8px] text-emerald-600 font-bold bg-emerald-50 px-1 py-0.5 rounded">ID</span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}

      </div>
  );
}
