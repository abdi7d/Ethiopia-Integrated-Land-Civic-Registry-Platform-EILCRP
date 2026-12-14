import { AlertCircle, Building2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Breadcrumb, { type BreadcrumbItem } from '../../../components/common/Breadcrumb';
import WorldMapBackgroundSVG from '../../../components/common/WorldMapBackgroundSVG';

const statusClasses: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending_verification: 'bg-amber-50 text-amber-800 border-amber-200',
  verified: 'bg-blue-50 text-blue-700 border-blue-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  suspended: 'bg-orange-50 text-orange-800 border-orange-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  archived: 'bg-slate-100 text-slate-500 border-slate-200',
};

export function EnterpriseStatusBadge({ status }: { status: string }) {
  const label = status.replaceAll('_', ' ');
  return (
    <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClasses[status] ?? statusClasses.draft}`}>
      {label}
    </span>
  );
}

export function EnterprisePageHeader({
  title,
  description,
  action,
  stats,
  breadcrumbs,
  onBack,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  stats: Array<{ label: string; value: ReactNode; valueClassName?: string }>;
  breadcrumbs?: BreadcrumbItem[];
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  const mapId = `enterprise-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-header`;

  return (
    <div className="w-full shadow-sm rounded-none">
      <Breadcrumb
        items={breadcrumbs ?? [
          { label: 'Enterprise Dashboard', onClick: () => navigate('/la/dashboard/enterprises') },
          { label: title, isLast: true },
        ]}
        onBack={onBack ?? (() => navigate('/la/dashboard/enterprises'))}
        canBack
      />
      <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
        <WorldMapBackgroundSVG maskId={`${mapId}-mask`} patternId={`${mapId}-dots`} />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 flex-1 min-w-0">
            <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
              <Building2 size={24} className="text-app-light" />
              <span>{title}</span>
            </h1>
            <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">{description}</p>
          </div>
          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </div>
      </div>
      <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
        {stats.map((stat, index) => (
          <div key={stat.label} className={`${index === 0 ? 'pr-5' : 'px-5'} py-2 shrink-0`}>
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{stat.label}</p>
            <p className={`text-[12px] font-black leading-tight ${stat.valueClassName ?? 'text-app-dark'}`}>{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EnterpriseLoading({ label = 'Loading enterprise data...' }: { label?: string }) {
  return <div role="status" className="border border-app-muted/20 bg-white px-4 py-12 text-center text-sm text-app-muted">{label}</div>;
}

export function EnterpriseError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div role="alert" className="border border-red-200 bg-red-50 px-4 py-8 text-center">
      <AlertCircle size={22} className="mx-auto mb-2 text-red-600" />
      <p className="text-sm font-semibold text-red-800">Could not load enterprise data.</p>
      {onRetry && <button type="button" onClick={onRetry} className="mt-3 border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-800">Retry</button>}
    </div>
  );
}

export function EnterpriseEmpty({ title = 'No enterprise records yet', description = 'Records will appear here after they are registered.' }: { title?: string; description?: string }) {
  return (
    <div className="border border-dashed border-app-muted/40 bg-white px-4 py-12 text-center">
      <Building2 size={26} className="mx-auto mb-2 text-app-muted/50" />
      <p className="text-sm font-bold text-app-dark">{title}</p>
      <p className="mt-1 text-xs text-app-muted">{description}</p>
    </div>
  );
}

export function EnterprisePagination({
  page,
  lastPage,
  onChange,
}: {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}) {
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-app-muted/20 px-4 py-3 text-xs text-app-muted">
      <span>Page {page} of {lastPage}</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="border border-app-muted/30 px-3 py-1.5 disabled:opacity-40">Previous</button>
        <button type="button" disabled={page >= lastPage} onClick={() => onChange(page + 1)} className="border border-app-muted/30 px-3 py-1.5 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}
