import { Link } from 'react-router-dom';
import {
  FileText, Bell, CheckCircle2, Map, ArrowRight,
  TrendingUp, ChevronRight, BookOpen, Newspaper,
  ClipboardList, Calendar,
} from 'lucide-react';
import { useDashboardSummary, useApplicationList } from '../../hooks/useApplications';
import { usePublicServices } from '../../hooks/public/usePublicServices';
import { useGetMe } from '../../hooks/public/usePublicAuth';
import { ApplicationStatusBadge } from '../../components/ApplicationStatusBadge';
import { COLORS, SHADOWS } from '../../styles/theme';
import type { ApplicationListItem } from '../../api/applications';

// ─── Constants ────────────────────────────────────────────────────────────────
const TERMINAL = ['approved', 'rejected', 'cancelled', 'closed'];

const CIVIC_RESOURCES = [
  { label: 'Subcity Map',        href: '/district',                  icon: Map,       desc: 'Zoning & Planning' },
  { label: 'By-laws & Policies', href: '/administration/leadership', icon: BookOpen,  desc: 'Local Regulations' },
  { label: 'News & Alerts',      href: '/news/latest',               icon: Newspaper, desc: 'Stay Informed' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function fmtDate(s: string | null) {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getCurrentStep(app: ApplicationListItem): string {
  if (!('steps' in app) || !Array.isArray((app as any).steps)) return '—';
  const steps: Array<{ status: { value: string }; service_step: { title: string; step_order: number } }> =
    (app as any).steps;
  const sorted = [...steps].sort((a, b) => a.service_step.step_order - b.service_step.step_order);
  const current = sorted.find(s => s.status.value !== 'completed' && s.status.value !== 'skipped');
  return current?.service_step.title ?? '—';
}

function buildChartData(apps: ApplicationListItem[]) {
  const today = new Date();
  const days: { label: string; date: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleString('en-US', { month: 'short', day: 'numeric' });
    days.push({ label, date: dateStr, count: 0 });
  }
  for (const app of apps) {
    if (!app.submitted_at) continue;
    const entry = days.find(d => d.date === app.submitted_at!.slice(0, 10));
    if (entry) entry.count++;
  }
  return days;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: number | undefined;
  icon: React.ElementType;
  loading: boolean;
  accent: string;
  sub?: string;
  subColor?: string;
}

function StatCard({ label, value, icon: Icon, loading, accent, sub, subColor }: StatCardProps) {
  return (
    <div
      className="bg-white rounded-sm relative overflow-hidden"
      style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm }}
    >
      {/* Top accent bar */}
      <div style={{ height: 3, background: accent }} />

      <div className="p-4">
        {/* Icon row */}
        <div className="flex items-center justify-between mb-3">
          <div
            className="w-9 h-9 rounded flex items-center justify-center"
            style={{ background: `${accent}18` }}
          >
            <Icon size={17} style={{ color: accent }} />
          </div>
          <ChevronRight size={13} style={{ color: COLORS.slate300 }} />
        </div>

        {/* Value */}
        {loading ? (
          <div className="h-7 w-10 rounded animate-pulse mb-1.5" style={{ background: COLORS.slate100 }} />
        ) : (
          <p className="text-[26px] font-bold leading-none" style={{ color: COLORS.navy }}>
            {value ?? 0}
          </p>
        )}

        {/* Label */}
        <p className="text-[11.5px] font-medium mt-1.5 leading-tight" style={{ color: COLORS.slate500 }}>
          {label}
        </p>

        {/* Sub */}
        {sub && (
          <p className="text-[10.5px] font-semibold mt-1 leading-tight" style={{ color: subColor ?? COLORS.slate400 }}>
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Area Chart ───────────────────────────────────────────────────────────────
function AreaChart({ data }: { data: { label: string; count: number }[] }) {
  const W = 560, H = 100;
  const max     = Math.max(...data.map(d => d.count), 1);
  const n       = data.length;
  const xStep   = W / (n - 1);
  const hasData = data.some(d => d.count > 0);

  const pts      = data.map((d, i) => ({ x: i * xStep, y: H - (d.count / max) * H }));
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${((n - 1) * xStep).toFixed(1)},${H} L0,${H} Z`;
  const labelIdx = [0, 7, 14, 21, 29];
  const peakIdx  = data.reduce((b, d, i) => d.count > data[b].count ? i : b, 0);
  const peak     = data[peakIdx];

  return (
    <div className="bg-white rounded p-4 sm:p-5"
      style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp size={14} style={{ color: COLORS.gold }} />
          <span className="text-[13px] font-semibold" style={{ color: COLORS.navy }}>
            Application Overview
          </span>
        </div>
        <span className="text-[10.5px] px-2.5 py-1 rounded font-medium"
          style={{ background: COLORS.slate100, color: COLORS.slate500 }}>
          Last 30 Days
        </span>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H + 22}`} width="100%" style={{ minWidth: 240 }}>
          <defs>
            <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.gold} stopOpacity="0.2" />
              <stop offset="100%" stopColor={COLORS.gold} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0, 0.33, 0.66, 1].map(f => (
            <line key={f} x1={0} y1={H - f * H} x2={W} y2={H - f * H}
              stroke={COLORS.slate100} strokeWidth={1} />
          ))}
          {hasData ? (
            <>
              <path d={areaPath} fill="url(#ag)" />
              <path d={linePath} fill="none" stroke={COLORS.gold} strokeWidth={2}
                strokeLinejoin="round" strokeLinecap="round" />
              {peak.count > 0 && (
                <>
                  <circle cx={pts[peakIdx].x} cy={pts[peakIdx].y} r={4} fill={COLORS.gold} />
                  <text x={pts[peakIdx].x} y={pts[peakIdx].y - 8} textAnchor="middle"
                    fill={COLORS.gold} fontSize={10} fontWeight={700}>
                    {peak.count}
                  </text>
                </>
              )}
            </>
          ) : (
            <text x={W / 2} y={H / 2} textAnchor="middle" dominantBaseline="middle"
              fill={COLORS.slate300} fontSize={11}>
              No submissions in the last 30 days
            </text>
          )}
          {labelIdx.map(idx => {
            const d = data[idx];
            if (!d) return null;
            return (
              <text key={idx} x={idx * xStep} y={H + 15} textAnchor="middle"
                fill={COLORS.slate400} fontSize={9}>
                {d.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ─── Card wrapper ─────────────────────────────────────────────────────────────
function Card({ title, action, children }: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded overflow-hidden"
      style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm }}>
      <div className="flex items-center justify-between px-4 sm:px-5 py-3.5"
        style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
        <h3 className="text-[13px] font-semibold" style={{ color: COLORS.navy }}>{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[120, 140, 80, 70, 60, 50].map((w, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3 rounded" style={{ width: w, background: COLORS.slate100 }} />
        </td>
      ))}
    </tr>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function UserDashboard() {
  const { data: meData }                               = useGetMe();
  const { data: summary,      isLoading: sumLoading  } = useDashboardSummary();
  const { data: appData,      isLoading: appsLoading } = useApplicationList({ per_page: 15 });
  const { data: servicesData, isLoading: svcLoading  } = usePublicServices({ per_page: 3 });

  const user       = meData?.user;
  const firstName  = user?.name?.split(' ')[0] ?? '';
  const allApps    = appData?.data ?? [];
  const activeApps = allApps.filter(a => !TERMINAL.includes(a.status.value));
  const chartData  = buildChartData(allApps);

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'long', day: 'numeric', year: 'numeric',
  });

  return (
    <div className="space-y-4 sm:space-y-5 max-w-[1200px]">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-bold leading-tight" style={{ color: COLORS.navy }}>
            {getGreeting()}{firstName ? `, ${firstName}` : ''} 👋
          </h1>
          <p className="text-[12px] sm:text-[12.5px] mt-1" style={{ color: COLORS.slate500 }}>
            Manage your civic applications and access essential government services.
          </p>
        </div>
        {/* Date badge — inline on mobile, card on desktop */}
        <div className="flex items-center gap-2 self-start px-3 py-2 rounded shrink-0"
          style={{ background: '#fff', border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm }}>
          <Calendar size={13} style={{ color: COLORS.gold, flexShrink: 0 }} />
          <div>
            <p className="text-[11px] font-semibold whitespace-nowrap" style={{ color: COLORS.navy }}>
              {todayStr}
            </p>
            <p className="text-[10px]" style={{ color: COLORS.slate400 }}>Gelan Sub-City</p>
          </div>
        </div>
      </div>

      {/* ── Stat cards — 1 col mobile, 2 col sm, 4 col lg ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Active Applications"
          value={summary?.active_count}
          icon={FileText}
          loading={sumLoading}
          accent={COLORS.gold}
          sub="In progress"
          subColor={COLORS.gold}
        />
        <StatCard
          label="Pending Actions"
          value={summary?.pending_actions_count}
          icon={Bell}
          loading={sumLoading}
          accent="#f59e0b"
          sub={summary?.pending_actions_count ? 'Requires attention' : 'All clear'}
          subColor={summary?.pending_actions_count ? '#d97706' : COLORS.slate400}
        />
        <StatCard
          label="Approved Today"
          value={summary?.approved_today_count}
          icon={CheckCircle2}
          loading={sumLoading}
          accent="#10b981"
          sub={summary?.approved_today_count ? 'Great progress!' : 'No approvals yet'}
          subColor={summary?.approved_today_count ? '#059669' : COLORS.slate400}
        />
        <StatCard
          label="Total Applications"
          value={allApps.length}
          icon={ClipboardList}
          loading={appsLoading}
          accent={COLORS.info}
          sub="All time"
          subColor={COLORS.slate400}
        />
      </div>

      {/* ── Two-column layout ── */}
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-5">

        {/* ── Left column ── */}
        <div className="flex-1 min-w-0 space-y-4 sm:space-y-5">

          {/* Chart */}
          <AreaChart data={chartData} />

          {/* Active Applications */}
          <Card
            title="Active Applications"
            action={
              <Link to="/dashboard/applications"
                className="text-[11.5px] font-semibold hover:underline flex items-center gap-1"
                style={{ color: COLORS.gold }}>
                View All <ChevronRight size={12} />
              </Link>
            }
          >
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr style={{ background: COLORS.slate50, borderBottom: `1px solid ${COLORS.slate100}` }}>
                    {['Reference No', 'Service', 'Current Step', 'Status', 'Updated', ''].map(h => (
                      <th key={h} className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: COLORS.slate400 }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {appsLoading ? (
                    <><SkeletonRow /><SkeletonRow /><SkeletonRow /></>
                  ) : activeApps.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-10 h-10 rounded flex items-center justify-center"
                            style={{ background: COLORS.slate100 }}>
                            <FileText size={18} style={{ color: COLORS.slate300 }} />
                          </div>
                          <p className="text-[13px] font-medium" style={{ color: COLORS.slate500 }}>
                            No active applications
                          </p>
                          <Link to="/e-services" className="text-[12px] font-semibold hover:underline"
                            style={{ color: COLORS.gold }}>
                            Browse Services →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    activeApps.map(app => (
                      <tr key={app.id}
                        style={{ borderTop: `1px solid ${COLORS.slate50}` }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = COLORS.slate50}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                      >
                        <td className="px-4 py-3.5 font-mono text-[11px] font-semibold whitespace-nowrap"
                          style={{ color: COLORS.navy }}>
                          {app.reference_no}
                        </td>
                        <td className="px-4 py-3.5 text-[12px] max-w-[140px] truncate"
                          style={{ color: COLORS.slate700 }}>
                          {app.service.name}
                        </td>
                        <td className="px-4 py-3.5 text-[11.5px] max-w-[110px] truncate"
                          style={{ color: COLORS.slate500 }}>
                          {getCurrentStep(app)}
                        </td>
                        <td className="px-4 py-3.5">
                          <ApplicationStatusBadge status={app.status.value} label={app.status.label} />
                        </td>
                        <td className="px-4 py-3.5 text-[11px] whitespace-nowrap"
                          style={{ color: COLORS.slate400 }}>
                          {fmtDate(app.updated_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link to={`/dashboard/applications/${app.id}`}
                            className="inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline whitespace-nowrap"
                            style={{ color: COLORS.gold }}>
                            View <ArrowRight size={11} />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden">
              {appsLoading ? (
                [1, 2].map(i => (
                  <div key={i} className="p-4 space-y-2 animate-pulse"
                    style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
                    <div className="h-3.5 w-3/4 rounded" style={{ background: COLORS.slate100 }} />
                    <div className="h-3 w-1/2 rounded" style={{ background: COLORS.slate100 }} />
                  </div>
                ))
              ) : activeApps.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-[13px] mb-2" style={{ color: COLORS.slate400 }}>No active applications</p>
                  <Link to="/e-services" className="text-[12px] font-semibold" style={{ color: COLORS.gold }}>
                    Browse Services →
                  </Link>
                </div>
              ) : (
                activeApps.map(app => (
                  <div key={app.id} className="p-4"
                    style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
                    {/* Service + ref */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold truncate" style={{ color: COLORS.navy }}>
                          {app.service.name}
                        </p>
                        <p className="font-mono text-[10.5px] mt-0.5" style={{ color: COLORS.slate400 }}>
                          {app.reference_no}
                        </p>
                      </div>
                      <ApplicationStatusBadge status={app.status.value} label={app.status.label} />
                    </div>
                    {/* Step + action */}
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11.5px] truncate" style={{ color: COLORS.slate500 }}>
                        {getCurrentStep(app)}
                      </p>
                      <Link to={`/dashboard/applications/${app.id}`}
                        className="text-[11.5px] font-semibold flex items-center gap-1 shrink-0"
                        style={{ color: COLORS.gold }}>
                        View <ArrowRight size={11} />
                      </Link>
                    </div>
                    {/* Updated */}
                    <p className="text-[10.5px] mt-1.5" style={{ color: COLORS.slate400 }}>
                      Updated {fmtDate(app.updated_at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* ── Right column ── */}
        <div className="w-full lg:w-[260px] xl:w-[272px] shrink-0 space-y-4">

          {/* Recommended services */}
          <Card
            title="Recommended for You"
            action={
              <Link to="/e-services" className="text-[11px] font-semibold hover:underline"
                style={{ color: COLORS.gold }}>
                View All
              </Link>
            }
          >
            <div>
              {svcLoading ? (
                [1, 2, 3].map(i => (
                  <div key={i} className="px-4 sm:px-5 py-3.5 animate-pulse"
                    style={{ borderBottom: `1px solid ${COLORS.slate50}` }}>
                    <div className="h-3.5 w-3/4 rounded mb-1.5" style={{ background: COLORS.slate100 }} />
                    <div className="h-3 w-1/2 rounded" style={{ background: COLORS.slate100 }} />
                  </div>
                ))
              ) : (servicesData?.data ?? []).length === 0 ? (
                <p className="px-5 py-4 text-[12px]" style={{ color: COLORS.slate400 }}>
                  No services available.
                </p>
              ) : (
                (servicesData?.data ?? []).map(svc => (
                  <div key={svc.id}
                    className="flex items-center justify-between px-4 sm:px-5 py-3.5 transition-colors"
                    style={{ borderBottom: `1px solid ${COLORS.slate50}` }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = COLORS.slate50}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold truncate" style={{ color: COLORS.navy }}>
                        {svc.name}
                      </p>
                      {svc.category && (
                        <p className="text-[11px] mt-0.5 truncate" style={{ color: COLORS.slate400 }}>
                          {svc.category.name}
                        </p>
                      )}
                    </div>
                    <Link to={`/e-services/${svc.slug}`}
                      className="text-[11.5px] font-semibold whitespace-nowrap hover:underline shrink-0 ml-3 flex items-center gap-0.5"
                      style={{ color: COLORS.gold }}>
                      Apply <ArrowRight size={11} />
                    </Link>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Quick Access */}
          <Card title="Quick Access">
            <div>
              {CIVIC_RESOURCES.map(({ label, href, icon: Icon, desc }) => (
                <Link key={href} to={href}
                  className="flex items-center gap-3 px-4 sm:px-5 py-3.5 transition-colors"
                  style={{ borderBottom: `1px solid ${COLORS.slate50}` }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = COLORS.slate50}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                >
                  <div className="w-8 h-8 rounded flex items-center justify-center shrink-0"
                    style={{ background: `${COLORS.gold}18` }}>
                    <Icon size={14} style={{ color: COLORS.gold }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold truncate" style={{ color: COLORS.navy }}>
                      {label}
                    </p>
                    <p className="text-[11px] truncate" style={{ color: COLORS.slate400 }}>{desc}</p>
                  </div>
                  <ChevronRight size={13} style={{ color: COLORS.slate300, flexShrink: 0 }} />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

