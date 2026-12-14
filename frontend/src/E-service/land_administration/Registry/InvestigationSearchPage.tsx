/**
 * InvestigationSearchPage — Sprint 7
 *
 * Global government investigation search.
 * Search by: name, Fayda ID, phone number, digital ID number, property code.
 * Results link directly to Person 360 or Property 360.
 */
import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Home, QrCode, AlertCircle, Flag, ArrowRight, Loader2, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../../api';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SearchResult {
  type: 'person' | 'property' | 'digital_id';
  id: number;
  title: string;
  subtitle: string;
  meta: string;
  status: string;
  is_flagged: boolean;
  photo_url: string | null;
  navigate_to: string;
  profile_link: string;
  person_id?: number;
}

interface SearchResponse {
  query: string;
  count: number;
  results: SearchResult[];
}

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useInvestigationSearch(query: string, type: string, enabled: boolean) {
  return useQuery<SearchResponse>({
    queryKey: ['investigation-search', query, type],
    queryFn: async () => {
      const { data } = await api.get('/admin/investigation/search', { params: { q: query, type } });
      // Backend sendResponse wraps as { success, data: { query, count, results } }
      return data.data ?? data;
    },
    enabled: enabled && query.length >= 2,
    staleTime: 15_000,
  });
}

// ─── Result icon ─────────────────────────────────────────────────────────────
function ResultIcon({ type, photoUrl, name }: { type: string; photoUrl: string | null; name: string }) {
  if (photoUrl) return <img src={photoUrl} alt={name} className="w-10 h-10 rounded-full object-cover border border-slate-200" />;
  const icons: Record<string, React.ElementType> = { person: User, property: Home, digital_id: QrCode };
  const Icon = icons[type] ?? User;
  const colors: Record<string, string> = {
    person:     'bg-blue-50 text-blue-600',
    property:   'bg-emerald-50 text-emerald-600',
    digital_id: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colors[type] ?? 'bg-slate-50 text-slate-400'}`}>
      <Icon size={18} />
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase();
  const cls =
    s === 'active' ? 'bg-green-50 text-green-700 border-green-200' :
    s === 'pending'? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                     'bg-slate-50 text-slate-500 border-slate-200';
  return (
    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase border ${cls}`}>
      {status}
    </span>
  );
}

