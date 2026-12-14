import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Calendar, X, ChevronRight, Search, Plus } from 'lucide-react';
import { useApplicationList } from '../../hooks/useApplications';
import { ApplicationStatusBadge } from '../../components/ApplicationStatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { COLORS, SHADOWS } from '../../styles/theme';
import type { ApplicationListItem } from '../../api/applications';

// ─── Status tabs ──────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { label: 'All',              value: undefined },
  { label: 'Submitted',        value: 'submitted' },
  { label: 'In Progress',      value: 'in_progress' },
  { label: 'Awaiting Me',      value: 'awaiting_citizen' },
  { label: 'Under Review',     value: 'under_review' },
  { label: 'Approved',         value: 'approved' },
  { label: 'Rejected',         value: 'rejected' },
  { label: 'Cancelled',        value: 'cancelled' },
  { label: 'Closed',           value: 'closed' },
] as const;

// ─── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({ progress }: { progress: ApplicationListItem['progress'] }) {
  if (!progress || progress.total === 0) {
    return <span className="text-[12px]" style={{ color: COLORS.slate400 }}>—</span>;
  }
  const done  = progress.percent === 100;
  const color = done ? COLORS.success : COLORS.gold;
  return (
    <div className="space-y-1 min-w-[110px]">
      {/* Sharp track — use `rounded` (4px) not rounded-full */}
      <div
        className="h-1.5 rounded overflow-hidden"
        style={{ background: COLORS.slate100 }}
        role="progressbar"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded transition-all"
          style={{ width: `${progress.percent}%`, background: color }}
        />
      </div>
      <span className="text-[10.5px] whitespace-nowrap" style={{ color: COLORS.slate500 }}>
        Step {progress.completed}/{progress.total} · {progress.percent}%
      </span>
    </div>
  );
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 shrink-0" style={{ background: COLORS.slate100 }} />
          <div className="space-y-1.5">
            <div className="h-3 w-32 rounded" style={{ background: COLORS.slate200 }} />
            <div className="h-2.5 w-20 rounded" style={{ background: COLORS.slate100 }} />
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5"><div className="h-3 w-20 rounded" style={{ background: COLORS.slate100 }} /></td>
      <td className="px-4 py-3.5"><div className="h-5 w-20 rounded" style={{ background: COLORS.slate100 }} /></td>
      <td className="px-4 py-3.5">
        <div className="space-y-1.5">
          <div className="h-1.5 w-24 rounded" style={{ background: COLORS.slate100 }} />
          <div className="h-2.5 w-16 rounded" style={{ background: COLORS.slate100 }} />
        </div>
      </td>
      <td className="px-4 py-3.5"><div className="h-7 w-24 rounded" style={{ background: COLORS.slate100 }} /></td>
    </tr>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(s: string | null) {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const ApplicationList = () => {
  const [activeStatus, setActiveStatus] = useState<string | undefined>(undefined);
  const [dateFrom,     setDateFrom]     = useState('');
  const [dateTo,       setDateTo]       = useState('');
  const [page,         setPage]         = useState(1);

  const hasFilters = activeStatus !== undefined || !!dateFrom || !!dateTo;

  const { data, isLoading, isFetching } = useApplicationList({
    status:    activeStatus,
    date_from: dateFrom || undefined,
    date_to:   dateTo   || undefined,
    page,
  });

  const applications = data?.data ?? [];
  const meta         = data?.meta;
  const showSkeleton = isLoading || isFetching;

  const handleStatus = (v: string | undefined) => { setActiveStatus(v); setPage(1); };
  const handleClear  = () => { setActiveStatus(undefined); setDateFrom(''); setDateTo(''); setPage(1); };
  const handlePage   = (p: number) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className="space-y-5 max-w-[1100px]">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight" style={{ color: COLORS.navy }}>
            My Applications
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: COLORS.slate500 }}>
            Track and manage your submitted government service applications.
          </p>
        </div>
        <Link
          to="/e-services"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 shrink-0"
          style={{ background: COLORS.gold, borderRadius: 0 }}
        >
          <Plus size={14} />
          New Application
        </Link>
      </div>

      {/* ── Filter bar ──────────────────────────────────────────────────────── */}
      <div
        className="bg-white"
        style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm, borderRadius: 0 }}
      >
        {/* Row 1: Status tabs */}
        <div
          className="px-4 pt-3 pb-2"
          style={{ borderBottom: `1px solid ${COLORS.slate100}` }}
        >
          <div
            className="flex items-center gap-1.5 overflow-x-auto"
            role="tablist"
            aria-label="Filter by status"
            style={{ scrollbarWidth: 'none' }}
          >
            {STATUS_TABS.map(tab => {
              const active = tab.value === activeStatus;
              return (
                <button
                  key={tab.label}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleStatus(tab.value)}
                  className="px-3 py-1.5 text-[12px] font-semibold transition-all shrink-0"
                  style={{
                    background:   active ? COLORS.navy : COLORS.slate100,
                    color:        active ? '#fff' : COLORS.slate600,
                    border:       `1px solid ${active ? COLORS.navy : COLORS.slate200}`,
                    borderRadius: 0,
                    whiteSpace:   'nowrap',
                  }}
                  onMouseEnter={e => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background = COLORS.slate200;
                      (e.currentTarget as HTMLElement).style.borderColor = COLORS.slate300;
                    }
                  }}
                  onMouseLeave={e => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background = COLORS.slate100;
                      (e.currentTarget as HTMLElement).style.borderColor = COLORS.slate200;
                    }
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Date range + clear */}
        <div className="px-4 py-2.5 flex flex-wrap items-center gap-2">
          <Calendar size={13} style={{ color: COLORS.slate400 }} className="shrink-0" />
          <label htmlFor="date-from" className="text-[12px] whitespace-nowrap" style={{ color: COLORS.slate500 }}>
            From
          </label>
          <input
            id="date-from"
            type="date"
            value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1); }}
            className="text-[12px] px-2 py-1 outline-none focus:ring-1"
            style={{ border: `1px solid ${COLORS.slate200}`, color: COLORS.slate700, borderRadius: 0 }}
          />
          <label htmlFor="date-to" className="text-[12px] whitespace-nowrap" style={{ color: COLORS.slate500 }}>
            To
          </label>
          <input
            id="date-to"
            type="date"
            value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1); }}
            className="text-[12px] px-2 py-1 outline-none focus:ring-1"
            style={{ border: `1px solid ${COLORS.slate200}`, color: COLORS.slate700, borderRadius: 0 }}
          />
          {hasFilters && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1 text-[12px] font-medium transition-colors hover:opacity-80 ml-1"
              style={{ color: COLORS.slate500 }}
            >
              <X size={12} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Table card ──────────────────────────────────────────────────────── */}
      <div
        className="bg-white overflow-hidden"
        style={{
          border:       `1px solid ${COLORS.slate200}`,
          boxShadow:    SHADOWS.sm,
          borderRadius: 0,
        }}
      >
        {/* Toolbar */}
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}
        >
          <span className="text-[11.5px] font-medium" style={{ color: COLORS.slate500 }}>
            {meta
              ? `${meta.total} application${meta.total !== 1 ? 's' : ''}${hasFilters ? ' (filtered)' : ''}`
              : ''}
          </span>
          {(isLoading || isFetching) && (
            <span className="text-[11px] flex items-center gap-1.5" style={{ color: COLORS.slate400 }}>
              <span
                className="w-3 h-3 border-2 border-t-transparent animate-spin inline-block"
                style={{
                  borderColor: `${COLORS.gold} transparent transparent transparent`,
                  borderRadius: '50%',
                }}
              />
              Loading…
            </span>
          )}
        </div>

        {/* ── Desktop table ────────────────────────────────────────────────── */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ background: COLORS.slate50, borderBottom: `1px solid ${COLORS.slate100}` }}>
                {['Service & Reference', 'Submitted On', 'Status', 'Progress', 'Action'].map(h => (
                  <th
                    key={h}
                    className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: COLORS.slate400 }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {showSkeleton ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      {/* Sharp icon container */}
                      <div
                        className="w-12 h-12 flex items-center justify-center"
                        style={{ background: COLORS.slate100, border: `1px solid ${COLORS.slate200}` }}
                      >
                        <Search size={20} style={{ color: COLORS.slate300 }} />
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold mb-1" style={{ color: COLORS.slate700 }}>
                          {hasFilters ? 'No applications match your filters' : 'No applications yet'}
                        </p>
                        <p className="text-[12px]" style={{ color: COLORS.slate400 }}>
                          {hasFilters
                            ? 'Try adjusting your filters or clearing them to see all applications.'
                            : 'Submit your first application to get started.'}
                        </p>
                      </div>
                      {hasFilters ? (
                        <button
                          onClick={handleClear}
                          className="text-[12.5px] font-semibold px-3 py-1.5 transition-colors"
                          style={{
                            color:        COLORS.navy,
                            border:       `1px solid ${COLORS.slate200}`,
                            background:   COLORS.slate50,
                            borderRadius: 0,
                          }}
                        >
                          Clear filters
                        </button>
                      ) : (
                        <Link
                          to="/e-services"
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold px-3 py-1.5 transition-colors"
                          style={{
                            color:        COLORS.white,
                            background:   COLORS.gold,
                            borderRadius: 0,
                          }}
                        >
                          <Plus size={13} /> Browse Services
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                applications.map(app => (
                  <tr
                    key={app.id}
                    className="transition-colors"
                    style={{ borderTop: `1px solid ${COLORS.slate100}` }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = COLORS.slate50}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    {/* Service & Reference */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 flex items-center justify-center shrink-0"
                          style={{ background: COLORS.slate100, border: `1px solid ${COLORS.slate200}` }}
                        >
                          <FileText size={14} style={{ color: COLORS.slate400 }} />
                        </div>
                        <div>
                          <p className="text-[13px] font-semibold leading-tight" style={{ color: COLORS.navy }}>
                            {app.service.name}
                          </p>
                          <p
                            className="text-[10.5px] mt-0.5 font-mono text-slate-400"
                          >
                            {app.reference_no}
                          </p>
                        </div>
                      </div>
                    </td>
                    {/* Submitted date */}
                    <td className="px-4 py-3.5 text-[12.5px] whitespace-nowrap" style={{ color: COLORS.slate600 }}>
                      {fmtDate(app.submitted_at)}
                    </td>
                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <ApplicationStatusBadge status={app.status.value} label={app.status.label} />
                    </td>
                    {/* Progress */}
                    <td className="px-4 py-3.5">
                      <ProgressBar progress={app.progress} />
                    </td>
                    {/* Action */}
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/dashboard/applications/${app.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold transition-colors"
                        style={{
                          color:        COLORS.navy,
                          border:       `1px solid ${COLORS.slate300}`,
                          background:   '#fff',
                          borderRadius: 0,
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.background = COLORS.slate50}
                        onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.background = '#fff'}
                      >
                        View Details <ChevronRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Mobile cards ─────────────────────────────────────────────────── */}
        <div className="sm:hidden" style={{ borderTop: `1px solid ${COLORS.slate100}` }}>
          {showSkeleton ? (
            [1, 2, 3].map(i => (
              <div
                key={i}
                className="p-4 space-y-2.5 animate-pulse"
                style={{ borderBottom: `1px solid ${COLORS.slate100}` }}
              >
                <div className="h-3.5 w-3/4 rounded" style={{ background: COLORS.slate100 }} />
                <div className="h-3 w-1/2 rounded" style={{ background: COLORS.slate100 }} />
                <div className="h-2 w-1/3 rounded" style={{ background: COLORS.slate100 }} />
              </div>
            ))
          ) : applications.length === 0 ? (
            <div className="p-10 text-center">
              <div
                className="w-10 h-10 flex items-center justify-center mx-auto mb-3"
                style={{ background: COLORS.slate100, border: `1px solid ${COLORS.slate200}` }}
              >
                <FileText size={18} style={{ color: COLORS.slate300 }} />
              </div>
              <p className="text-[13px] font-semibold mb-1" style={{ color: COLORS.slate700 }}>
                {hasFilters ? 'No matching applications' : 'No applications yet'}
              </p>
              <p className="text-[12px] mb-4" style={{ color: COLORS.slate400 }}>
                {hasFilters ? 'Try clearing your filters.' : 'Submit your first application to get started.'}
              </p>
              {hasFilters ? (
                <button
                  onClick={handleClear}
                  className="text-[12px] font-semibold"
                  style={{ color: COLORS.gold }}
                >
                  Clear filters
                </button>
              ) : (
                <Link
                  to="/e-services"
                  className="text-[12px] font-semibold"
                  style={{ color: COLORS.gold }}
                >
                  Browse Services →
                </Link>
              )}
            </div>
          ) : (
            applications.map(app => (
              <div
                key={app.id}
                className="p-4"
                style={{ borderBottom: `1px solid ${COLORS.slate100}` }}
              >
                {/* Top row: service name + status */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold leading-tight" style={{ color: COLORS.navy }}>
                      {app.service.name}
                    </p>
                    <p
                      className="text-[11px] font-mono text-slate-400"
                    >
                      {app.reference_no}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status.value} label={app.status.label} />
                </div>
                {/* Submitted date */}
                <p className="text-[11.5px] mb-2.5" style={{ color: COLORS.slate500 }}>
                  Submitted {fmtDate(app.submitted_at)}
                </p>
                {/* Progress + View link */}
                <div className="flex items-center justify-between gap-3">
                  <ProgressBar progress={app.progress} />
                  <Link
                    to={`/dashboard/applications/${app.id}`}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold shrink-0 px-2.5 py-1.5 transition-colors"
                    style={{
                      color:        COLORS.navy,
                      border:       `1px solid ${COLORS.slate300}`,
                      background:   '#fff',
                      borderRadius: 0,
                    }}
                  >
                    View <ChevronRight size={11} />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Pagination ──────────────────────────────────────────────────────── */}
      {meta && meta.last_page >= 1 && !showSkeleton && applications.length > 0 && (
        <Pagination
          currentPage={meta.current_page}
          lastPage={meta.last_page}
          total={meta.total}
          from={meta.from}
          to={meta.to}
          itemLabel="applications"
          onPageChange={handlePage}
        />
      )}
    </div>
  );
};

export default ApplicationList;
