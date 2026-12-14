import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useEnterprise, useEnterprisePermissions, useEnterprises } from '../../../hooks/useEnterprises';
import { enterpriseApi } from '../../../api/enterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader, EnterprisePagination } from './EnterpriseUi';

export default function EnterpriseActivityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const permissions = useEnterprisePermissions();
  const canListEnterprises = Boolean(permissions.data?.view_records);
  const enterprises = useEnterprises(
    { page: 1, per_page: 100, sort: 'name', direction: 'asc' },
    canListEnterprises
  );
  const assignedUnits = useQuery({
    queryKey: queryKeys.enterprises.assignedUnits(),
    queryFn: enterpriseApi.assignedUnits,
    enabled: Boolean(permissions.data?.view_units),
  });
  const enterpriseOptions = useMemo(() => {
    const options = new Map<number, {
      id: number;
      name: string;
      enterprise_number: string;
      hasEnterpriseAccess: boolean;
      unitActivityAccess: boolean;
    }>();
    for (const enterprise of enterprises.data?.data ?? []) {
      options.set(enterprise.id, {
        id: enterprise.id,
        name: enterprise.name,
        enterprise_number: enterprise.enterprise_number,
        hasEnterpriseAccess: true,
        unitActivityAccess: false,
      });
    }
    for (const unit of assignedUnits.data ?? []) {
      const current = options.get(unit.enterprise_id);
      options.set(unit.enterprise_id, {
        id: unit.enterprise_id,
        name: current?.name ?? unit.enterprise_name ?? `Enterprise ${unit.enterprise_id}`,
        enterprise_number: current?.enterprise_number ?? unit.enterprise_number ?? '',
        hasEnterpriseAccess: current?.hasEnterpriseAccess ?? false,
        unitActivityAccess: Boolean(current?.unitActivityAccess || unit.permissions.view_activity),
      });
    }
    return [...options.values()];
  }, [assignedUnits.data, enterprises.data?.data]);
  const requestedEnterpriseId = Number(searchParams.get('enterprise'));
  const selectedEnterprise = enterpriseOptions.find((item) => item.id === requestedEnterpriseId) ?? enterpriseOptions[0];
  const enterpriseId = selectedEnterprise?.id ?? null;
  const enterpriseDetail = useEnterprise(enterpriseId ?? undefined, Boolean(selectedEnterprise?.hasEnterpriseAccess));
  const canViewActivity = Boolean(
    enterpriseDetail.data?.permissions?.view_activity || selectedEnterprise?.unitActivityAccess
  );

  const activityQuery = useQuery({
    queryKey: queryKeys.enterprises.activity(enterpriseId ?? 0, page),
    queryFn: () => enterpriseApi.activity(enterpriseId!, page),
    enabled: Boolean(enterpriseId && canViewActivity),
  });

  if (permissions.isLoading || (canListEnterprises && enterprises.isLoading) || assignedUnits.isLoading) return <EnterpriseLoading />;
  if (permissions.isError || (canListEnterprises && enterprises.isError) || assignedUnits.isError) return <EnterpriseError onRetry={() => {
    void permissions.refetch();
    void enterprises.refetch();
    void assignedUnits.refetch();
  }} />;
  if (!enterpriseOptions.length) return <EnterpriseEmpty title="No enterprise scope available" description="Activity is available to users with an authorized Enterprise or unit assignment." />;
  if (selectedEnterprise?.hasEnterpriseAccess && enterpriseDetail.isLoading) return <EnterpriseLoading />;
  if (selectedEnterprise?.hasEnterpriseAccess && enterpriseDetail.isError) return <EnterpriseError onRetry={() => void enterpriseDetail.refetch()} />;
  if (!canViewActivity) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">You do not have activity access for this enterprise.</div>;
  const selected = selectedEnterprise!;

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Enterprise Activity"
        description="Review the audit history of enterprise records and administrative actions."
        stats={[
          { label: 'AUDIT ENTRIES', value: activityQuery.data?.meta.total ?? '—' },
          { label: 'CURRENT PAGE', value: activityQuery.data ? `${activityQuery.data.meta.current_page} / ${activityQuery.data.meta.last_page}` : '—' },
          { label: 'SELECTED ENTERPRISE', value: selectedEnterprise?.enterprise_number ?? '—' },
        ]}
      />
      <label className="flex flex-wrap items-center gap-2 border border-app-muted/30 bg-white p-3 text-[10px] font-bold uppercase text-app-muted">
        Enterprise
        <select value={selected.id} onChange={(event) => {
          const nextId = Number(event.target.value);
          setPage(1);
          setSearchParams({ enterprise: String(nextId) });
        }} className="min-w-[220px] border border-app-muted/30 bg-white px-3 py-2 text-xs font-normal normal-case text-app-dark">
          {enterpriseOptions.map((enterprise) => <option key={enterprise.id} value={enterprise.id}>{enterprise.name} ({enterprise.enterprise_number})</option>)}
        </select>
        {selected.hasEnterpriseAccess && <Link to={`/la/dashboard/enterprises/registry/${selected.id}`} className="ml-auto text-[10px] font-bold normal-case text-app-accent">Open enterprise profile</Link>}
      </label>

      {activityQuery.isLoading ? <EnterpriseLoading label="Loading audit history..." /> : activityQuery.isError || !activityQuery.data ? <EnterpriseError onRetry={() => void activityQuery.refetch()} /> : activityQuery.data.data.length === 0 ? <EnterpriseEmpty title="No activity recorded" description="This enterprise does not have any audit entries yet." /> : (
        <section className="overflow-hidden border border-app-muted/30 bg-white">
          <div className="divide-y divide-slate-100">
            {activityQuery.data.data.map((activity) => <article key={activity.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
              <div>
                <h2 className="text-xs font-bold capitalize text-app-dark">{activity.action.replaceAll('.', ' ')}</h2>
                <p className="mt-1 text-[10px] text-app-muted">Responsible user: {activity.user?.name ?? activity.actor ?? 'System'} | Audit entry #{activity.id}</p>
                {(activity.old_values || activity.new_values) && <details className="mt-2 text-[10px] text-slate-600">
                  <summary className="cursor-pointer font-semibold">View recorded changes</summary>
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    {activity.old_values && <pre className="overflow-auto bg-slate-50 p-2">Before: {JSON.stringify(activity.old_values, null, 2)}</pre>}
                    {activity.new_values && <pre className="overflow-auto bg-slate-50 p-2">After: {JSON.stringify(activity.new_values, null, 2)}</pre>}
                  </div>
                </details>}
              </div>
              <time className="shrink-0 text-[10px] text-app-muted">{new Date(activity.created_at).toLocaleString()}</time>
            </article>)}
          </div>
          <EnterprisePagination page={activityQuery.data.meta.current_page} lastPage={activityQuery.data.meta.last_page} onChange={setPage} />
        </section>
      )}
    </div>
  );
}
