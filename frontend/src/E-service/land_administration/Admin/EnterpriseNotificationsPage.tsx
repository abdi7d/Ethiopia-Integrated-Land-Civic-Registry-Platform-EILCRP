import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { enterpriseApi } from '../../../api/enterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader, EnterprisePagination } from './EnterpriseUi';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

export default function EnterpriseNotificationsPage() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const notifications = useQuery({
    queryKey: queryKeys.enterprises.notifications(page),
    queryFn: () => enterpriseApi.notifications(page),
  });
  const markReadMutation = useMutation({
    mutationFn: enterpriseApi.markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [...queryKeys.enterprises.all, 'notifications'] });
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Notification could not be marked as read.')),
  });

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Enterprise Notifications"
        description="Registration, document review, verification, status, and access updates for your assigned enterprises."
        stats={[
          { label: 'TOTAL NOTIFICATIONS', value: notifications.data?.meta.total ?? '—' },
          { label: 'UNREAD ON PAGE', value: notifications.data?.data.filter((item) => !item.read_at).length ?? '—' },
          { label: 'CURRENT PAGE', value: notifications.data ? `${notifications.data.meta.current_page} / ${notifications.data.meta.last_page}` : '—' },
        ]}
      />
      {notifications.isLoading ? <EnterpriseLoading label="Loading enterprise notifications..." /> : notifications.isError || !notifications.data ? <EnterpriseError onRetry={() => void notifications.refetch()} /> : notifications.data.data.length === 0 ? (
        <EnterpriseEmpty title="No enterprise notifications" description="Updates for your assigned enterprise records will appear here." />
      ) : (
        <section className="overflow-hidden border border-app-muted/30 bg-white">
          <div className="flex items-center justify-between border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] text-app-muted">
            <span>{notifications.data.meta.total.toLocaleString()} notifications</span>
            <span>{notifications.data.data.filter((item) => !item.read_at).length} unread on this page</span>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.data.data.map((item) => <article key={item.id} className={`flex flex-wrap items-start justify-between gap-3 px-4 py-4 ${item.read_at ? '' : 'bg-blue-50/40'}`}>
              <div className="flex min-w-0 items-start gap-3">
                <Bell size={16} className={`mt-0.5 shrink-0 ${item.read_at ? 'text-slate-400' : 'text-app-accent'}`} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-app-dark">{item.message}</p>
                  <p className="mt-1 text-[10px] text-app-muted">{item.enterprise_name ?? 'Enterprise'} | {item.enterprise_number ?? ''} | {item.event_type.replaceAll('_', ' ')}</p>
                  <time className="mt-1 block text-[10px] text-app-muted">{new Date(item.created_at).toLocaleString()}</time>
                  <Link to={`/la/dashboard/enterprises/registry/${item.enterprise_id}`} className="mt-2 inline-block text-[10px] font-bold text-app-accent">Open enterprise</Link>
                </div>
              </div>
              {!item.read_at && <button type="button" disabled={markReadMutation.isPending} onClick={() => markReadMutation.mutate(item.id)} className="inline-flex items-center gap-1 border border-app-muted/30 bg-white px-2.5 py-1.5 text-[10px] font-bold text-app-dark disabled:opacity-50"><Check size={12} /> Mark read</button>}
              {item.read_at && <span className="text-[9px] font-bold uppercase text-slate-400">Read</span>}
            </article>)}
          </div>
          <EnterprisePagination page={notifications.data.meta.current_page} lastPage={notifications.data.meta.last_page} onChange={setPage} />
        </section>
      )}
    </div>
  );
}
