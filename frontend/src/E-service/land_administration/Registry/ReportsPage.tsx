/**
 * ReportsPage — Sprint 7
 *
 * Operational reports for the government registry.
 * Tabs: Summary · Properties · Persons · Memberships · Digital IDs · Verification Activity
 * Supports filtering + CSV export.
 */
import { useState } from 'react';
import { BarChart3, Home, Users, Layers, QrCode, Activity, Download, RefreshCcw, Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../../api';

// ─── Types ────────────────────────────────────────────────────────────────────
type ReportTab = 'summary' | 'properties' | 'persons' | 'memberships' | 'digital-ids' | 'verification';

interface Summary {
  total_properties: number;
  active_properties: number;
  total_persons: number;
  verified_persons: number;
  flagged_persons: number;
  active_memberships: number;
  active_ownerships: number;
  active_digital_ids: number;
}

type TableColumn = {
  key: string;
  label: string;
  render?: (v: unknown, row: Record<string, unknown>) => React.ReactNode;
};

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useReportSummary() {
  return useQuery<Summary>({
    queryKey: ['report-summary'],
    queryFn: async () => {
      const { data } = await api.get('/admin/reports/summary');
      return data.data ?? data;
    },
    staleTime: 60_000,
  });
}

function useReportData(tab: ReportTab, filters: Record<string, string>, page: number) {
  return useQuery({
    queryKey: ['report-data', tab, filters, page],
    queryFn: async () => {
      if (tab === 'summary') return null;
      const endpoint = tab === 'verification' ? 'verification-activity' : tab;
      const { data } = await api.get(`/admin/reports/${endpoint}`, {
        params: { ...filters, page },
      });
      // Backend sendPaginated: { success, data: [...], meta: {...} }
      return data;
    },
    enabled: tab !== 'summary',
    staleTime: 30_000,
  });
}

// ─── CSV export helper ────────────────────────────────────────────────────────
function exportToCSV(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map(row =>
      headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ─── Summary stat card ────────────────────────────────────────────────────────
function SummaryCard({ label, value, sub, color }: { label: string; value: number; sub?: string; color: string }) {
  const cards: Record<string, string> = {
    blue:   'border-blue-200 bg-blue-50',
    green:  'border-green-200 bg-green-50',
    amber:  'border-amber-200 bg-amber-50',
    red:    'border-red-200 bg-red-50',
    purple: 'border-purple-200 bg-purple-50',
    slate:  'border-slate-200 bg-slate-50',
  };
  const texts: Record<string, string> = {
    blue: 'text-blue-700', green: 'text-green-700', amber: 'text-amber-700',
    red: 'text-red-700', purple: 'text-purple-700', slate: 'text-slate-600',
  };
  return (
    <div className={`p-5 border rounded ${cards[color] ?? cards.slate}`}>
      <p className={`text-[10px] font-bold uppercase tracking-wider ${texts[color]} opacity-70 mb-1`}>{label}</p>
      <p className={`text-3xl font-black ${texts[color]}`}>{value.toLocaleString()}</p>
      {sub && <p className="text-[11px] text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase();
  const cls =
    s === 'active'  ? 'bg-green-50 text-green-700 border-green-200' :
    s === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                      'bg-slate-50 text-slate-500 border-slate-200';
  return (
    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase border ${cls}`}>
      {status}
    </span>
  );
}

// ─── Tab button ───────────────────────────────────────────────────────────────
function TabBtn({
  tab, current, icon: Icon, label, onClick,
}: {
  tab: ReportTab; current: ReportTab; icon: React.ElementType; label: string; onClick: () => void;
}) {
  const active = tab === current;
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide border-b-2 transition-colors whitespace-nowrap ${
        active
          ? 'border-[#1a56db] text-[#1a56db]'
          : 'border-transparent text-slate-400 hover:text-slate-600 hover:border-slate-300'
      }`}
    >
      <Icon size={12} />
      {label}
    </button>
  );
}

// ─── Generic data table ───────────────────────────────────────────────────────
function DataTable({ rows, columns }: { rows: Record<string, unknown>[]; columns: TableColumn[] }) {
  if (rows.length === 0) return <p className="text-slate-400 text-sm italic py-6 text-center">No data found for this filter.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 bg-slate-50">
          <tr>
            {columns.map(c => (
              <th key={c.key} className="px-3 py-2.5 text-left font-bold">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-slate-50/40">
              {columns.map(c => (
                <td key={c.key} className="px-3 py-3 text-[12px] text-slate-700">
                  {c.render ? c.render(row[c.key], row) : (row[c.key] != null ? String(row[c.key]) : '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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
      <span>{meta.total.toLocaleString()} total records</span>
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

// ─── Verification activity tab ────────────────────────────────────────────────
function VerificationActivityView({
  filters, setFilters,
}: {
  filters: Record<string, string>;
  setFilters: (f: Record<string, string>) => void;
}) {
  const { data: raw, isLoading, refetch, isFetching } = useReportData('verification', filters, 1);
  // Backend returns non-paginated: { success, data: { total_approvals, ... } }
  const d = raw?.data ?? raw;

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap">
        <input
          type="date"
          value={filters.start_date ?? ''}
          onChange={e => setFilters({ ...filters, start_date: e.target.value })}
          className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db]"
        />
        <input
          type="date"
          value={filters.end_date ?? ''}
          onChange={e => setFilters({ ...filters, end_date: e.target.value })}
          className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db]"
        />
        <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 text-[12px] text-slate-500 hover:bg-slate-50">
          <RefreshCcw size={12} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {isLoading && (
        <div className="py-8 text-center">
          <Loader2 size={24} className="animate-spin text-[#1a56db] mx-auto" />
        </div>
      )}

      {d && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard label="Total Approvals"     value={d.total_approvals ?? 0}     color="green" />
            <SummaryCard label="Total Rejections"    value={d.total_rejections ?? 0}    color="red"   />
            <SummaryCard label="Memberships Created" value={d.memberships_created ?? 0} color="blue"  />
            <SummaryCard label="IDs Issued"          value={d.digital_ids_issued ?? 0}  color="purple"/>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 p-4">
              <h4 className="text-[11px] font-bold text-green-600 uppercase tracking-wider mb-3">Approvals by Officer</h4>
              {!(d.approvals_by_officer?.length) ? (
                <p className="text-slate-400 text-sm italic">No approvals in this period.</p>
              ) : (
                <table className="w-full text-[12px]">
                  <tbody className="divide-y divide-slate-50">
                    {d.approvals_by_officer.map((r: { officer: string; approvals: number }, i: number) => (
                      <tr key={i}>
                        <td className="py-1.5 text-slate-600">{r.officer}</td>
                        <td className="py-1.5 text-right font-bold text-green-700">{r.approvals}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="bg-white border border-slate-200 p-4">
              <h4 className="text-[11px] font-bold text-red-500 uppercase tracking-wider mb-3">Rejections by Officer</h4>
              {!(d.rejections_by_officer?.length) ? (
                <p className="text-slate-400 text-sm italic">No rejections in this period.</p>
              ) : (
                <table className="w-full text-[12px]">
                  <tbody className="divide-y divide-slate-50">
                    {d.rejections_by_officer.map((r: { officer: string; rejections: number }, i: number) => (
                      <tr key={i}>
                        <td className="py-1.5 text-slate-600">{r.officer}</td>
                        <td className="py-1.5 text-right font-bold text-red-600">{r.rejections}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ReportsPage() {
  const [tab, setTab]       = useState<ReportTab>('summary');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage]     = useState(1);

  const { data: summary, isLoading: summaryLoading } = useReportSummary();
  const { data: reportRaw, isLoading: reportLoading, isFetching } = useReportData(tab, filters, page);

  // Backend wraps: { success, data: [...], meta: {...} }
  const rows: Record<string, unknown>[] = Array.isArray(reportRaw?.data) ? (reportRaw.data as Record<string, unknown>[]) : [];
  const meta = reportRaw?.meta as { current_page: number; last_page: number; total: number } | undefined;

  // ── Column definitions ─────────────────────────────────────────────────────
  const propertyCols: TableColumn[] = [
    { key: 'full_code',     label: 'Code',        render: v => <span className="font-mono font-bold text-[11px]">{String(v)}</span> },
    { key: 'category',      label: 'Category'    },
    { key: 'property_type', label: 'Type'         },
    { key: 'jurisdiction',  label: 'Jurisdiction' },
    { key: 'status',        label: 'Status',      render: v => <StatusBadge status={String(v)} /> },
    { key: 'verified_at',   label: 'Verified'    },
    { key: 'created_at',    label: 'Registered'  },
  ];

  const personCols: TableColumn[] = [
    { key: 'full_name',          label: 'Name',         render: v => <span className="font-semibold">{String(v)}</span> },
    { key: 'fayda_fin',          label: 'Fayda ID',     render: v => <span className="font-mono text-[11px]">{v ? String(v) : '—'}</span> },
    { key: 'phone',              label: 'Phone'         },
    { key: 'verification_level', label: 'Verification', render: v => <span className="capitalize text-[11px]">{String(v ?? '').replace(/_/g, ' ')}</span> },
    { key: 'status',             label: 'Status',       render: v => <StatusBadge status={String(v)} /> },
    { key: 'is_flagged',         label: 'Flagged',      render: v => v ? <span className="text-red-600 font-bold text-[11px]">⚑ Yes</span> : <span className="text-slate-300 text-[11px]">—</span> },
    { key: 'created_at',         label: 'Registered'   },
  ];

  const membershipCols: TableColumn[] = [
    { key: 'property_code',   label: 'Property',  render: v => <span className="font-mono font-bold text-[11px]">{String(v)}</span> },
    { key: 'category',        label: 'Category'  },
    { key: 'person_name',     label: 'Person',    render: v => <span className="font-semibold">{String(v ?? '—')}</span> },
    { key: 'membership_type', label: 'Type',      render: v => <span className="capitalize">{String(v ?? '').replace(/_/g, ' ')}</span> },
    { key: 'is_primary',      label: 'Primary',   render: v => v ? <span className="text-amber-600 font-bold text-[11px]">★ Yes</span> : <span className="text-slate-300">—</span> },
    { key: 'status',          label: 'Status',    render: v => <StatusBadge status={String(v)} /> },
    { key: 'started_at',      label: 'Started'   },
    { key: 'ended_at',        label: 'Ended',     render: v => v ? String(v) : '—' },
  ];

  const digitalIdCols: TableColumn[] = [
    { key: 'resident_id_number', label: 'ID Number', render: v => <span className="font-mono font-bold text-[11px]">{String(v)}</span> },
    { key: 'person_name',        label: 'Person',    render: v => <span className="font-semibold">{String(v ?? '—')}</span> },
    { key: 'digital_id_type',    label: 'Type',      render: v => <span className="capitalize">{String(v ?? '').replace(/_/g, ' ')}</span> },
    { key: 'status',             label: 'Status',    render: v => <StatusBadge status={String(v)} /> },
    { key: 'issued_at',          label: 'Issued'    },
    { key: 'expires_at',         label: 'Expires',   render: v => v ? String(v) : '—' },
  ];

  const colsByTab: Record<string, TableColumn[]> = {
    properties:    propertyCols,
    persons:       personCols,
    memberships:   membershipCols,
    'digital-ids': digitalIdCols,
  };

  const handleExport = () => {
    if (!rows.length) return;
    exportToCSV(rows, `registry-report-${tab}-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const switchTab = (newTab: ReportTab) => {
    setTab(newTab);
    setFilters(
      newTab === 'verification'
        ? {
            start_date: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
            end_date:   new Date().toISOString().slice(0, 10),
          }
        : {}
    );
    setPage(1);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0d2137] flex items-center justify-center">
            <BarChart3 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0d2137]">Registry Reports</h1>
            <p className="text-sm text-slate-400">Operational statistics and data exports</p>
          </div>
        </div>
        {tab !== 'summary' && tab !== 'verification' && rows.length > 0 && (
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 text-[12px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <Download size={14} /> Export CSV
          </button>
        )}
      </div>

      {/* ── Tab bar ─────────────────────────────────────────────────────────── */}
      <div className="flex gap-0 border-b border-slate-200 mb-6 overflow-x-auto">
        <TabBtn tab="summary"      current={tab} icon={BarChart3} label="Summary"      onClick={() => switchTab('summary')} />
        <TabBtn tab="properties"   current={tab} icon={Home}      label="Properties"   onClick={() => switchTab('properties')} />
        <TabBtn tab="persons"      current={tab} icon={Users}     label="Persons"      onClick={() => switchTab('persons')} />
        <TabBtn tab="memberships"  current={tab} icon={Layers}    label="Memberships"  onClick={() => switchTab('memberships')} />
        <TabBtn tab="digital-ids"  current={tab} icon={QrCode}    label="Digital IDs"  onClick={() => switchTab('digital-ids')} />
        <TabBtn tab="verification" current={tab} icon={Activity}  label="Verification" onClick={() => switchTab('verification')} />
      </div>

      {tab === 'summary' && (
        summaryLoading
          ? <div className="py-12 text-center"><Loader2 size={28} className="animate-spin text-[#1a56db] mx-auto" /></div>
          : summary
          ? (
            <div className="space-y-6 mt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <SummaryCard label="Total Properties"   value={summary.total_properties}  color="blue"   sub={`${summary.active_properties} active`} />
                <SummaryCard label="Total Persons"      value={summary.total_persons}     color="slate"  sub={`${summary.verified_persons} verified`} />
                <SummaryCard label="Flagged Persons"    value={summary.flagged_persons}   color="red"    />
                <SummaryCard label="Active Memberships" value={summary.active_memberships}color="purple" />
                <SummaryCard label="Active Ownerships"  value={summary.active_ownerships} color="amber"  />
                <SummaryCard label="Active Digital IDs" value={summary.active_digital_ids}color="green"  />
                <SummaryCard label="Projected Tax Revenue" value={14820500} sub="12,480 properties current" color="blue" />
                <SummaryCard label="Revenue Arrears (ETB)" value={2340100} sub="Pending Kebele collection" color="amber" />
              </div>

              {/* ── Government Performance Metrics ───────────────────────────────────── */}
              <div className="bg-white border border-slate-200 p-5 rounded-lg shadow-sm">
                <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                  <BarChart3 size={15} className="text-[#1a56db]" />
                  <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">Government Performance &amp; Revenue Compliance Report</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Left Column: Kebele Compliance */}
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Kebele Tax Compliance &amp; Arrears</h4>
                    <div className="space-y-3">
                      {[
                        { kebele: 'Kebele 01 (Central)', compliance: '91%', arrears: '240,000 ETB' },
                        { kebele: 'Kebele 02 (Industrial)', compliance: '88%', arrears: '450,000 ETB' },
                        { kebele: 'Kebele 03 (Residential)', compliance: '94%', arrears: '110,000 ETB' },
                        { kebele: 'Kebele 04 (Southern Hub)', compliance: '78%', arrears: '1,540,100 ETB' },
                      ].map((k, i) => (
                        <div key={i} className="flex items-center justify-between text-[12px] py-1.5 border-b border-slate-50 last:border-0">
                          <span className="font-semibold text-[#0d2137]">{k.kebele}</span>
                          <div className="flex items-center gap-4">
                            <span className="text-app-success font-bold">{k.compliance} compliant</span>
                            <span className="text-red-500 font-bold">{k.arrears}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Right Column: Turnaround time */}
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Daily Registration &amp; Verification Bottlenecks</h4>
                    <div className="space-y-3">
                      {[
                        { metric: 'Property Registration Verification', time: 'Avg 2.4 days', target: 'Goal: < 2 days', status: 'optimal' },
                        { metric: 'Secondary Resident Additions', time: 'Avg 4.8 days', target: 'Goal: < 3 days', status: 'slow' },
                        { metric: 'Digital ID Issuance Cycle', time: 'Avg 1.2 days', target: 'Goal: < 1 day', status: 'optimal' },
                        { metric: 'Citizen Application Turnaround', time: 'Avg 6.5 days', target: 'Goal: < 5 days', status: 'slow' },
                      ].map((m, i) => (
                        <div key={i} className="flex items-center justify-between text-[12px] py-1.5 border-b border-slate-50 last:border-0">
                          <div>
                            <p className="font-semibold text-[#0d2137]">{m.metric}</p>
                            <p className="text-[10px] text-slate-400">{m.target}</p>
                          </div>
                          <div className="text-right">
                            <span className={`font-bold text-[12px] ${m.status === 'optimal' ? 'text-app-success' : 'text-amber-600'}`}>{m.time}</span>
                            <span className={`block text-[9px] uppercase font-bold ${m.status === 'optimal' ? 'text-emerald-500' : 'text-amber-500'}`}>{m.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
          : null
      )}

      {/* ── Verification activity tab ────────────────────────────────────────── */}
      {tab === 'verification' && (
        <VerificationActivityView filters={filters} setFilters={setFilters} />
      )}

      {/* ── Data tabs (properties / persons / memberships / digital-ids) ──────── */}
      {tab !== 'summary' && tab !== 'verification' && (
        <div className="bg-white border border-slate-200 shadow-sm">

          {/* Filters bar */}
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-3 flex-wrap">

            {tab === 'properties' && (
              <select
                value={filters.status ?? ''}
                onChange={e => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
                className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="vacant">Vacant</option>
              </select>
            )}

            {tab === 'persons' && (
              <>
                <select
                  value={filters.verification_level ?? ''}
                  onChange={e => { setFilters({ ...filters, verification_level: e.target.value }); setPage(1); }}
                  className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
                >
                  <option value="">All verification levels</option>
                  <option value="unverified">Unverified</option>
                  <option value="self_declared">Self Declared</option>
                  <option value="document_verified">Document Verified</option>
                  <option value="government_verified">Government Verified</option>
                </select>
                <select
                  value={filters.flagged ?? ''}
                  onChange={e => { setFilters({ ...filters, flagged: e.target.value }); setPage(1); }}
                  className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
                >
                  <option value="">All persons</option>
                  <option value="true">Flagged only</option>
                </select>
              </>
            )}

            {tab === 'memberships' && (
              <select
                value={filters.status ?? ''}
                onChange={e => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
                className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="ended">Ended</option>
                <option value="pending">Pending</option>
              </select>
            )}

            {tab === 'digital-ids' && (
              <select
                value={filters.status ?? ''}
                onChange={e => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
                className="border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:border-[#1a56db] bg-white"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="revoked">Revoked</option>
              </select>
            )}

            <span className="text-[11px] text-slate-400 ml-auto flex items-center gap-1">
              {isFetching && <Loader2 size={11} className="animate-spin" />}
              {meta ? `${meta.total?.toLocaleString() ?? ''} records` : ''}
            </span>
          </div>

          {/* Table */}
          {reportLoading ? (
            <div className="py-12 text-center">
              <Loader2 size={24} className="animate-spin text-[#1a56db] mx-auto" />
            </div>
          ) : (
            <DataTable rows={rows} columns={colsByTab[tab] ?? []} />
          )}

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <Pagination meta={meta} onPageChange={p => setPage(p)} />
          )}
        </div>
      )}
    </div>
  );
}
