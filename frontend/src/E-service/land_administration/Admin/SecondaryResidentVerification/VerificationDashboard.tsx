/**
 * VerificationDashboard — Secondary/Non-primary member verification queue.
 * Shows all categories: residential, educational, commercial, government, healthcare, etc.
 * Table-driven, no hardcoded "Secondary Resident" labels.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye, Loader2, AlertCircle, Search, CheckCircle,
  Home, GraduationCap, Briefcase, ShieldCheck, Activity,
  Leaf, Zap, Building2, RefreshCw, Tag,
} from 'lucide-react';
import api from '../../../../api';

// ─── Category config ──────────────────────────────────────────────────────────
const CAT: Record<string, { color: string; bg: string; border: string; icon: any }> = {
  residential:    { color: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', icon: Home },
  educational:    { color: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200',    icon: GraduationCap },
  commercial:     { color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   icon: Briefcase },
  government:     { color: 'text-indigo-700',  bg: 'bg-indigo-50',   border: 'border-indigo-200',  icon: ShieldCheck },
  healthcare:     { color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     icon: Activity },
  religious:      { color: 'text-purple-700',  bg: 'bg-purple-50',   border: 'border-purple-200',  icon: Building2 },
  industrial:     { color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  icon: Zap },
  agricultural:   { color: 'text-lime-700',    bg: 'bg-lime-50',     border: 'border-lime-200',    icon: Leaf },
  infrastructure: { color: 'text-cyan-700',    bg: 'bg-cyan-50',     border: 'border-cyan-200',    icon: Zap },
};
const getCat = (c: string) => CAT[c] ?? CAT.residential;

const TH = ({ children }: { children: React.ReactNode }) => (
  <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-50/80 border-b border-slate-100 whitespace-nowrap">
    {children}
  </th>
);

export default function VerificationDashboard() {
  const navigate  = useNavigate();
  const [requests, setRequests] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const load = async (p = page, s = search, cat = categoryFilter) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(p));
      if (s)   params.set('search', s);
      if (cat) params.set('category', cat);
      const res = await api.get(`/admin/secondary-residents/pending?${params}`);
      const wrapper = res.data?.data ?? res.data;
      setRequests(Array.isArray(wrapper?.data) ? wrapper.data : (Array.isArray(wrapper) ? wrapper : []));
      setPagination(wrapper?.pagination ?? null);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
    load(1, v, categoryFilter);
  };

  const handleCat = (v: string) => {
    setCategoryFilter(v);
    setPage(1);
    load(1, search, v);
  };

  const handlePage = (p: number) => {
    setPage(p);
    load(p, search, categoryFilter);
  };

  const getCategoryCode = (req: any): string =>
    req.property?.propertyType?.category?.code
    ?? req.property?.propertyTypeDefinition?.name?.toLowerCase()
    ?? 'residential';

  const getEffectiveType = (req: any): string =>
    req.membership_type
    ?? req.request_type?.replace('add_', '')
    ?? '—';

  const getRequesterName = (req: any): string => {
    const r = req.requester;
    if (!r) return 'Property Owner';
    return r.name ?? [r.first_name, r.last_name].filter(Boolean).join(' ') ?? 'N/A';
  };

  const getApplicantName = (req: any): string => {
    const d = req.request_data ?? {};
    return [d.first_name, d.last_name].filter(Boolean).join(' ') || '—';
  };

  return (
    <div className="p-6 space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-[#0d2137]">Member Verification Queue</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Pending secondary member registrations across all property categories
          </p>
        </div>
        <button onClick={() => load()} className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-slate-500 hover:text-[#0d2137] border border-slate-200 rounded-lg hover:bg-slate-50">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Pending', value: pagination?.total ?? requests.length, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
          { label: 'This Page', value: requests.length, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
          { label: 'Current Page', value: pagination?.current_page ?? 1, color: 'text-slate-700', bg: 'bg-slate-50', border: 'border-slate-200' },
          { label: 'Total Pages', value: pagination?.last_page ?? 1, color: 'text-slate-700', bg: 'bg-slate-50', border: 'border-slate-200' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} border ${s.border} rounded-xl p-4`}>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-2xl font-black ${s.color} mt-0.5`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[180px] relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search property code..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
            className="w-full pl-8 pr-4 py-2 border border-slate-200 rounded-lg text-[12px] focus:ring-2 focus:ring-[#1a56db] outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => handleCat(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-[12px] outline-none focus:ring-2 focus:ring-[#1a56db] bg-white"
        >
          <option value="">All Categories</option>
          <option value="residential">Residential</option>
          <option value="educational">Educational</option>
          <option value="commercial">Commercial</option>
          <option value="government">Government</option>
          <option value="healthcare">Healthcare</option>
          <option value="religious">Religious</option>
          <option value="industrial">Industrial</option>
          <option value="agricultural">Agricultural</option>
          <option value="infrastructure">Infrastructure</option>
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <p className="text-red-800 text-sm font-bold">{error}</p>
          <button onClick={() => load()} className="ml-auto text-sm text-red-600 hover:underline font-bold">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-[#0d2137]" />
        </div>
      )}

      {/* Empty */}
      {!loading && requests.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center shadow-sm">
          <CheckCircle size={36} className="mx-auto mb-3 text-emerald-400" />
          <p className="text-slate-500 font-bold">No pending requests</p>
          <p className="text-slate-400 text-sm mt-1">All member registrations have been processed.</p>
        </div>
      )}

      {/* Table */}
      {!loading && requests.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <TH>Property Code</TH>
                  <TH>Block · Jurisdiction</TH>
                  <TH>Category</TH>
                  <TH>Applicant</TH>
                  <TH>Role / Type</TH>
                  <TH>Requested By</TH>
                  <TH>Submitted</TH>
                  <TH>Action</TH>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {requests.map(req => {
                  const catCode = getCategoryCode(req);
                  const catCfg  = getCat(catCode);
                  const CatIcon = catCfg.icon;
                  const effType = getEffectiveType(req);
                  const applicantName = getApplicantName(req);
                  const requesterName = getRequesterName(req);
                  const blockCode     = req.property?.block?.code ?? '—';
                  const jurisdiction  = req.property?.block?.jurisdiction?.name ?? '—';

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Property Code */}
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-[12px] text-[#0d2137]">
                          {req.property?.full_code ?? '—'}
                        </span>
                      </td>

                      {/* Block · Jurisdiction */}
                      <td className="px-4 py-3.5">
                        <p className="text-[12px] font-bold text-[#0d2137]">{blockCode}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{jurisdiction}</p>
                      </td>

                      {/* Category badge */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${catCfg.border} ${catCfg.bg} ${catCfg.color}`}>
                          <CatIcon size={9} />
                          {catCode.charAt(0).toUpperCase() + catCode.slice(1)}
                        </span>
                      </td>

                      {/* Applicant name (from request_data) */}
                      <td className="px-4 py-3.5">
                        <span className="text-[12.5px] font-semibold text-[#0d2137]">
                          {applicantName || '—'}
                        </span>
                      </td>

                      {/* Membership type */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${catCfg.bg} ${catCfg.color} border ${catCfg.border}`}>
                          <Tag size={9} />
                          {effType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                        </span>
                      </td>

                      {/* Requester / property owner */}
                      <td className="px-4 py-3.5">
                        <span className="text-[12px] text-slate-500">{requesterName}</span>
                      </td>

                      {/* Date */}
                      <td className="px-4 py-3.5">
                        <span className="text-[11px] text-slate-400">
                          {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3.5">
                        <button
                          onClick={() => navigate(`/la/dashboard/secondary-residents/${req.id}`)}
                          className="flex items-center gap-1 text-[11px] font-bold text-[#1a56db] hover:underline whitespace-nowrap"
                        >
                          <Eye size={12} /> Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && pagination.last_page > 1 && (
            <div className="bg-slate-50 border-t border-slate-100 px-5 py-3 flex items-center justify-between">
              <p className="text-[11px] text-slate-400">
                Page {pagination.current_page} of {pagination.last_page} · {pagination.total} total
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-[11px] font-bold border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePage(page + 1)}
                  disabled={page === pagination.last_page}
                  className="px-3 py-1.5 text-[11px] font-bold border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