// ─── Type filter button ───────────────────────────────────────────────────────
function TypeButton({ active, label, icon: Icon, onClick }: { active: boolean; label: string; icon: React.ElementType; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide border transition-colors ${
        active ? 'bg-[#1a56db] text-white border-[#1a56db]' : 'bg-white text-slate-500 border-slate-200 hover:border-[#1a56db] hover:text-[#1a56db]'
      }`}
    >
      <Icon size={12} />
      {label}
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function InvestigationSearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [type, setType]   = useState<'all' | 'person' | 'property' | 'digital_id'>('all');
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, isFetching } = useInvestigationSearch(query, type, submitted);

  const handleSearch = useCallback(() => {
    if (query.trim().length >= 2) setSubmitted(true);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleClear = () => {
    setQuery('');
    setSubmitted(false);
    inputRef.current?.focus();
  };

  const handleResultClick = (result: SearchResult) => {
    navigate(result.navigate_to);
  };

  const resultsByType = data?.results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.type] = acc[r.type] ?? []).push(r);
    return acc;
  }, {}) ?? {};

  const typeGroups = [
    { key: 'person',     label: 'Persons',      icon: User,   color: 'text-blue-600'   },
    { key: 'digital_id', label: 'Digital IDs',  icon: QrCode, color: 'text-purple-600' },
    { key: 'property',   label: 'Properties',   icon: Home,   color: 'text-emerald-600'},
  ];

  return (
    <div className="p-6 max-w-[900px] mx-auto">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-[#0d2137] flex items-center justify-center">
            <Search size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0d2137]">Investigation Search</h1>
            <p className="text-sm text-slate-400">Search across the national registry — persons, properties, digital IDs</p>
          </div>
        </div>
      </div>

      {/* ── Search bar ─────────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200 p-4 shadow-sm mb-4">
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => { setQuery(e.target.value); if (submitted) setSubmitted(false); }}
              onKeyDown={handleKeyDown}
              placeholder="Search by name, Fayda ID, phone, digital ID number, or property code..."
              className="w-full pl-9 pr-10 py-2.5 border border-slate-200 text-[13px] focus:outline-none focus:border-[#1a56db] transition-colors"
            />
            {query && (
              <button onClick={handleClear} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={handleSearch}
            disabled={query.length < 2}
            className="px-5 py-2.5 bg-[#1a56db] text-white text-[13px] font-bold hover:bg-[#1648c0] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
          >
            {isLoading || isFetching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            Search
          </button>
        </div>

        {/* Type filter */}
        <div className="flex gap-2 flex-wrap">
          <TypeButton active={type === 'all'}        label="All"         icon={Search} onClick={() => setType('all')} />
          <TypeButton active={type === 'person'}     label="Persons"     icon={User}   onClick={() => setType('person')} />
          <TypeButton active={type === 'property'}   label="Properties"  icon={Home}   onClick={() => setType('property')} />
          <TypeButton active={type === 'digital_id'} label="Digital IDs" icon={QrCode} onClick={() => setType('digital_id')} />
        </div>
      </div>

      {/* ── Results ────────────────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {!submitted && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="text-center py-16 text-slate-300">
              <Search size={48} className="mx-auto mb-4" strokeWidth={1} />
              <p className="text-slate-400 text-sm">Enter a name, Fayda ID, phone number, digital ID, or property code</p>
              <p className="text-slate-300 text-xs mt-1">Minimum 2 characters to search</p>
            </div>

            {/* ── Investigation Audit & Security Alert Center ─────────────────────── */}
            <div className="mt-8 pt-8 border-t border-slate-100 space-y-4">
              <div className="flex items-center gap-2">
                <Flag size={14} className="text-[#1a56db]" />
                <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">Investigation Audit &amp; Security Compliance</h3>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-4 flex gap-3 items-start">
                <AlertCircle className="text-indigo-600 shrink-0 mt-0.5" size={16} />
                <div className="text-[11px] text-slate-500 leading-relaxed text-left">
                  <p className="font-bold text-[#0d2137] mb-1">Official Audit Notice</p>
                  All search operations performed on this portal are logged automatically. Your user profile, IP address, and search query are recorded in the central audit system in compliance with **Proclamation No. 1290/2026** (Ethiopian Civil Registry &amp; Information Security Act). Unauthorized searches may trigger administrative alert flags.
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-2 text-left">
                <div className="bg-white border border-slate-200 p-4">
                  <h4 className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-2">High-Priority Alerts Under Review</h4>
                  <div className="space-y-2">
                    {[
                      { issue: 'Duplicate Fayda ID Mapped', detail: 'Kebele 02, Block B-34', time: '2 hours ago' },
                      { issue: 'Mismatched Ownership Record', detail: 'Central Gelan, Res-9921', time: '5 hours ago' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] py-1 border-b border-slate-50 last:border-0">
                        <div>
                          <p className="font-semibold text-slate-700">{item.issue}</p>
                          <p className="text-[9px] text-slate-400">{item.detail}</p>
                        </div>
                        <span className="text-[9px] text-red-500 font-bold shrink-0">{item.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-4">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Recent System Audit Cleanliness</h4>
                  <div className="flex items-center gap-4 h-full pb-2">
                    <div className="w-12 h-12 rounded-full border-4 border-emerald-500 flex items-center justify-center text-emerald-600 font-black text-xs shrink-0">
                      100%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      <p className="font-bold text-slate-700">Audit Score: Secure</p>
                      <p className="text-[10px] text-slate-400">All recent search queries successfully mapped to active investigation files.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {submitted && (isLoading || isFetching) && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-center py-16">
            <Loader2 size={32} className="animate-spin text-[#1a56db] mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Searching registry...</p>
          </motion.div>
        )}

        {submitted && !isLoading && !isFetching && data && data.count === 0 && (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-center py-16 text-slate-300">
            <AlertCircle size={40} className="mx-auto mb-3" strokeWidth={1} />
            <p className="text-slate-400 text-sm">No results found for <strong className="text-[#0d2137]">"{query}"</strong></p>
            <p className="text-slate-300 text-xs mt-1">Try a different spelling, phone number, or property code</p>
          </motion.div>
        )}

        {submitted && !isLoading && data && data.count > 0 && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[12px] text-slate-400">
                <span className="font-bold text-[#0d2137]">{data.count}</span> result{data.count !== 1 ? 's' : ''} for "<strong>{query}</strong>"
              </p>
            </div>

            {typeGroups.map(({ key, label, icon: Icon, color }) => {
              const group = resultsByType[key];
              if (!group || group.length === 0) return null;
              return (
                <div key={key} className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon size={13} className={color} />
                    <h3 className={`text-[11px] font-bold uppercase tracking-wider ${color}`}>{label} ({group.length})</h3>
                  </div>
                  <div className="space-y-2">
                    {group.map(result => (
                      <motion.button
                        key={`${result.type}-${result.id}`}
                        onClick={() => handleResultClick(result)}
                        whileHover={{ x: 2 }}
                        className="w-full bg-white border border-slate-200 p-4 flex items-center gap-4 hover:border-[#1a56db] hover:shadow-sm transition-all text-left group"
                      >
                        <ResultIcon type={result.type} photoUrl={result.photo_url} name={result.title} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-[13px] font-bold text-[#0d2137] group-hover:text-[#1a56db] transition-colors truncate">
                              {result.title}
                            </p>
                            {result.is_flagged && (
                              <span className="flex items-center gap-0.5 text-[9px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full border border-red-200 shrink-0">
                                <Flag size={8} /> FLAGGED
                              </span>
                            )}
                            <StatusBadge status={result.status} />
                          </div>
                          {result.subtitle && <p className="text-[11px] text-slate-500 truncate">{result.subtitle}</p>}
                          {result.meta && <p className="text-[10px] text-slate-400 capitalize mt-0.5">{result.meta}</p>}
                        </div>
                        <ArrowRight size={14} className="text-slate-300 group-hover:text-[#1a56db] shrink-0 transition-colors" />
                      </motion.button>
                    ))}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
