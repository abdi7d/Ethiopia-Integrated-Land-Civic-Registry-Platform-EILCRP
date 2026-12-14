import { Link } from 'react-router-dom';
import { BarChart3, Building2, CheckCircle2, Clock3, MapPin, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import Breadcrumb from '../../../components/common/Breadcrumb';
import WorldMapBackgroundSVG from '../../../components/common/WorldMapBackgroundSVG';
import { useEnterpriseDashboard } from '../../../hooks/useEnterprises';
import { EnterpriseError, EnterpriseLoading, EnterpriseStatusBadge } from './EnterpriseUi';

const cards = [
  { key: 'registered', label: 'Registered enterprises', icon: Building2, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { key: 'active', label: 'Active enterprises', icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { key: 'pending', label: 'Pending verification', icon: Clock3, color: 'text-amber-800 bg-amber-50 border-amber-200' },
  { key: 'verified', label: 'Verified', icon: ShieldAlert, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { key: 'suspended', label: 'Suspended', icon: RefreshCw, color: 'text-orange-800 bg-orange-50 border-orange-200' },
  { key: 'rejected', label: 'Rejected', icon: XCircle, color: 'text-red-700 bg-red-50 border-red-200' },
  { key: 'organizational_units', label: 'Organizational units', icon: Building2, color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
  { key: 'assets', label: 'Equipment assets', icon: MapPin, color: 'text-violet-700 bg-violet-50 border-violet-200' },
] as const;

function TrendBars({ title, data }: { title: string; data: Array<{ month: string; total: number }> }) {
  const max = Math.max(...data.map((item) => item.total), 1);
  return (
    <section className="border border-app-muted/30 bg-white p-4">
      <h2 className="mb-4 text-[11px] font-black uppercase tracking-wider text-app-dark">{title}</h2>
      {data.length === 0 || data.every((item) => item.total === 0) ? (
        <p className="py-5 text-center text-xs text-app-muted">No activity in this period.</p>
      ) : (
        <div className="space-y-2">
          {data.map((item) => (
            <div key={item.month} className="grid grid-cols-[52px_1fr_30px] items-center gap-2 text-[10px]">
              <span className="text-app-muted">{item.month.slice(2)}</span>
              <div className="h-2 bg-slate-100">
                <div className="h-full bg-app-accent" style={{ width: `${Math.max((item.total / max) * 100, item.total ? 4 : 0)}%` }} />
              </div>
              <span className="text-right font-bold text-app-dark">{item.total}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function EnterpriseDashboardPage() {
  const { data, isLoading, isError, refetch } = useEnterpriseDashboard();

  return (
    <div className="w-full max-w-full pb-8">
      <Breadcrumb
        items={[{ label: 'Enterprise Dashboard', code: 'ENT', isLast: true }]}
        canBack={false}
        actionButton={
          <Link
            to="/la/dashboard/enterprises/registry"
            className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none"
          >
            Open Registry
          </Link>
        }
      />

      <div className="w-full shadow-sm rounded-none">
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="enterprise-dashboard-map-mask" patternId="enterprise-dashboard-hex-dots" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <Building2 size={24} className="text-app-light" />
                <span>Enterprise Dashboard</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Live registration and verification overview for enterprises in your authorized jurisdiction.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {(data?.totals.registered ?? '—')} Registered Enterprises
              </span>
            </div>
          </div>
        </div>

        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL ENTERPRISES</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{data?.totals.registered ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">ACTIVE</p>
            <p className="text-[12px] font-black leading-tight text-app-success">{data?.totals.active ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">PENDING VERIFICATION</p>
            <p className="text-[12px] font-black leading-tight text-amber-700">{data?.totals.pending ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">ORGANIZATIONAL UNITS</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{data?.totals.organizational_units ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">EQUIPMENT ASSETS</p>
            <p className="text-[12px] font-black leading-tight text-app-accent">{data?.totals.assets ?? '—'}</p>
          </div>
        </div>
      </div>

      <div className="pt-3">
      {isLoading ? <EnterpriseLoading /> : isError || !data ? <EnterpriseError onRetry={() => void refetch()} /> : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(({ key, label, icon: Icon, color }) => (
              <div key={key} className="flex items-center gap-3 border border-app-muted/30 bg-white p-4 shadow-xs">
                <div className={`flex h-10 w-10 items-center justify-center border ${color}`}><Icon size={18} /></div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-wider text-app-muted">{label}</p>
                  <p className="mt-1 text-2xl font-black leading-none text-app-dark">{data.totals[key].toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <TrendBars title="Registrations - last 6 months" data={data.registration_trend} />
            <TrendBars title="Verification decisions - last 6 months" data={data.verification_trend} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="border border-app-muted/30 bg-white p-4">
              <h2 className="mb-3 text-[11px] font-black uppercase tracking-wider text-app-dark">Enterprises by category</h2>
              {data.by_category.length === 0 ? <p className="py-6 text-center text-xs text-app-muted">No category data available.</p> : (
                <div className="space-y-2">
                  {data.by_category.map((row) => (
                    <div key={row.label} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs">
                      <span className="text-slate-600">{row.label}</span><strong className="text-app-dark">{row.total}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="border border-app-muted/30 bg-white p-4">
              <h2 className="mb-3 text-[11px] font-black uppercase tracking-wider text-app-dark">Enterprises by jurisdiction</h2>
              {data.by_jurisdiction.length === 0 ? <p className="py-6 text-center text-xs text-app-muted">No jurisdiction data available.</p> : (
                <div className="space-y-2">
                  {data.by_jurisdiction.map((row) => (
                    <div key={row.label} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs">
                      <span className="text-slate-600">{row.label}</span><strong className="text-app-dark">{row.total}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="border border-app-muted/30 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[11px] font-black uppercase tracking-wider text-app-dark">Recently registered</h2>
                <Link to="/la/dashboard/enterprises/registry" className="text-[10px] font-bold text-app-accent">View all</Link>
              </div>
              {data.recent_enterprises.length === 0 ? <p className="py-6 text-center text-xs text-app-muted">No enterprise records yet.</p> : (
                <div className="divide-y divide-slate-100">
                  {data.recent_enterprises.map((enterprise) => (
                    <Link key={enterprise.id} to={`/la/dashboard/enterprises/registry/${enterprise.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-app-dark">{enterprise.name}</p>
                        <p className="mt-1 text-[10px] text-app-muted">{enterprise.enterprise_number} | {enterprise.jurisdiction?.name ?? 'Jurisdiction unavailable'}</p>
                      </div>
                      <EnterpriseStatusBadge status={enterprise.status} />
                    </Link>
                  ))}
                </div>
              )}
            </section>
            <section className="border border-app-muted/30 bg-white p-4">
              <h2 className="mb-3 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-app-dark"><BarChart3 size={14} /> Recent activity</h2>
              {data.recent_activity.length === 0 ? <p className="py-6 text-center text-xs text-app-muted">No enterprise activity recorded yet.</p> : (
                <div className="divide-y divide-slate-100">
                  {data.recent_activity.map((activity) => (
                    <div key={activity.id} className="flex items-start justify-between gap-3 py-2.5 text-[11px]">
                      <div><p className="font-semibold text-app-dark">{activity.action.replaceAll('.', ' ')}</p><p className="mt-1 text-app-muted">{activity.actor}</p></div>
                      <time className="shrink-0 text-app-muted">{new Date(activity.created_at).toLocaleDateString()}</time>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
      </div>
    </div>
  );
}
