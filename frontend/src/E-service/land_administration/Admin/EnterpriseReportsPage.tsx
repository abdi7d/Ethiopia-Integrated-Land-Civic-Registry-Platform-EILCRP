import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import type { EnterpriseFilters, EnterpriseStatus } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader, EnterprisePagination, EnterpriseStatusBadge } from './EnterpriseUi';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const statuses: EnterpriseStatus[] = ['draft', 'pending_verification', 'verified', 'active', 'suspended', 'rejected', 'archived'];

export default function EnterpriseReportsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<EnterpriseStatus | ''>('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search.trim());
  const filters: EnterpriseFilters = {
    search: deferredSearch || undefined,
    status: status || undefined,
    business_category: category.trim() || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    page,
    per_page: 25,
  };
  const reports = useQuery({
    queryKey: queryKeys.enterprises.reports(filters),
    queryFn: () => enterpriseApi.reports(filters),
  });

  const exportCsv = async () => {
    try {
      const blob = await enterpriseApi.exportReports({ ...filters, page: undefined, per_page: undefined });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'enterprise-report.csv';
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Enterprise report downloaded.');
    } catch (error) {
      toast.error(getEnterpriseErrorMessage(error, 'Enterprise report could not be exported.'));
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setCategory('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Enterprise Reports"
        description="Filter registration, status, classification, and jurisdiction data. Export applies the same filters."
        action={<button type="button" onClick={() => void exportCsv()} className="inline-flex items-center gap-2 bg-app-accent px-3 py-2 text-xs font-bold text-white"><Download size={14} /> Export CSV</button>}
        stats={[
          { label: 'MATCHING RECORDS', value: reports.data?.meta.total ?? '—' },
          { label: 'CURRENT PAGE', value: reports.data ? `${reports.data.meta.current_page} / ${reports.data.meta.last_page}` : '—' },
          { label: 'STATUS FILTER', value: status ? status.replaceAll('_', ' ') : 'All statuses', valueClassName: 'text-app-accent' },
        ]}
      />

      <section className="grid grid-cols-1 gap-3 border border-app-muted/30 bg-white p-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-[9px] font-bold uppercase text-app-muted sm:col-span-2">Search
          <div className="relative mt-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name, enterprise number, TIN..." className="w-full border border-app-muted/30 py-2 pl-9 pr-3 text-xs font-normal normal-case text-app-dark" /></div>
        </label>
        <label className="text-[9px] font-bold uppercase text-app-muted">Status
          <select value={status} onChange={(event) => { setStatus(event.target.value as EnterpriseStatus | ''); setPage(1); }} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs font-normal normal-case text-app-dark">
            <option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <label className="text-[9px] font-bold uppercase text-app-muted">Category
          <input value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="mt-1 w-full border border-app-muted/30 px-2 py-2 text-xs font-normal normal-case text-app-dark" />
        </label>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 xl:col-span-1">
          <label className="text-[9px] font-bold uppercase text-app-muted">From<input type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className="mt-1 block w-full border border-app-muted/30 px-2 py-2 text-xs font-normal normal-case text-app-dark" /></label>
          <label className="text-[9px] font-bold uppercase text-app-muted">To<input type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className="mt-1 block w-full border border-app-muted/30 px-2 py-2 text-xs font-normal normal-case text-app-dark" /></label>
        </div>
        <button type="button" onClick={resetFilters} className="self-end justify-self-start px-2 py-2 text-[10px] font-bold text-app-accent">Clear filters</button>
      </section>

      {reports.isLoading ? <EnterpriseLoading label="Generating enterprise report..." /> : reports.isError || !reports.data ? <EnterpriseError onRetry={() => void reports.refetch()} /> : reports.data.data.length === 0 ? <EnterpriseEmpty title="No report results" description="Adjust the filters or date range and try again." /> : (
        <section className="overflow-hidden border border-app-muted/30 bg-white">
          <div className="flex items-center justify-between border-b border-app-muted/20 px-4 py-3 text-[10px] text-app-muted"><span>{reports.data.meta.total.toLocaleString()} matching records</span><span>Page {reports.data.meta.current_page} of {reports.data.meta.last_page}</span></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="bg-slate-50 text-[9px] font-black uppercase tracking-wide text-app-muted"><tr><th className="px-4 py-3">Enterprise</th><th className="px-4 py-3">System ID</th><th className="px-4 py-3">Classification</th><th className="px-4 py-3">Jurisdiction</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Registered</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{reports.data.data.map((enterprise) => <tr key={enterprise.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><Link to={`/la/dashboard/enterprises/registry/${enterprise.id}`} className="font-bold text-app-dark hover:text-app-accent">{enterprise.name}</Link></td>
                <td className="px-4 py-3 font-mono text-[10px] text-slate-600">{enterprise.enterprise_number}</td>
                <td className="px-4 py-3 text-slate-600">{[enterprise.business_category, enterprise.industry].filter(Boolean).join(' / ') || 'Unspecified'}</td>
                <td className="px-4 py-3 text-slate-600">{enterprise.jurisdiction?.name ?? 'Not available'}</td>
                <td className="px-4 py-3"><EnterpriseStatusBadge status={enterprise.status} /></td>
                <td className="px-4 py-3 text-slate-600">{new Date(enterprise.created_at).toLocaleDateString()}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <EnterprisePagination page={reports.data.meta.current_page} lastPage={reports.data.meta.last_page} onChange={setPage} />
        </section>
      )}
    </div>
  );
}
