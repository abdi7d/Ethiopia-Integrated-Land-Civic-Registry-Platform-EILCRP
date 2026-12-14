/**
 * PopulationSegmentPage — Sprint 8A
 *
 * Drill-down page for each population intelligence segment.
 * Shows the list of persons in the segment with their memberships,
 * which jurisdiction/kebele they belong to, and their verification status.
 *
 * Segments:
 *   lives_in_city          — all persons with residential membership
 *   works_in_city          — all persons with employment membership
 *   studies_in_city        — all persons with student membership
 *   lives_and_works        — both residential + employment
 *   lives_and_studies      — both residential + student
 *   lives_works_and_studies — all three
 *   commuter_workers       — works here, lives elsewhere
 *   commuter_students      — studies here, lives elsewhere
 *   residents_only         — lives here only (no work or study membership)
 */
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Users, Home, GraduationCap, Briefcase, MapPin, Loader2, AlertCircle, Eye } from 'lucide-react';
import api from '../../../api';

// ─── Segment display config ───────────────────────────────────────────────────
const SEGMENT_CONFIG: Record<string, { title: string; description: string; color: string; icon: React.ElementType }> = {
  lives_in_city:          { title: 'Lives in City',                  description: 'Persons with an active residential membership in this city.',                                         color: 'blue',   icon: Home },
  works_in_city:          { title: 'Works in City',                  description: 'Persons with an active employment membership (employee, teacher, manager, doctor, etc.).',             color: 'amber',  icon: Briefcase },
  studies_in_city:        { title: 'Studies in City',                description: 'Persons with an active student or pupil membership.',                                                  color: 'green',  icon: GraduationCap },
  lives_and_works:        { title: 'Lives AND Works in City',        description: 'Local residents who also hold an employment membership within the city.',                              color: 'purple', icon: Users },
  lives_and_studies:      { title: 'Lives AND Studies in City',      description: 'Local residents who also study within the city.',                                                      color: 'green',  icon: Users },
  lives_works_and_studies:{ title: 'Lives, Works AND Studies',       description: 'Persons with residential, employment, AND student memberships simultaneously in this city.',          color: 'purple', icon: Users },
  commuter_workers:       { title: 'Commuter Workers',               description: 'Persons who work here but have NO residential membership in this city — they commute from elsewhere.', color: 'amber',  icon: Briefcase },
  commuter_students:      { title: 'Commuter Students',              description: 'Persons who study here but have NO residential membership in this city.',                              color: 'green',  icon: GraduationCap },
  residents_only:         { title: 'Residents Only',                 description: 'Persons who live here but have no work or student membership in this city.',                          color: 'blue',   icon: Home },
};

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  blue:   { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-700',   badge: 'bg-blue-100 text-blue-700' },
  amber:  { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  badge: 'bg-amber-100 text-amber-700' },
  green:  { bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-700',  badge: 'bg-green-100 text-green-700' },
  purple: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', badge: 'bg-purple-100 text-purple-700' },
};

const CAT_COLORS: Record<string, string> = {
  residential:   'bg-blue-100 text-blue-700',
  educational:   'bg-green-100 text-green-700',
  commercial:    'bg-amber-100 text-amber-700',
  government:    'bg-indigo-100 text-indigo-700',
  healthcare:    'bg-red-100 text-red-700',
  default:       'bg-slate-100 text-slate-600',
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
function usePopulationSegment(segment: string, page: number) {
  return useQuery({
    queryKey: ['population-segment', segment, page],
    queryFn: async () => {
      const { data } = await api.get(`/admin/government/population-segment/${segment}`, { params: { page } });
      return data;
    },
    enabled: !!segment,
    staleTime: 60_000,
  });
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function PopulationSegmentPage() {
  const { segment } = useParams<{ segment: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const { data: raw, isLoading, isError } = usePopulationSegment(segment ?? '', page);

  const cfg    = SEGMENT_CONFIG[segment ?? ''] ?? { title: 'Population Segment', description: '', color: 'blue', icon: Users };
  const colors = COLOR_MAP[cfg.color] ?? COLOR_MAP.blue;
  const Icon   = cfg.icon;

  const persons = raw?.data ?? [];
  const meta    = raw?.meta;

  return (
    <div className="p-6 max-w-[1200px] mx-auto">

      {/* Back */}
      <button onClick={() => navigate('/la/dashboard/city-dashboard')}
        className="flex items-center gap-2 text-slate-500 hover:text-[#1a56db] text-sm font-semibold mb-5 transition-colors">
        <ArrowLeft size={15} /> Back to City Dashboard
      </button>

      {/* Header */}
      <div className={`border rounded-xl p-6 mb-6 flex items-start gap-5 ${colors.bg} ${colors.border}`}>
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${colors.badge}`}>
          <Icon size={28} />
        </div>
        <div>
          <h1 className={`text-2xl font-black ${colors.text}`}>{cfg.title}</h1>
          <p className="text-slate-500 text-sm mt-1 max-w-2xl">{cfg.description}</p>
          {meta && (
            <p className={`text-sm font-bold mt-2 ${colors.text}`}>
              {meta.total?.toLocaleString()} persons in this segment
            </p>
          )}
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="py-16 text-center">
          <Loader2 size={32} className="animate-spin text-[#1a56db] mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading population data...</p>
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center gap-3">
          <AlertCircle size={20} className="text-red-500 shrink-0" />
          <p className="text-red-800 font-bold">Failed to load segment data.</p>
        </div>
      )}

      {/* Table */}
      {!isLoading && persons.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Icon size={40} className="mx-auto mb-4 text-slate-200" strokeWidth={1} />
          <p className="text-slate-400 font-bold">No persons in this segment yet.</p>
          <p className="text-slate-300 text-sm mt-1">Register and approve members to populate this report.</p>
        </div>
      )}

      {!isLoading && persons.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Person', 'Fayda FIN', 'Verification', 'Active Memberships (in city)', 'Jurisdictions', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {persons.map((p: any) => (
                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                  {/* Person */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {p.photo_url
                        ? <img src={p.photo_url} className="w-9 h-9 rounded-full object-cover border border-slate-200" alt="" />
                        : <div className="w-9 h-9 rounded-full bg-[#eef3fb] flex items-center justify-center text-[#1a56db] font-black text-[13px]">
                            {p.full_name?.[0] ?? '?'}
                          </div>
                      }
                      <div>
                        <p className="font-bold text-[#0d2137] text-[13px]">{p.full_name}</p>
                        <p className="text-slate-400 text-[11px]">{p.phone ?? '—'}</p>
                      </div>
                    </div>
                  </td>
                  {/* Fayda FIN */}
                  <td className="px-5 py-4 font-mono text-[11px] text-slate-500">{p.fayda_fin ?? '—'}</td>
                  {/* Verification */}
                  <td className="px-5 py-4">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                      p.verification_level === 'government_verified' ? 'bg-green-50 text-green-700 border-green-200' :
                      p.verification_level === 'document_verified'   ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      p.verification_level === 'self_declared'       ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                                                        'bg-slate-50 text-slate-500 border-slate-200'
                    }`}>
                      {(p.verification_level ?? 'unverified').replace(/_/g, ' ')}
                    </span>
                  </td>
                  {/* Memberships */}
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {(p.memberships ?? []).map((m: any, i: number) => (
                        <span key={i} className={`text-[10px] font-bold px-1.5 py-0.5 rounded capitalize ${CAT_COLORS[m.category] ?? CAT_COLORS.default}`}>
                          {m.membership_type?.replace(/_/g, ' ')}
                        </span>
                      ))}
                      {(!p.memberships || p.memberships.length === 0) && (
                        <span className="text-[11px] text-slate-400 italic">—</span>
                      )}
                    </div>
                  </td>
                  {/* Jurisdictions */}
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {[...new Set((p.memberships ?? []).map((m: any) => m.jurisdiction).filter(Boolean))].map((j: any, i: number) => (
                        <span key={i} className="flex items-center gap-0.5 text-[10px] text-slate-500">
                          <MapPin size={9} className="text-slate-400" />
                          {j}
                        </span>
                      ))}
                    </div>
                  </td>
                  {/* Actions */}
                  <td className="px-5 py-4">
                    <Link to={`/la/dashboard/persons/${p.id}`}
                      className="flex items-center gap-1 text-[11px] font-bold text-[#1a56db] hover:underline whitespace-nowrap">
                      <Eye size={12} /> View 360
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div className="bg-slate-50 border-t border-slate-100 px-5 py-3 flex items-center justify-between text-[11px] text-slate-500">
              <span>{meta.total?.toLocaleString()} total · Page {meta.current_page} of {meta.last_page}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => p - 1)} disabled={page <= 1}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 font-bold">← Prev</button>
                <button onClick={() => setPage(p => p + 1)} disabled={page >= meta.last_page}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 font-bold">Next →</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
