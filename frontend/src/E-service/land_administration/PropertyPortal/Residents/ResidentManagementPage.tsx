/**
 * ResidentManagementPage (Members Management) — Sprint 6.8
 *
 * Full management view for portal members — two tabs:
 *   - Active Members (live from property_memberships)
 *   - All Requests (submission tracking with status)
 *
 * Works for all 9 categories via context labels.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Plus, Eye, Loader2, Search,
  Users, Clock, CheckCircle2, XCircle, RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiPortal from '../../../../api-portal';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';

// ─── Tabs ──────────────────────────────────────────────────────────────────────
type Tab = 'members' | 'requests';

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }: { status: string }) => {
  const cls =
    status === 'active'    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
    status === 'approved'  ? 'bg-blue-50 text-blue-700 border-blue-200' :
    status === 'submitted' ? 'bg-amber-50 text-amber-700 border-amber-200' :
    status === 'rejected'  ? 'bg-red-50 text-red-700 border-red-200' :
                             'bg-slate-50 text-slate-500 border-slate-200';
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${cls}`}>
      {status}
    </span>
  );
};

// ─── Empty table state ────────────────────────────────────────────────────────
const EmptyRow = ({ cols, msg }: { cols: number; msg: string }) => (
  <tr>
    <td colSpan={cols} className="px-4 py-12 text-center text-slate-400 text-[12px] italic">{msg}</td>
  </tr>
);

export default function ResidentManagementPage() {
  const navigate    = useNavigate();
  const store       = usePortalAuthStore();
  const propertyId  = store.propertyId;
  const labels      = store.labels;
  const categoryName= store.category_name ?? 'Property';
  const membersLabel= labels?.members_label ?? 'Members';
  const addLabel    = labels?.add_member_label ?? 'Register Member';

  const [tab, setTab]           = useState<Tab>('members');
  const [search, setSearch]     = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleting, setDeleting] = useState<number | null>(null);

  // Active members from property_memberships
  const { data: dashData, isLoading: membersLoading, refetch: refetchMembers } = useQuery({
    queryKey: ['portal-members', propertyId],
    queryFn: async () => {
      const { data } = await apiPortal.get(`/property-portal/me`);
      return data.data ?? data;
    },
    enabled: !!propertyId,
    staleTime: 30_000,
  });

  // All requests for this property
  const { data: requestsData, isLoading: requestsLoading, refetch: refetchRequests } = useQuery({
    queryKey: ['portal-requests', propertyId, statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const { data } = await apiPortal.get(`/property-portal/properties/${propertyId}/requests${params}`);
      return data.data ?? data;
    },
    enabled: !!propertyId && tab === 'requests',
    staleTime: 30_000,
  });

  const activeMembers = (dashData?.active_members ?? []) as any[];
  const allRequests   = (requestsData?.requests   ?? []) as any[];

  // Filter members by search + type
  const filteredMembers = activeMembers.filter(m => {
    const matchSearch = !search || (m.name ?? '').toLowerCase().includes(search.toLowerCase());
    const matchType   = typeFilter === 'all' || m.membership_type === typeFilter;
    return matchSearch && matchType;
  });

  const memberTypes = [...new Set(activeMembers.map(m => m.membership_type))].filter(Boolean);

  const handleCancelRequest = async (requestId: number) => {
    if (!window.confirm('Cancel this registration request?')) return;
    setDeleting(requestId);
    try {
      await apiPortal.delete(`/property-portal/properties/${propertyId}/residents/${requestId}`);
      toast.success('Request cancelled');
      refetchRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to cancel');
    } finally {
      setDeleting(null);
    }
  };

  if (!propertyId) {
    navigate('/la/property-login');
    return null;
  }

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-5">

        {/* Header — inside layout, just the page title + action */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-black text-[#0d2137]">Manage {membersLabel}</h1>
            <p className="text-slate-400 text-[12px] mt-0.5">{categoryName} · {membersLabel} management and request tracking</p>
          </div>
          <button
            onClick={() => navigate('/la/property-portal/members/add')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0d2137] text-white rounded-xl text-[12px] font-bold hover:bg-slate-800 transition-colors"
          >
            <Plus size={15} /> {addLabel}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-xl border border-slate-200 p-1 w-fit shadow-sm">
          {([
            { key: 'members',  label: `Active ${membersLabel}`, icon: Users,  count: activeMembers.length },
            { key: 'requests', label: 'All Requests',          icon: Clock,  count: allRequests.length },
          ] as const).map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[12px] font-bold transition-all ${
                tab === key
                  ? 'bg-[#0d2137] text-white shadow-sm'
                  : 'text-slate-500 hover:text-[#0d2137] hover:bg-slate-50'
              }`}
            >
              <Icon size={14} /> {label}
              {count > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                  tab === key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Tab: Active Members ─────────────────────────────────────────── */}
        {tab === 'members' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Filters */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
              <div className="relative flex-1 max-w-xs">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={`Search ${membersLabel.toLowerCase()}...`}
                  className="w-full pl-8 pr-3 py-2 text-[12px] border border-slate-200 rounded-lg outline-none focus:border-[#1a56db]"
                />
              </div>
              {memberTypes.length > 1 && (
                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value)}
                  className="text-[12px] border border-slate-200 rounded-lg px-3 py-2 outline-none bg-white"
                >
                  <option value="all">All Types</option>
                  {memberTypes.map(t => (
                    <option key={t} value={t}>{(t as string).replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</option>
                  ))}
                </select>
              )}
              <button onClick={() => refetchMembers()} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600">
                <RefreshCw size={14} />
              </button>
            </div>

            {membersLoading ? (
              <div className="py-16 text-center"><Loader2 size={22} className="animate-spin text-[#0d2137] mx-auto" /></div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Name', 'Role / Type', 'Digital ID', 'Status', 'Since', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredMembers.length === 0 ? (
                    <EmptyRow cols={6} msg={search ? `No ${membersLabel.toLowerCase()} matching "${search}"` : `No active ${membersLabel.toLowerCase()} registered yet.`} />
                  ) : filteredMembers.map((m: any) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#0d2137]">{m.name ?? '—'}</td>
                      <td className="px-5 py-4">
                        <span className="text-[11px] font-bold capitalize bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          {m.membership_type?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px]">
                        {m.digital_id
                          ? <span className="text-emerald-700 font-bold">{m.digital_id}</span>
                          : <span className="text-amber-500 text-[10px] font-bold uppercase">Not Issued Yet</span>}
                      </td>
                      <td className="px-5 py-4">
                        {m.digital_id
                          ? <StatusBadge status={m.digital_id_status ?? 'active'} />
                          : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase bg-amber-50 text-amber-700 border-amber-200">Awaiting Admin</span>
                        }</td>
                      <td className="px-5 py-4 text-slate-400 text-[12px]">{m.started_at ?? '—'}</td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => navigate(`/la/property-portal/members/${m.id}`)}
                          className="flex items-center gap-1 text-[11px] font-bold text-[#1a56db] hover:underline"
                        >
                          <Eye size={13} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
              <p className="text-[11px] text-slate-400">
                {filteredMembers.length} of {activeMembers.length} active {membersLabel.toLowerCase()}
              </p>
              <button
                onClick={() => navigate('/la/property-portal/members/add')}
                className="flex items-center gap-1.5 text-[11px] font-bold text-[#1a56db] hover:underline"
              >
                <Plus size={11} /> {addLabel}
              </button>
            </div>
          </div>
        )}

        {/* ── Tab: All Requests ───────────────────────────────────────────── */}
        {tab === 'requests' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Filters */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="text-[12px] border border-slate-200 rounded-lg px-3 py-2 outline-none bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted (Pending)</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
              <button onClick={() => refetchRequests()} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600">
                <RefreshCw size={14} />
              </button>
            </div>

            {requestsLoading ? (
              <div className="py-16 text-center"><Loader2 size={22} className="animate-spin text-[#0d2137] mx-auto" /></div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Applicant', 'Requested Role', 'Submitted', 'Reviewed', 'Status', 'Notes', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {allRequests.length === 0 ? (
                    <EmptyRow cols={7} msg="No requests found for the selected filter." />
                  ) : allRequests.map((r: any) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#0d2137]">{r.name || '—'}</td>
                      <td className="px-5 py-4">
                        <span className="text-[11px] capitalize bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          {r.membership_type?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-400 text-[12px]">{r.submitted_at ?? '—'}</td>
                      <td className="px-5 py-4 text-slate-400 text-[12px]">{r.reviewed_at ?? '—'}</td>
                      <td className="px-5 py-4"><StatusBadge status={r.status} /></td>
                      <td className="px-5 py-4 text-slate-400 text-[11px] italic max-w-[180px] truncate">
                        {r.review_notes ?? '—'}
                      </td>
                      <td className="px-5 py-4">
                        {r.status === 'submitted' && (
                          <button
                            onClick={() => handleCancelRequest(r.id)}
                            disabled={deleting === r.id}
                            className="flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline disabled:opacity-50"
                          >
                            {deleting === r.id ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                            Cancel
                          </button>
                        )}
                        {r.status === 'approved' && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                            <CheckCircle2 size={12} /> Approved
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {allRequests.length > 0 && (
              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/30">
                <p className="text-[11px] text-slate-400">
                  {allRequests.filter((r: any) => r.status === 'submitted').length} pending ·{' '}
                  {allRequests.filter((r: any) => r.status === 'approved').length} approved ·{' '}
                  {allRequests.filter((r: any) => r.status === 'rejected').length} rejected
                </p>
              </div>
            )}
          </div>
        )}

      </div>
    
  );
}
