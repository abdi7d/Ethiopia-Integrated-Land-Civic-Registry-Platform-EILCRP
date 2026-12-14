/**
 * AuditLogPage — Sprint 7
 *
 * System-wide audit log viewer for government officers.
 * Tracks: approvals, rejections, membership creation, digital ID issuance,
 * portal logins, PIN changes.
 *
 * Uses the existing GET /api/admin/audit-logs endpoint.
 */
import { useState } from 'react';
import { ShieldCheck, Clock, User, RefreshCcw, Loader2, Filter } from 'lucide-react';
import { useGlobalAuditLogs } from '../../../hooks/useAuditLogs';
import type { AuditLogEntry } from '../../../api/auditLogs';

// ─── Action config ────────────────────────────────────────────────────────────
const ACTION_CONFIG: Record<string, { bg: string; border: string; text: string; dot: string; icon: string }> = {
  created:  { bg: '#f0fdf4', border: '#86efac', text: '#14532d', dot: '#16a34a', icon: '+' },
  updated:  { bg: '#eef3fb', border: '#c5d6f0', text: '#1e40af', dot: '#2563eb', icon: '~' },
  deleted:  { bg: '#fef2f2', border: '#fca5a5', text: '#7f1d1d', dot: '#dc2626', icon: '×' },
  approved: { bg: '#f0fdf4', border: '#86efac', text: '#14532d', dot: '#16a34a', icon: '✓' },
  rejected: { bg: '#fef2f2', border: '#fca5a5', text: '#7f1d1d', dot: '#dc2626', icon: '✗' },
  revoked:  { bg: '#fef2f2', border: '#fca5a5', text: '#7f1d1d', dot: '#dc2626', icon: '⊘' },
};

function getActionConfig(action: string) {
  const key = Object.keys(ACTION_CONFIG).find(k => action.toLowerCase().includes(k));
  return ACTION_CONFIG[key ?? 'updated'];
}

// ─── Model type labels ────────────────────────────────────────────────────────
const MODEL_LABELS: Record<string, string> = {
  'App\\Models\\Property':          'Property',
  'App\\Models\\Person':            'Person',
  'App\\Models\\PropertyMembership':'Membership',
  'App\\Models\\DigitalIdentity':   'Digital ID',
  'App\\Models\\PropertyOwnership': 'Ownership',
  'App\\Models\\ResidentRequest':   'Request',
  'App\\Models\\User':              'User',
};

function modelLabel(type: string) {
  return MODEL_LABELS[type] ?? type.split('\\').pop() ?? type;
}

// ─── Log entry component ─────────────────────────────────────────────────────
function LogEntry({ entry }: { entry: AuditLogEntry }) {
  const cfg   = getActionConfig(entry.action);
  const label = entry.action_label ?? entry.action;
  const user  = entry.user?.name ?? 'System';
  const time  = entry.created_at_human ?? entry.created_at ?? '';
  const model = modelLabel(entry.model_type ?? '');

  return (
    <div className="flex gap-4 py-4 border-b border-slate-50 last:border-0">
      <div className="flex flex-col items-center shrink-0">
        <div
          className="w-9 h-9 flex items-center justify-center text-[13px] font-bold border"
          style={{ background: cfg.bg, borderColor: cfg.border, color: cfg.text }}
        >
          {cfg.icon}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="text-[13px] font-bold" style={{ color: cfg.text }}>{label}</span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded">{model}</span>
          {entry.model_id && (
            <span className="text-[10px] text-slate-400 font-mono">#{String(entry.model_id)}</span>
          )}
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1 text-[11.5px] text-slate-600 font-medium">
            <User size={10} className="text-slate-400" /> {user}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock size={10} /> {time}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────
function Pagination({ meta, onPageChange }: {
  meta: { current_page: number; last_page: number; total: number };
  onPageChange: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-[11px] text-slate-500">
      <span>{meta.total.toLocaleString()} total entries</span>
      <div className="flex items-center gap-2">
        <button onClick={() => onPageChange(meta.current_page - 1)} disabled={meta.current_page <= 1}
          className="px-2 py-1 border border-slate-200 disabled:opacity-40 hover:bg-slate-50">← Prev</button>
        <span>Page {meta.current_page} of {meta.last_page}</span>
        <button onClick={() => onPageChange(meta.current_page + 1)} disabled={meta.current_page >= meta.last_page}
          className="px-2 py-1 border border-slate-200 disabled:opacity-40 hover:bg-slate-50">Next →</button>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function AuditLogPage() {
  const [page, setPage]         = useState(1);
  const [modelType, setModelType] = useState('');
  const [action, setAction]     = useState('');

  const { data, isLoading, isFetching, refetch } = useGlobalAuditLogs({
    model_type: modelType || undefined,
    action: action || undefined,
    per_page: 30,
    page,
  });

  const entries = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="p-6 max-w-[1100px] mx-auto">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0d2137] flex items-center justify-center">
            <ShieldCheck size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0d2137]">Audit Log</h1>
            <p className="text-sm text-slate-400">System-wide activity trail — approvals, changes, and access</p>
          </div>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-2 border border-slate-200 text-[12px] text-slate-500 hover:bg-slate-50">
          <RefreshCcw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* ── Filters ─────────────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200 px-4 py-3 mb-4 flex items-center gap-3 flex-wrap">
        <Filter size={13} className="text-slate-400" />

        <select
          value={modelType}
          onChange={e => { setModelType(e.target.value); setPage(1); }}
          className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
        >
          <option value="">All models</option>
          <option value="Property">Property</option>
          <option value="Person">Person</option>
          <option value="PropertyMembership">Membership</option>
          <option value="DigitalIdentity">Digital ID</option>
          <option value="PropertyOwnership">Ownership</option>
          <option value="ResidentRequest">Request</option>
          <option value="User">User</option>
        </select>

        <select
          value={action}
          onChange={e => { setAction(e.target.value); setPage(1); }}
          className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
        >
          <option value="">All actions</option>
          <option value="created">Created</option>
          <option value="updated">Updated</option>
          <option value="deleted">Deleted</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="revoked">Revoked</option>
        </select>

        {(modelType || action) && (
          <button
            onClick={() => { setModelType(''); setAction(''); setPage(1); }}
            className="text-[11px] text-[#1a56db] hover:underline"
          >
            Clear filters
          </button>
        )}

        <span className="ml-auto text-[11px] text-slate-400">
          {isFetching && <Loader2 size={11} className="inline animate-spin mr-1" />}
          {meta && `${meta.total?.toLocaleString()} entries`}
        </span>
      </div>

      {/* ── Log entries ─────────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200 shadow-sm">
        {isLoading ? (
          <div className="py-16 text-center">
            <Loader2 size={28} className="animate-spin text-[#1a56db] mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Loading audit log...</p>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-16 text-center">
            <ShieldCheck size={36} className="text-slate-200 mx-auto mb-3" strokeWidth={1} />
            <p className="text-slate-400 text-sm">No audit entries found.</p>
          </div>
        ) : (
          <div className="px-5 py-2">
            {entries.map((entry, i) => <LogEntry key={i} entry={entry} />)}
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <Pagination meta={meta} onPageChange={p => setPage(p)} />
        )}
      </div>
    </div>
  );
}
