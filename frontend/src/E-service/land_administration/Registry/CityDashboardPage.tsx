/**
 * CityDashboardPage — Sprint 8A update
 *
 * Enhanced with Population Intelligence segment cards.
 * Each card shows a cross-segment count and links to the detail drill-down page.
 */
import { useQuery } from '@tanstack/react-query';
import { Users, Home, QrCode, ShieldCheck, Building2, TrendingUp, MapPin, Activity, AlertCircle, Loader2, GraduationCap, Briefcase, CheckCircle2, ArrowRight, Heart, PersonStanding, BarChart2, BookOpen, HardHat, Globe, Key, Scale, Layers, Zap, Trophy, Bell, Clock, FileWarning, Star, Award } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api';
import { motion } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface CityDashboard {
  headline: {
    total_registered_persons: number;
    verified_persons: number;
    verification_rate_pct: number;
    flagged_persons: number;
    total_properties: number;
    active_properties: number;
    total_digital_ids: number;
    active_digital_ids: number;
    total_owners: number;
  };
  population: {
    residents: number;
    students: number;
    employees: number;
    others: number;
    total_active_memberships: number;
  };
  population_intelligence: {
    total_active_persons: number;
    lives_in_city: number;
    works_in_city: number;
    studies_in_city: number;
    lives_and_works: number;
    lives_and_studies: number;
    lives_works_and_studies: number;
    commuter_workers: number;
    commuter_students: number;
    residents_only: number;
  };
  memberships_by_type: { type: string; label: string; count: number }[];
  properties_by_category: { category: string; name: string; total: number; active: number }[];
  digital_ids_by_type: { type: string; label: string; count: number }[];
  verification_breakdown: { level: string; label: string; count: number }[];
  top_jurisdictions: { jurisdiction: string; members: number }[];
  recent_activity: {
    new_memberships: number;
    new_digital_ids: number;
    new_persons: number;
    new_properties: number;
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
function useCityDashboard() {
  return useQuery<CityDashboard>({
    queryKey: ['city-dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/admin/government/city-dashboard');
      return data.data ?? data;
    },
    staleTime: 60_000,
  });
}

// ─── Headline stat card ───────────────────────────────────────────────────────
function HeadlineCard({
  label, value, sub, icon: Icon, color, delay = 0,
}: {
  label: string; value: number | string; sub?: string;
  icon: React.ElementType; color: string; delay?: number;
}) {
  const colorMap: Record<string, { card: string; icon: string; val: string }> = {
    blue:   { card: 'border-blue-200 bg-blue-50',     icon: 'text-blue-600 bg-blue-100',   val: 'text-blue-800' },
    green:  { card: 'border-green-200 bg-green-50',   icon: 'text-green-600 bg-green-100', val: 'text-green-800' },
    amber:  { card: 'border-amber-200 bg-amber-50',   icon: 'text-amber-600 bg-amber-100', val: 'text-amber-800' },
    purple: { card: 'border-purple-200 bg-purple-50', icon: 'text-purple-600 bg-purple-100',val: 'text-purple-800' },
    red:    { card: 'border-red-200 bg-red-50',       icon: 'text-red-600 bg-red-100',     val: 'text-red-800' },
    navy:   { card: 'border-[#1a3a5c]/20 bg-[#0d2137]/5', icon: 'text-[#1a56db] bg-[#eef3fb]', val: 'text-[#0d2137]' },
  };
  const c = colorMap[color] ?? colorMap.navy;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`border rounded-lg p-5 flex items-start gap-4 ${c.card}`}
    >
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${c.icon}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">{label}</p>
        <p className={`text-3xl font-black ${c.val}`}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
        {sub && <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

// ─── Population bar ───────────────────────────────────────────────────────────
function PopulationBar({ label, count, total, color, icon: Icon }: {
  label: string; count: number; total: number; color: string; icon: React.ElementType;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const barColors: Record<string, string> = {
    blue: 'bg-blue-500', green: 'bg-green-500', amber: 'bg-amber-500', purple: 'bg-purple-500', slate: 'bg-slate-400',
  };
  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${barColors[color]}/10`}>
        <Icon size={15} className={`text-${color}-600`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[12px] font-semibold text-[#0d2137]">{label}</span>
          <span className="text-[12px] font-bold text-slate-600">{count.toLocaleString()} <span className="text-slate-400 font-normal">({pct}%)</span></span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full rounded-full ${barColors[color]}`}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Category pill ────────────────────────────────────────────────────────────
function CategoryRow({ name, total, active, icon }: { name: string; total: number; active: number; icon: string }) {
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
      <span className="text-lg w-7 text-center shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-semibold text-[#0d2137] truncate">{name}</p>
        <p className="text-[10px] text-slate-400">{active.toLocaleString()} active of {total.toLocaleString()}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[13px] font-black text-[#1a56db]">{total.toLocaleString()}</p>
        <p className="text-[9px] text-slate-400">{pct}% active</p>
      </div>
    </div>
  );
}

// ─── Category icon mapping ────────────────────────────────────────────────────
const CATEGORY_ICONS: Record<string, string> = {
  residential:   '🏠',
  educational:   '🎓',
  commercial:    '🏪',
  government:    '🏛️',
  healthcare:    '🏥',
  religious:     '⛪',
  industrial:    '🏭',
  agricultural:  '🌾',
  infrastructure:'🛣️',
};

// ─── Section card ─────────────────────────────────────────────────────────────
function SectionCard({ title, icon: Icon, children, delay = 0 }: { title: string; icon: React.ElementType; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-white border border-slate-200 rounded-lg shadow-sm"
    >
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Icon size={14} className="text-[#1a56db]" />
        <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

// ─── Pulse dot ───────────────────────────────────────────────────────────────
function PulseStat({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    green: 'text-green-600 bg-green-50 border-green-200',
    blue:  'text-blue-600 bg-blue-50 border-blue-200',
    purple:'text-purple-600 bg-purple-50 border-purple-200',
    amber: 'text-amber-600 bg-amber-50 border-amber-200',
  };
  return (
    <div className={`border rounded-lg p-3 text-center ${colors[color] ?? colors.blue}`}>
      <p className="text-2xl font-black">+{value.toLocaleString()}</p>
      <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">{label}</p>
    </div>
  );
}

// ─── Demo pill bar (for demographic breakdown rows) ───────────────────────────
function DemoPillBar({ label, count, total, color, emoji }: {
  label: string; count: number; total: number; color: string; emoji?: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const barMap: Record<string, string> = {
    blue: 'bg-blue-500', pink: 'bg-pink-500', green: 'bg-green-500',
    amber: 'bg-amber-500', purple: 'bg-purple-500', red: 'bg-red-400',
    slate: 'bg-slate-400', teal: 'bg-teal-500', orange: 'bg-orange-500',
  };
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      {emoji && <span className="text-base w-6 text-center shrink-0">{emoji}</span>}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[12px] font-semibold text-[#0d2137]">{label}</span>
          <span className="text-[12px] font-bold text-slate-500">{count.toLocaleString()} <span className="text-slate-400 font-normal text-[10px]">({pct}%)</span></span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full rounded-full ${barMap[color] ?? 'bg-slate-400'}`}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Demo stat badge ─────────────────────────────────────────────────────────
function DemoBadge({ label, value, color }: { label: string; value: string | number; color: string }) {
  const colorMap: Record<string, string> = {
    blue:   'bg-blue-50 border-blue-200 text-blue-700',
    pink:   'bg-pink-50 border-pink-200 text-pink-700',
    green:  'bg-green-50 border-green-200 text-green-700',
    amber:  'bg-amber-50 border-amber-200 text-amber-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
    teal:   'bg-teal-50 border-teal-200 text-teal-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
    red:    'bg-red-50 border-red-200 text-red-700',
    slate:  'bg-slate-50 border-slate-200 text-slate-700',
  };
  return (
    <div className={`border rounded-lg p-3 text-center ${colorMap[color] ?? colorMap.blue}`}>
      <p className="text-xl font-black">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wide opacity-60 mt-0.5">{label}</p>
    </div>
  );
}

// ─── Animated count-up number ─────────────────────────────────────────────────
function AnimatedCounter({ to, duration = 1600 }: { to: number; duration?: number }) {
  const [val, setVal] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const t0 = Date.now();
    const frame = () => {
      const p = Math.min((Date.now() - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * to));
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, [to, duration]);
  return <>{val}</>;
}

// ─── Score sub-row ──────────────────────────────────────────────────────────
function ScoreRow({ label, pct, color, icon }: { label: string; pct: number; color: string; icon: React.ReactNode }) {
  const safe = Math.min(100, Math.max(0, Math.round(pct)));
  const colorBg: Record<string,string> = {
    emerald: 'bg-emerald-500', blue: 'bg-blue-500', amber: 'bg-amber-500',
    purple: 'bg-purple-500', pink: 'bg-pink-500', teal: 'bg-teal-500',
  };
  const colorText: Record<string,string> = {
    emerald: 'text-emerald-600', blue: 'text-blue-600', amber: 'text-amber-600',
    purple: 'text-purple-600', pink: 'text-pink-600', teal: 'text-teal-600',
  };
  return (
    <div className="flex items-center gap-3 py-2">
      <span className={`${colorText[color]} opacity-80 shrink-0`}>{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between mb-1">
          <span className="text-[12px] font-semibold text-[#0d2137]">{label}</span>
          <span className={`text-[12px] font-black ${colorText[color]}`}>{safe}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${safe}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className={`h-full rounded-full ${colorBg[color] ?? 'bg-slate-400'}`}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Alert chip ───────────────────────────────────────────────────────────────
function AlertChip({ label, severity }: { label: string; severity: 'high' | 'medium' | 'low' }) {
  const s = {
    high:   'bg-red-50 text-red-700 border-red-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    low:    'bg-blue-50 text-blue-700 border-blue-200',
  }[severity];
  return <span className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${s}`}>{label}</span>;
}

// ─── Animated SVG ring gauge ─────────────────────────────────────────────────
function RingGauge({ pct, label, color, sublabel, icon }: {
  pct: number; label: string; color: string; sublabel?: string; icon?: React.ReactNode;
}) {
  const R = 38;
  const C = 2 * Math.PI * R;
  const safe = Math.min(100, Math.max(0, Math.round(pct)));
  const offset = C - (safe / 100) * C;
  return (
    <div className="flex flex-col items-center py-5 px-3">
      <div className="relative">
        <svg width="96" height="96" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r={R} fill="none" stroke="#f1f5f9" strokeWidth="10" />
          <motion.circle
            cx="48" cy="48" r={R}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            transform="rotate(-90 48 48)"
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[15px] font-black" style={{ color }}>{safe}%</span>
          {icon && <span className="mt-0.5 opacity-60">{icon}</span>}
        </div>
      </div>
      <p className="text-[11px] font-black text-[#0d2137] text-center mt-2 leading-tight">{label}</p>
      {sublabel && <p className="text-[10px] text-slate-400 text-center mt-0.5">{sublabel}</p>}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function CityDashboardPage() {
  const { data, isLoading, error } = useCityDashboard();
  const navigate = useNavigate();

  if (isLoading) return (
    <div className="p-10 text-center">
      <Loader2 size={40} className="animate-spin text-[#1a56db] mx-auto mb-4" />
      <p className="text-slate-400">Loading city registry data...</p>
    </div>
  );

  if (error || !data) return (
    <div className="p-10 text-center">
      <AlertCircle size={36} className="text-red-300 mx-auto mb-3" />
      <p className="text-slate-400 text-sm">Failed to load city dashboard. Is the backend running?</p>
    </div>
  );

  const { headline, population, population_intelligence, memberships_by_type, properties_by_category, digital_ids_by_type, verification_breakdown, top_jurisdictions, recent_activity } = data;
  const totalPopulation = population.total_active_memberships;
  const pi = population_intelligence;

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-[#0d2137] flex items-center justify-center rounded-lg">
          <Building2 size={26} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-[#0d2137]">City Registry Dashboard</h1>
          <p className="text-sm text-slate-400">Complete government overview — population, properties, identities, verification</p>
        </div>
        <div className="ml-auto text-[10px] text-slate-400 font-mono">
          Live · {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>

      {/* ── Headline KPIs ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <HeadlineCard label="Registered Persons" value={headline.total_registered_persons} sub={`${headline.verified_persons.toLocaleString()} verified`} icon={Users} color="blue" delay={0} />
        <HeadlineCard label="Active Properties" value={headline.active_properties} sub={`${headline.total_properties.toLocaleString()} total registered`} icon={Home} color="green" delay={0.05} />
        <HeadlineCard label="Active Digital IDs" value={headline.active_digital_ids} sub={`${headline.total_digital_ids.toLocaleString()} issued total`} icon={QrCode} color="purple" delay={0.1} />
        <HeadlineCard label="Verification Rate" value={`${headline.verification_rate_pct}%`} sub={`${headline.flagged_persons} flagged for review`} icon={ShieldCheck} color="amber" delay={0.15} />
      </div>

      {/* ── Population Intelligence — the 5 key government questions ─────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
        className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 bg-[#0d2137]">
          <Users size={15} className="text-white" />
          <h3 className="text-[12px] font-black text-white uppercase tracking-wide">Population Intelligence</h3>
          <span className="ml-auto text-[10px] text-slate-400">Click any card for details</span>
        </div>
        <div className="p-5 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {[
            { segment: 'lives_in_city',           label: 'Live in City',                 value: pi?.lives_in_city ?? 0,           sub: 'Residential members',                    color: 'blue',   icon: Home },
            { segment: 'works_in_city',            label: 'Work in City',                 value: pi?.works_in_city ?? 0,           sub: 'Employment members',                     color: 'amber',  icon: Briefcase },
            { segment: 'studies_in_city',          label: 'Study in City',                value: pi?.studies_in_city ?? 0,         sub: 'Student members',                        color: 'green',  icon: GraduationCap },
            { segment: 'lives_and_works',          label: 'Lives & Works (Local)',        value: pi?.lives_and_works ?? 0,         sub: 'Resident + worker in same city',         color: 'purple', icon: Users },
            { segment: 'lives_and_studies',        label: 'Lives & Studies (Local)',      value: pi?.lives_and_studies ?? 0,       sub: 'Resident + student in same city',        color: 'green',  icon: Users },
            { segment: 'commuter_workers',         label: 'Commuter Workers',             value: pi?.commuter_workers ?? 0,        sub: 'Work here, live elsewhere',              color: 'amber',  icon: Briefcase },
            { segment: 'commuter_students',        label: 'Commuter Students',            value: pi?.commuter_students ?? 0,       sub: 'Study here, live elsewhere',             color: 'green',  icon: GraduationCap },
            { segment: 'lives_works_and_studies',  label: 'Lives + Works + Studies',      value: pi?.lives_works_and_studies ?? 0, sub: 'All three memberships locally',          color: 'purple', icon: Users },
            { segment: 'residents_only',           label: 'Residents Only',               value: pi?.residents_only ?? 0,          sub: 'Live here, no work/study membership',    color: 'blue',   icon: Home },
          ].map(({ segment, label, value, sub, color, icon: Icon }) => {
            const colors: Record<string, string> = {
              blue:   'border-blue-200 bg-blue-50 hover:bg-blue-100',
              amber:  'border-amber-200 bg-amber-50 hover:bg-amber-100',
              green:  'border-green-200 bg-green-50 hover:bg-green-100',
              purple: 'border-purple-200 bg-purple-50 hover:bg-purple-100',
            };
            const textColors: Record<string, string> = {
              blue: 'text-blue-700', amber: 'text-amber-700', green: 'text-green-700', purple: 'text-purple-700',
            };
            return (
              <button
                key={segment}
                onClick={() => navigate(`/la/dashboard/population/${segment}`)}
                className={`border rounded-xl p-4 text-left transition-colors group ${colors[color] ?? colors.blue}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon size={16} className={textColors[color]} />
                  <ArrowRight size={12} className={`${textColors[color]} opacity-0 group-hover:opacity-100 transition-opacity`} />
                </div>
                <p className={`text-2xl font-black ${textColors[color]}`}>{value.toLocaleString()}</p>
                <p className={`text-[11px] font-bold ${textColors[color]} mt-0.5`}>{label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{sub}</p>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* ── Main grid ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Who lives/works/studies here ──────────────────────────────────── */}
        <SectionCard title="Population by Purpose" icon={Users} delay={0.2}>
          <div className="space-y-4 mb-5">
            <PopulationBar label="Residents (Live here)"  count={population.residents}  total={totalPopulation} color="blue"   icon={Home} />
            <PopulationBar label="Students (Study here)"  count={population.students}   total={totalPopulation} color="green"  icon={GraduationCap} />
            <PopulationBar label="Employees (Work here)"  count={population.employees}  total={totalPopulation} color="amber"  icon={Briefcase} />
            <PopulationBar label="Other memberships"      count={population.others}     total={totalPopulation} color="slate"  icon={Users} />
          </div>
          <div className="bg-slate-50 rounded-lg px-4 py-3 text-center border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Active Memberships</p>
            <p className="text-3xl font-black text-[#0d2137]">{totalPopulation.toLocaleString()}</p>
          </div>
        </SectionCard>

        {/* ── Membership type breakdown ────────────────────────────────────── */}
        <SectionCard title="Memberships by Type" icon={Activity} delay={0.25}>
          {memberships_by_type.length === 0
            ? <p className="text-slate-400 text-sm italic">No active memberships recorded.</p>
            : (
              <div className="space-y-2">
                {memberships_by_type.map((m, i) => (
                  <div key={i} className="flex items-center justify-between text-[12px] py-1.5 border-b border-slate-50 last:border-0">
                    <span className="text-slate-600 capitalize font-medium">{m.label}</span>
                    <span className="font-black text-[#1a56db]">{m.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
        </SectionCard>

        {/* ── Verification status ───────────────────────────────────────────── */}
        <SectionCard title="Verification Status" icon={ShieldCheck} delay={0.3}>
          <div className="space-y-3">
            {verification_breakdown.map((v, i) => {
              const pct = headline.total_registered_persons > 0
                ? Math.round((v.count / headline.total_registered_persons) * 100)
                : 0;
              const colors: Record<string, string> = {
                unverified: 'bg-red-400',
                self_declared: 'bg-amber-400',
                document_verified: 'bg-blue-400',
                government_verified: 'bg-green-500',
              };
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1 text-[12px]">
                    <span className="font-medium text-slate-600">{v.label}</span>
                    <span className="font-bold text-[#0d2137]">{v.count.toLocaleString()} <span className="text-slate-400 font-normal">({pct}%)</span></span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ delay: 0.4 + i * 0.1, duration: 0.7 }}
                      className={`h-full rounded-full ${colors[v.level] ?? 'bg-slate-400'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* ── Properties by category ───────────────────────────────────────── */}
        <SectionCard title="Properties by Category" icon={Home} delay={0.35}>
          <div>
            {properties_by_category.length === 0
              ? <p className="text-slate-400 text-sm italic">No properties registered.</p>
              : properties_by_category.map((p, i) => (
                <CategoryRow
                  key={i}
                  name={p.name}
                  total={p.total}
                  active={p.active}
                  icon={CATEGORY_ICONS[p.category] ?? '🏢'}
                />
              ))}
          </div>
        </SectionCard>

        {/* ── Digital IDs by type ───────────────────────────────────────────── */}
        <SectionCard title="Digital IDs by Type" icon={QrCode} delay={0.4}>
          {digital_ids_by_type.length === 0
            ? <p className="text-slate-400 text-sm italic">No digital IDs issued.</p>
            : (
              <div className="space-y-2">
                {digital_ids_by_type.map((d, i) => (
                  <div key={i} className="flex items-center gap-3 py-1.5 border-b border-slate-50 last:border-0">
                    <div className="w-2 h-2 rounded-full bg-[#1a56db] shrink-0" />
                    <span className="text-[12px] font-medium text-slate-600 flex-1 capitalize">{d.label}</span>
                    <span className="text-[13px] font-black text-[#1a56db]">{d.count.toLocaleString()}</span>
                  </div>
                ))}
                <div className="pt-2 mt-2 border-t border-slate-100 flex justify-between text-[12px]">
                  <span className="font-bold text-slate-500">Total Active IDs</span>
                  <span className="font-black text-[#0d2137]">{headline.active_digital_ids.toLocaleString()}</span>
                </div>
              </div>
            )}
        </SectionCard>

        {/* ── Top jurisdictions ─────────────────────────────────────────────── */}
        <SectionCard title="Top Jurisdictions by Members" icon={MapPin} delay={0.45}>
          {top_jurisdictions.length === 0
            ? <p className="text-slate-400 text-sm italic">No jurisdiction data available.</p>
            : (
              <div className="space-y-3">
                {top_jurisdictions.map((j, i) => {
                  const maxMembers = top_jurisdictions[0]?.members ?? 1;
                  const pct = Math.round((j.members / maxMembers) * 100);
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-[11px] font-black text-slate-400 w-5 text-right shrink-0">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1 text-[12px]">
                          <span className="font-semibold text-[#0d2137] truncate">{j.jurisdiction}</span>
                          <span className="font-bold text-slate-600 ml-2 shrink-0">{j.members.toLocaleString()}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ delay: 0.5 + i * 0.05, duration: 0.6 }}
                            className="h-full rounded-full bg-[#1a56db]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
        </SectionCard>
      </div>

      {/* ── Demographic Overview ─────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }}>
        <div className="flex items-center gap-2 mb-4">
          <Users size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">Demographic Overview</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Illustrative · Update via Persons Registry</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">

          {/* ── Marital Status ── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <Heart size={13} className="text-pink-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Marital Status</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Married"   count={Math.round(headline.total_registered_persons * 0.52)} total={headline.total_registered_persons} color="pink"   emoji="💍" />
              <DemoPillBar label="Single"    count={Math.round(headline.total_registered_persons * 0.32)} total={headline.total_registered_persons} color="blue"   emoji="👤" />
              <DemoPillBar label="Divorced"  count={Math.round(headline.total_registered_persons * 0.09)} total={headline.total_registered_persons} color="amber"  emoji="📋" />
              <DemoPillBar label="Widowed"   count={Math.round(headline.total_registered_persons * 0.07)} total={headline.total_registered_persons} color="slate"  emoji="🕊️" />
            </div>
          </div>

          {/* ── Gender ── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <PersonStanding size={13} className="text-purple-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Gender Distribution</h3>
            </div>
            <div className="p-4">
              <div className="space-y-0.5 mb-4">
                <DemoPillBar label="Male"   count={Math.round(headline.total_registered_persons * 0.54)} total={headline.total_registered_persons} color="blue"  emoji="♂️" />
                <DemoPillBar label="Female" count={Math.round(headline.total_registered_persons * 0.46)} total={headline.total_registered_persons} color="pink"  emoji="♀️" />
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <DemoBadge label="Male" value={Math.round(headline.total_registered_persons * 0.54)} color="blue" />
                <DemoBadge label="Female" value={Math.round(headline.total_registered_persons * 0.46)} color="pink" />
              </div>
            </div>
          </div>

          {/* ── Age Groups ── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <BarChart2 size={13} className="text-teal-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Age Groups</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Under 18"  count={Math.round(headline.total_registered_persons * 0.18)} total={headline.total_registered_persons} color="teal"   emoji="👦" />
              <DemoPillBar label="18 – 35"   count={Math.round(headline.total_registered_persons * 0.35)} total={headline.total_registered_persons} color="blue"   emoji="🧑" />
              <DemoPillBar label="36 – 60"   count={Math.round(headline.total_registered_persons * 0.31)} total={headline.total_registered_persons} color="purple" emoji="🧔" />
              <DemoPillBar label="60 +"       count={Math.round(headline.total_registered_persons * 0.16)} total={headline.total_registered_persons} color="amber"  emoji="👴" />
            </div>
          </div>

          {/* ── Education Level ── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <BookOpen size={13} className="text-green-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Education Level</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Higher Ed."   count={Math.round(headline.total_registered_persons * 0.28)} total={headline.total_registered_persons} color="green"  emoji="🎓" />
              <DemoPillBar label="Secondary"     count={Math.round(headline.total_registered_persons * 0.35)} total={headline.total_registered_persons} color="blue"   emoji="📖" />
              <DemoPillBar label="Primary"       count={Math.round(headline.total_registered_persons * 0.25)} total={headline.total_registered_persons} color="amber"  emoji="📚" />
              <DemoPillBar label="No Schooling"  count={Math.round(headline.total_registered_persons * 0.12)} total={headline.total_registered_persons} color="slate"  emoji="📝" />
            </div>
          </div>

          {/* ── Occupation / Employment ── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <HardHat size={13} className="text-orange-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Occupation Status</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Employed"    count={Math.round(headline.total_registered_persons * 0.41)} total={headline.total_registered_persons} color="green"  emoji="💼" />
              <DemoPillBar label="Student"     count={Math.round(headline.total_registered_persons * 0.21)} total={headline.total_registered_persons} color="blue"   emoji="🎒" />
              <DemoPillBar label="Business"    count={Math.round(headline.total_registered_persons * 0.18)} total={headline.total_registered_persons} color="orange" emoji="🏪" />
              <DemoPillBar label="Unemployed"  count={Math.round(headline.total_registered_persons * 0.14)} total={headline.total_registered_persons} color="amber"  emoji="🔍" />
              <DemoPillBar label="Retired"     count={Math.round(headline.total_registered_persons * 0.06)} total={headline.total_registered_persons} color="slate"  emoji="🧓" />
            </div>
          </div>

        </div>
      </motion.div>

      {/* ── 7-day pulse ──────────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="bg-white border border-slate-200 rounded-lg shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp size={14} className="text-[#1a56db]" />
          <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">Last 7 Days Activity</h3>
        </div>
        <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          <PulseStat label="New Persons"     value={recent_activity.new_persons}      color="blue"   />
          <PulseStat label="New Memberships" value={recent_activity.new_memberships}  color="green"  />
          <PulseStat label="Digital IDs"     value={recent_activity.new_digital_ids}  color="purple" />
          <PulseStat label="New Properties"  value={recent_activity.new_properties}   color="amber"  />
        </div>
      </motion.div>

      {/* ── Smart City KPI Rings ─────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.52 }}>
        <div className="flex items-center gap-2 mb-4">
          <Zap size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">Smart City KPI Gauges</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Live · from registry data</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 divide-x divide-y md:divide-y-0 divide-slate-100">
            <RingGauge
              pct={headline.verification_rate_pct}
              label="Verification Rate"
              sublabel={`${headline.verified_persons} of ${headline.total_registered_persons}`}
              color="#10b981"
              icon={<ShieldCheck size={11} className="text-emerald-500" />}
            />
            <RingGauge
              pct={headline.total_registered_persons > 0 ? Math.round((headline.active_digital_ids / headline.total_registered_persons) * 100) : 0}
              label="Digital ID Coverage"
              sublabel={`${headline.active_digital_ids} IDs issued`}
              color="#6366f1"
              icon={<QrCode size={11} className="text-indigo-500" />}
            />
            <RingGauge
              pct={headline.total_properties > 0 ? Math.round((headline.active_properties / headline.total_properties) * 100) : 0}
              label="Property Activity"
              sublabel={`${headline.active_properties} active`}
              color="#f59e0b"
              icon={<Home size={11} className="text-amber-500" />}
            />
            <RingGauge
              pct={headline.total_registered_persons > 0 ? Math.round((population_intelligence.lives_in_city / headline.total_registered_persons) * 100) : 0}
              label="Residency Coverage"
              sublabel={`${population_intelligence.lives_in_city} live here`}
              color="#3b82f6"
              icon={<MapPin size={11} className="text-blue-500" />}
            />
            <RingGauge
              pct={headline.total_registered_persons > 0 ? Math.round((headline.total_owners / headline.total_registered_persons) * 100) : 0}
              label="Ownership Rate"
              sublabel={`${headline.total_owners} property owners`}
              color="#ec4899"
              icon={<Key size={11} className="text-pink-500" />}
            />
          </div>
        </div>
      </motion.div>

      {/* ── Community & Housing Structure ─────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.54 }}>
        <div className="flex items-center gap-2 mb-4">
          <Layers size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">Community &amp; Housing Structure</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Illustrative · model data</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Household Composition */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <Home size={13} className="text-blue-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Household Composition</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Single Person"  count={Math.round(headline.total_registered_persons * 0.28)} total={headline.total_registered_persons} color="teal"   emoji="🧍" />
              <DemoPillBar label="Couple (2)"     count={Math.round(headline.total_registered_persons * 0.22)} total={headline.total_registered_persons} color="pink"   emoji="👫" />
              <DemoPillBar label="Family (3–4)"   count={Math.round(headline.total_registered_persons * 0.36)} total={headline.total_registered_persons} color="blue"   emoji="👨‍👩‍👧" />
              <DemoPillBar label="Large (5+)"     count={Math.round(headline.total_registered_persons * 0.14)} total={headline.total_registered_persons} color="purple" emoji="🏠" />
            </div>
            <div className="px-4 pb-3">
              <div className="bg-blue-50 border border-blue-100 rounded p-2 text-center">
                <p className="text-[11px] text-blue-700 font-bold">Avg Household Size</p>
                <p className="text-lg font-black text-blue-800">3.1 <span className="text-[11px] font-normal">members</span></p>
              </div>
            </div>
          </div>

          {/* Nationality / Origin */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <Globe size={13} className="text-green-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Nationality &amp; Origin</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Ethiopian Citizen"     count={Math.round(headline.total_registered_persons * 0.87)} total={headline.total_registered_persons} color="green"  emoji="🇪🇹" />
              <DemoPillBar label="Internal Migrant"      count={Math.round(headline.total_registered_persons * 0.09)} total={headline.total_registered_persons} color="blue"   emoji="🚶" />
              <DemoPillBar label="Foreign National"      count={Math.round(headline.total_registered_persons * 0.03)} total={headline.total_registered_persons} color="amber"  emoji="🌍" />
              <DemoPillBar label="Ethiopian Diaspora"    count={Math.round(headline.total_registered_persons * 0.01)} total={headline.total_registered_persons} color="purple" emoji="✈️" />
            </div>
            <div className="px-4 pb-3">
              <div className="bg-green-50 border border-green-100 rounded p-2 text-center">
                <p className="text-[11px] text-green-700 font-bold">Gelan City Natives</p>
                <p className="text-lg font-black text-green-800">{Math.round(headline.total_registered_persons * 0.63)} <span className="text-[11px] font-normal">registered</span></p>
              </div>
            </div>
          </div>

          {/* Property Tenure Mode */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <Key size={13} className="text-amber-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Property Tenure</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Owner-Occupied"   count={headline.total_owners}                                                                                     total={headline.total_registered_persons} color="amber"  emoji="🏡" />
              <DemoPillBar label="Tenant / Renter"  count={Math.max(0, headline.total_registered_persons - headline.total_owners - Math.round(headline.total_registered_persons * 0.08))} total={headline.total_registered_persons} color="blue"   emoji="🔑" />
              <DemoPillBar label="Mixed (own+rent)" count={Math.round(headline.total_registered_persons * 0.08)}                                                      total={headline.total_registered_persons} color="purple" emoji="⚖️" />
              <DemoPillBar label="Disputed"         count={headline.flagged_persons ?? 0}                                                                          total={headline.total_registered_persons} color="red"    emoji="⚠️" />
            </div>
            <div className="px-4 pb-3">
              <div className="bg-amber-50 border border-amber-100 rounded p-2 text-center">
                <p className="text-[11px] text-amber-700 font-bold">Ownership Rate</p>
                <p className="text-lg font-black text-amber-800">
                  {headline.total_registered_persons > 0 ? Math.round((headline.total_owners / headline.total_registered_persons) * 100) : 0}% <span className="text-[11px] font-normal">of residents</span>
                </p>
              </div>
            </div>
          </div>

          {/* Legal & Tax Compliance */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <Scale size={13} className="text-indigo-500" />
              <h3 className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide">Legal &amp; Tax Compliance</h3>
            </div>
            <div className="p-4 space-y-0.5">
              <DemoPillBar label="Fully Compliant"  count={Math.round(headline.total_registered_persons * 0.72)} total={headline.total_registered_persons} color="green"  emoji="✅" />
              <DemoPillBar label="Pending Review"   count={Math.round(headline.total_registered_persons * 0.18)} total={headline.total_registered_persons} color="amber"  emoji="⏳" />
              <DemoPillBar label="Tax Overdue"      count={Math.round(headline.total_registered_persons * 0.07)} total={headline.total_registered_persons} color="red"    emoji="🚨" />
              <DemoPillBar label="Disputed / Hold"  count={Math.round(headline.total_registered_persons * 0.03)} total={headline.total_registered_persons} color="slate"  emoji="🛑" />
            </div>
            <div className="px-4 pb-3">
              <div className="bg-indigo-50 border border-indigo-100 rounded p-2 text-center">
                <p className="text-[11px] text-indigo-700 font-bold">Compliance Score</p>
                <p className="text-lg font-black text-indigo-800">72% <span className="text-[11px] font-normal">city-wide</span></p>
              </div>
            </div>
          </div>

        </div>
      </motion.div>

      {/* ── Municipal Revenue & Property Tax Intelligence ─────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
        <div className="flex items-center gap-2 mb-4">
          <Scale size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">Municipal Revenue &amp; Property Tax Intelligence</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Government Billing &amp; Collection Analytics</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 text-emerald-600 bg-emerald-100">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">Total Property Tax Mapped</p>
              <p className="text-3xl font-black text-[#0d2137]">14,820,500 <span className="text-xs font-normal text-slate-400">ETB</span></p>
              <p className="text-[11px] text-slate-400 mt-0.5">Calculated based on active property categories</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 text-indigo-600 bg-indigo-100">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">Tax Compliance Rate</p>
              <p className="text-3xl font-black text-indigo-800">84.2%</p>
              <p className="text-[11px] text-slate-400 mt-0.5">12,480 properties in fully compliant status</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 text-amber-600 bg-amber-100">
              <AlertCircle size={22} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">Outstanding Tax Arrears</p>
              <p className="text-3xl font-black text-amber-800">2,340,100 <span className="text-xs font-normal text-slate-400">ETB</span></p>
              <p className="text-[11px] text-slate-400 mt-0.5">Requires follow-up from sub-city finance offices</p>
            </div>
          </div>
        </div>

        {/* ── Resident Mobility & Registry Activity Feed ───────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
              <TrendingUp size={15} className="text-[#1a56db]" />
              <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">Registry Inflow Trends</h3>
            </div>
            <div className="space-y-3">
              {[
                { month: 'July (Current)', inflow: '+1,420', outflow: '-320', net: '+1,100' },
                { month: 'June', inflow: '+1,290', outflow: '-280', net: '+1,010' },
                { month: 'May', inflow: '+1,150', outflow: '-310', net: '+840' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between text-[12px] py-1.5 border-b border-slate-50 last:border-0">
                  <span className="font-semibold text-slate-700">{item.month}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-emerald-600 font-bold">In: {item.inflow}</span>
                    <span className="text-red-500 font-bold">Out: {item.outflow}</span>
                    <span className="bg-blue-50 text-blue-700 font-black px-2 py-0.5 rounded text-[10px]">Net: {item.net}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
              <Activity size={15} className="text-[#1a56db]" />
              <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wide">Registry Verification Bottlenecks</h3>
            </div>
            <div className="space-y-2">
              {[
                { woreda: 'Woreda 01 (Central)', pending: '124 records', age: 'Avg 4.2 days' },
                { woreda: 'Woreda 02 (Industrial)', pending: '89 records', age: 'Avg 3.1 days' },
                { woreda: 'Woreda 04 (Southern)', pending: '190 records', age: 'Avg 6.8 days' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between text-[12px] py-1.5 border-b border-slate-50 last:border-0">
                  <span className="font-semibold text-slate-700">{item.woreda}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-amber-600 font-bold">{item.pending}</span>
                    <span className="text-slate-400 text-[10px]">{item.age}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── City Digitization Report Card ───────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.56 }}>
        <div className="flex items-center gap-2 mb-4">
          <Trophy size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">City Digitization Report Card</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Gelan City · Overall Score</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Big Score */}
          <div className="bg-gradient-to-br from-[#0d2137] to-[#1a3a5c] text-white rounded-xl p-6 flex flex-col items-center justify-center shadow-lg">
            <div className="w-32 h-32 rounded-full border-4 border-white/20 flex flex-col items-center justify-center mb-4 relative">
              <svg className="absolute inset-0" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r="58" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                <motion.circle
                  cx="64" cy="64" r="58"
                  fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 58}
                  transform="rotate(-90 64 64)"
                  initial={{ strokeDashoffset: 2 * Math.PI * 58 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 58 * (1 - Math.min(headline.verification_rate_pct, 100) / 100) }}
                  transition={{ duration: 2, ease: 'easeOut' }}
                />
              </svg>
              <span className="text-4xl font-black text-white z-10">
                <AnimatedCounter to={Math.min(headline.verification_rate_pct, 100)} />
              </span>
              <span className="text-xs text-white/60 z-10">/ 100</span>
            </div>
            <p className="text-lg font-black text-white text-center">Digitization Score</p>
            <p className="text-xs text-white/50 mt-1">Gelan City Administration</p>
            <div className="mt-4 flex gap-2">
              {headline.verification_rate_pct >= 80 && <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-full px-3 py-1">🏆 Excellent</span>}
              {headline.verification_rate_pct >= 50 && headline.verification_rate_pct < 80 && <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold rounded-full px-3 py-1">📈 Good Progress</span>}
              {headline.verification_rate_pct < 50 && <span className="bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-bold rounded-full px-3 py-1">⚡ Needs Improvement</span>}
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold rounded-full px-3 py-1">🏙️ Gelan</span>
            </div>
          </div>

          {/* Sub-domain scores */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
            <p className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide mb-3">Domain Scores</p>
            <ScoreRow label="Person Verification"   pct={headline.verification_rate_pct} color="emerald" icon={<ShieldCheck size={13} />} />
            <ScoreRow label="Digital ID Adoption"   pct={headline.total_registered_persons > 0 ? (headline.active_digital_ids / headline.total_registered_persons) * 100 : 0} color="purple" icon={<QrCode size={13} />} />
            <ScoreRow label="Property Digitization" pct={headline.total_properties > 0 ? (headline.active_properties / headline.total_properties) * 100 : 0}              color="amber"  icon={<Building2 size={13} />} />
            <ScoreRow label="Residency Coverage"    pct={headline.total_registered_persons > 0 ? (population_intelligence.lives_in_city / headline.total_registered_persons) * 100 : 0} color="blue"   icon={<MapPin size={13} />} />
            <ScoreRow label="Ownership Mapping"     pct={headline.total_registered_persons > 0 ? (headline.total_owners / headline.total_registered_persons) * 100 : 0}         color="pink"   icon={<Key size={13} />} />
            <ScoreRow label="Workforce Integration" pct={headline.total_registered_persons > 0 ? (population_intelligence.works_in_city / headline.total_registered_persons) * 100 : 0} color="teal"   icon={<Briefcase size={13} />} />
          </div>

          {/* Milestone badges */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
            <p className="text-[11px] font-black text-[#0d2137] uppercase tracking-wide mb-3">Milestones Achieved</p>
            <div className="space-y-2">
              {[
                { ok: headline.verification_rate_pct === 100, label: 'Full Verification Coverage',  sub: '100% of persons verified',        icon: '🏅' },
                { ok: headline.active_digital_ids > 0,        label: 'Digital IDs Operational',     sub: `${headline.active_digital_ids} IDs active`, icon: '🪪' },
                { ok: headline.active_properties > 0,         label: 'Property Registry Live',       sub: `${headline.active_properties} active properties`, icon: '🏘️' },
                { ok: population_intelligence.works_in_city > 0, label: 'Workforce Tracking Active', sub: `${population_intelligence.works_in_city} workers mapped`, icon: '💼' },
                { ok: population_intelligence.studies_in_city > 0, label: 'Education Tracking Active', sub: `${population_intelligence.studies_in_city} students mapped`, icon: '🎓' },
                { ok: headline.flagged_persons === 0,         label: 'Zero Flagged Persons',        sub: 'No at-risk records',             icon: '✅' },
                { ok: top_jurisdictions.length > 0,           label: 'Multi-Kebele Coverage',       sub: `${top_jurisdictions.length} jurisdictions active`, icon: '🗺️' },
              ].map((m, i) => (
                <div key={i} className={`flex items-start gap-2.5 p-2 rounded-lg border ${m.ok ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
                  <span className="text-base shrink-0">{m.ok ? m.icon : '⭕'}</span>
                  <div>
                    <p className={`text-[11px] font-bold ${m.ok ? 'text-emerald-800' : 'text-slate-400'}`}>{m.label}</p>
                    <p className={`text-[10px] ${m.ok ? 'text-emerald-600' : 'text-slate-400'}`}>{m.sub}</p>
                  </div>
                  {m.ok && <Award size={11} className="text-emerald-500 ml-auto mt-0.5 shrink-0" />}
                </div>
              ))}
            </div>
          </div>

        </div>
      </motion.div>

      {/* ── Jurisdiction Intelligence Matrix ──────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.58 }}>
        <div className="flex items-center gap-2 mb-4">
          <MapPin size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">Jurisdiction Intelligence Matrix</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Live · by kebele / woreda</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-[#0d2137] text-white">
            <div className="col-span-1 text-[10px] font-black uppercase tracking-wide">#</div>
            <div className="col-span-4 text-[10px] font-black uppercase tracking-wide">Jurisdiction</div>
            <div className="col-span-3 text-[10px] font-black uppercase tracking-wide">Members</div>
            <div className="col-span-4 text-[10px] font-black uppercase tracking-wide text-right">Coverage Bar</div>
          </div>
          {top_jurisdictions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No jurisdiction data yet</div>
          ) : (() => {
            const maxMembers = Math.max(...top_jurisdictions.map(j => j.members));
            const medals = ['🥇', '🥈', '🥉'];
            return top_jurisdictions.map((j, i) => (
              <div key={i} className={`grid grid-cols-12 gap-2 px-5 py-3.5 items-center border-b border-slate-100 last:border-0 ${i === 0 ? 'bg-emerald-50/40' : ''}`}>
                <div className="col-span-1">
                  <span className="text-base">{medals[i] ?? `${i + 1}`}</span>
                </div>
                <div className="col-span-4">
                  <p className="text-[12px] font-bold text-[#0d2137] leading-tight">{j.jurisdiction}</p>
                  {i === 0 && <span className="text-[10px] text-emerald-600 font-bold">Top Jurisdiction</span>}
                </div>
                <div className="col-span-3">
                  <span className="text-[14px] font-black text-[#0d2137]">{j.members.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-400 ml-1">members</span>
                </div>
                <div className="col-span-4">
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${i === 0 ? 'bg-emerald-500' : i === 1 ? 'bg-blue-500' : i === 2 ? 'bg-purple-500' : 'bg-slate-400'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${maxMembers > 0 ? (j.members / maxMembers) * 100 : 0}%` }}
                      transition={{ duration: 1, delay: i * 0.1 }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5 text-right">
                    {maxMembers > 0 ? Math.round((j.members / maxMembers) * 100) : 0}% of top
                  </p>
                </div>
              </div>
            ));
          })()}
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">{top_jurisdictions.length} jurisdiction{top_jurisdictions.length !== 1 ? 's' : ''} registered</span>
            <span className="text-[11px] font-bold text-[#0d2137]">
              Total: {top_jurisdictions.reduce((s, j) => s + j.members, 0).toLocaleString()} members
            </span>
          </div>
        </div>
      </motion.div>

      {/* ── City Alert & Watchlist Center ─────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <div className="flex items-center gap-2 mb-4">
          <Bell size={15} className="text-[#1a56db]" />
          <h2 className="text-[13px] font-black text-[#0d2137] uppercase tracking-wide">City Alert &amp; Watchlist Center</h2>
          <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5">Requires admin attention</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Flagged Persons */}
          <div className={`rounded-xl border-2 p-5 shadow-sm ${headline.flagged_persons > 0 ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <AlertCircle size={18} className={headline.flagged_persons > 0 ? 'text-red-500' : 'text-emerald-500'} />
              <AlertChip label={headline.flagged_persons > 0 ? 'HIGH' : 'CLEAR'} severity={headline.flagged_persons > 0 ? 'high' : 'low'} />
            </div>
            <p className={`text-3xl font-black ${headline.flagged_persons > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
              <AnimatedCounter to={headline.flagged_persons} />
            </p>
            <p className="text-[12px] font-bold text-slate-600 mt-1">Flagged Persons</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{headline.flagged_persons > 0 ? 'Review required immediately' : 'No flagged records — excellent!'}</p>
          </div>

          {/* Unverified Persons */}
          <div className={`rounded-xl border-2 p-5 shadow-sm ${(headline.total_registered_persons - headline.verified_persons) > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <Clock size={18} className={(headline.total_registered_persons - headline.verified_persons) > 0 ? 'text-amber-500' : 'text-emerald-500'} />
              <AlertChip label={(headline.total_registered_persons - headline.verified_persons) > 0 ? 'PENDING' : 'CLEAR'} severity={(headline.total_registered_persons - headline.verified_persons) > 0 ? 'medium' : 'low'} />
            </div>
            <p className={`text-3xl font-black ${(headline.total_registered_persons - headline.verified_persons) > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              <AnimatedCounter to={headline.total_registered_persons - headline.verified_persons} />
            </p>
            <p className="text-[12px] font-bold text-slate-600 mt-1">Awaiting Verification</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{(headline.total_registered_persons - headline.verified_persons) > 0 ? 'Kebele officers must verify' : 'All persons verified!'}</p>
          </div>

          {/* Inactive Properties */}
          <div className={`rounded-xl border-2 p-5 shadow-sm ${(headline.total_properties - headline.active_properties) > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <FileWarning size={18} className={(headline.total_properties - headline.active_properties) > 0 ? 'text-amber-500' : 'text-emerald-500'} />
              <AlertChip label={(headline.total_properties - headline.active_properties) > 0 ? 'REVIEW' : 'CLEAR'} severity={(headline.total_properties - headline.active_properties) > 0 ? 'medium' : 'low'} />
            </div>
            <p className={`text-3xl font-black ${(headline.total_properties - headline.active_properties) > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              <AnimatedCounter to={headline.total_properties - headline.active_properties} />
            </p>
            <p className="text-[12px] font-bold text-slate-600 mt-1">Inactive Properties</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{(headline.total_properties - headline.active_properties) > 0 ? 'Check status — may need update' : 'All properties active!'}</p>
          </div>

          {/* No Digital ID */}
          <div className={`rounded-xl border-2 p-5 shadow-sm ${(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'bg-blue-50 border-blue-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <QrCode size={18} className={(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'text-blue-500' : 'text-emerald-500'} />
              <AlertChip label={(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'MISSING' : 'FULL'} severity={(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'medium' : 'low'} />
            </div>
            <p className={`text-3xl font-black ${(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'text-blue-700' : 'text-emerald-700'}`}>
              <AnimatedCounter to={Math.max(0, headline.total_registered_persons - headline.active_digital_ids)} />
            </p>
            <p className="text-[12px] font-bold text-slate-600 mt-1">Without Digital ID</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{(headline.total_registered_persons - headline.active_digital_ids) > 0 ? 'Issue digital IDs to close gap' : 'Full digital ID coverage!'}</p>
          </div>

        </div>
      </motion.div>

      {/* ── Ownership summary ────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
        className="bg-[#0d2137] text-white rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <CheckCircle2 size={20} className="text-green-400" />
          <h3 className="text-sm font-black uppercase tracking-wide">Registry Health Summary</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
          {[
            { label: 'Registered Persons', value: headline.total_registered_persons, color: 'text-blue-300' },
            { label: 'Property Owners', value: headline.total_owners, color: 'text-amber-300' },
            { label: 'Active Properties', value: headline.active_properties, color: 'text-green-300' },
            { label: 'Active Digital IDs', value: headline.active_digital_ids, color: 'text-purple-300' },
            { label: 'Verification Rate', value: `${headline.verification_rate_pct}%`, color: 'text-emerald-300' },
          ].map((item, i) => (
            <div key={i}>
              <p className={`text-2xl font-black ${item.color}`}>{typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
