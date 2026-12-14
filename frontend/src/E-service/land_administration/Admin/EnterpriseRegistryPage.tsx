import { useDeferredValue, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, Pencil, Plus, Search } from 'lucide-react';
import type { Enterprise, EnterpriseStatus } from '../../../api/enterprises';
import Breadcrumb from '../../../components/common/Breadcrumb';
import { DataTable, type ColumnDef } from '../../../components/common/DataTable';
import WorldMapBackgroundSVG from '../../../components/common/WorldMapBackgroundSVG';
import { useEnterprisePermissions, useEnterprises } from '../../../hooks/useEnterprises';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePagination, EnterpriseStatusBadge } from './EnterpriseUi';

const statuses: EnterpriseStatus[] = ['draft', 'pending_verification', 'verified', 'active', 'suspended', 'rejected', 'archived'];

export default function EnterpriseRegistryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<EnterpriseStatus | ''>('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'name' | 'enterprise_number' | 'status' | 'created_at'>('created_at');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const deferredSearch = useDeferredValue(search.trim());
  const { data: permissions } = useEnterprisePermissions();
  const { data, isLoading, isError, refetch } = useEnterprises({
    search: deferredSearch || undefined,
    status: status || undefined,
    page,
    per_page: 15,
    sort,
    direction,
  });

  const changeSort = (field: typeof sort) => {
    if (sort === field) setDirection((current) => current === 'asc' ? 'desc' : 'asc');
    else {
      setSort(field);
      setDirection('asc');
    }
    setPage(1);
  };

  const tableColumns: ColumnDef<Enterprise>[] = [
    {
      id: 'name',
      header: 'Enterprise',
      sortable: true,
      cell: (enterprise) => (
        <div>
          <Link to={`/la/dashboard/enterprises/registry/${enterprise.id}`} className="font-bold text-app-dark hover:text-app-accent">
            {enterprise.name}
          </Link>
          {enterprise.trade_name && <p className="mt-1 text-[10px] text-app-muted">{enterprise.trade_name}</p>}
        </div>
      ),
    },
    {
      id: 'enterprise_number',
      header: 'System ID',
      sortable: true,
      className: 'font-mono text-[10px] text-slate-600',
      cell: (enterprise) => enterprise.enterprise_number,
    },
    {
      id: 'business_category',
      header: 'Category',
      className: 'text-slate-600',
      cell: (enterprise) => enterprise.business_category || 'Not specified',
    },
    {
      id: 'jurisdiction',
      header: 'Jurisdiction',
      className: 'text-slate-600',
      cell: (enterprise) => enterprise.jurisdiction?.name || 'Not available',
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      cell: (enterprise) => <EnterpriseStatusBadge status={enterprise.status} />,
    },
    {
      id: 'created_at',
      header: 'Registered',
      sortable: true,
      className: 'text-slate-600',
      cell: (enterprise) => new Date(enterprise.created_at).toLocaleDateString(),
    },
    {
      id: 'actions',
      header: 'Actions',
      className: 'whitespace-nowrap',
      cell: (enterprise) => (
        <div className="flex items-center gap-1">
          <Link
            to={`/la/dashboard/enterprises/registry/${enterprise.id}`}
            onClick={(event) => event.stopPropagation()}
            aria-label={`View ${enterprise.name}`}
            title="View enterprise"
            className="inline-flex items-center gap-1 border border-app-muted/30 bg-white px-2 py-1 text-[10px] font-bold text-app-dark hover:border-app-accent hover:text-app-accent"
          >
            <Eye size={12} />
            View
          </Link>
          {permissions?.edit && (
            <Link
              to={`/la/dashboard/enterprises/registry/${enterprise.id}/edit`}
              onClick={(event) => event.stopPropagation()}
              aria-label={`Edit ${enterprise.name}`}
              title="Edit enterprise"
              className="inline-flex items-center gap-1 border border-app-muted/30 bg-white px-2 py-1 text-[10px] font-bold text-app-dark hover:border-app-accent hover:text-app-accent"
            >
              <Pencil size={12} />
              Edit
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="w-full max-w-full space-y-0 pb-8">
      <Breadcrumb
        items={[
          { label: 'Enterprise Dashboard', onClick: () => navigate('/la/dashboard/enterprises') },
          { label: 'Enterprise Registry', isLast: true },
        ]}
        onBack={() => navigate('/la/dashboard/enterprises')}
        canBack
        actionButton={permissions?.register ? (
          <Link to="/la/dashboard/enterprises/new" className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none">
            <Plus size={12} /> Register enterprise
          </Link>
        ) : undefined}
      />

      <div className="w-full shadow-sm rounded-none">
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="enterprise-registry-map-mask" patternId="enterprise-registry-hex-dots" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <Building2 size={24} className="text-app-light" />
                <span>Enterprise Registry</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Search and manage enterprise records within your authorized jurisdiction.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {(data?.meta.total ?? '—')} Enterprise Records
              </span>
            </div>
          </div>
        </div>

        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL ENTERPRISES</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{data?.meta.total ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">CURRENT PAGE</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{data ? `${data.meta.current_page} / ${data.meta.last_page}` : '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">STATUS FILTER</p>
            <p className="text-[12px] font-black leading-tight text-app-accent">{status ? status.replaceAll('_', ' ') : 'All statuses'}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-3">
      <div className="flex flex-col gap-3 border border-app-muted/30 bg-white p-3 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search enterprise name, number, TIN or license..."
            aria-label="Search enterprises"
            className="w-full border border-app-muted/30 py-2 pl-9 pr-3 text-xs outline-none focus:border-app-accent"
          />
        </label>
        <label className="flex items-center gap-2 text-[10px] font-bold uppercase text-app-muted">
          Status
          <select value={status} onChange={(event) => { setStatus(event.target.value as EnterpriseStatus | ''); setPage(1); }} className="border border-app-muted/30 bg-white px-2 py-2 text-xs font-normal normal-case text-app-dark">
            <option value="">All statuses</option>
            {statuses.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
      </div>

      {isLoading ? <EnterpriseLoading /> : isError || !data ? <EnterpriseError onRetry={() => void refetch()} /> : data.data.length === 0 ? (
        <EnterpriseEmpty title={deferredSearch || status ? 'No matching enterprises' : undefined} description={deferredSearch || status ? 'Change or clear your filters and try again.' : undefined} />
      ) : (
        <DataTable<Enterprise>
          data={data.data}
          columns={tableColumns}
          getRowId={(enterprise) => enterprise.id}
          showCheckbox={false}
          showRowNumber
          page={data.meta.current_page}
          perPage={data.meta.per_page}
          onSortChange={(columnId) => {
            if (columnId === 'name' || columnId === 'enterprise_number' || columnId === 'status' || columnId === 'created_at') {
              changeSort(columnId);
            }
          }}
          onRowClick={(enterprise) => navigate(`/la/dashboard/enterprises/registry/${enterprise.id}`)}
          pagination={
            <EnterprisePagination
              page={data.meta.current_page}
              lastPage={data.meta.last_page}
              onChange={setPage}
            />
          }
        />
      )}
      </div>
    </div>
  );
}
