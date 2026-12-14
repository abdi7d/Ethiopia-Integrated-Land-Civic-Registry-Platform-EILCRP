/**
 * RoadStatsStrip — dynamic stat cards for Roads Management.
 * Type breakdown is driven by admin-defined RoadTypeDefinitions,
 * not hardcoded values.
 */
import * as React from "react";
import { motion } from "framer-motion";
import { Route, Building2, CheckCircle2, MinusCircle, TrendingUp, Layers } from "lucide-react";
import type { RoadTypeDefinition } from "../../../../api/roadTypes";

function useCountUp(target: number, duration = 1000): number {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    if (target === 0) { setCount(0); return; }
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

export interface RoadStats {
  total: number;
  total_km: number;
  type_counts: Record<string, number>; // dynamic: { [typeCode]: count }
  blocks_served: number;
  active_count: number;
  inactive_count: number;
}

interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  borderColor: string;
  delay?: number;
  pill?: { label: string; color: string; bg: string };
}

function StatCard({ label, value, suffix = "", icon: Icon, color, bgColor, borderColor, delay = 0, pill }: StatCardProps) {
  const animated = useCountUp(value, 1200);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="flex-1 min-w-[140px] relative overflow-hidden border"
      style={{ borderColor, background: bgColor }}
    >
      <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: color }} />
      <div className="px-4 py-3.5 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${color}18`, border: `1.5px solid ${color}30` }}>
          <Icon size={16} style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{label}</p>
          <p className="text-[22px] font-black leading-none" style={{ color }}>
            {animated}
            {suffix && <span className="text-[13px] font-bold ml-0.5 opacity-70">{suffix}</span>}
          </p>
          {pill && (
            <span className="inline-block mt-1.5 text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide" style={{ color: pill.color, background: pill.bg }}>
              {pill.label}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TypeBreakdownBar({ stats, roadTypes }: { stats: RoadStats; roadTypes: RoadTypeDefinition[] }) {
  const total = stats.total || 1;
  // Only show types that exist in the current road set, ordered by sort_order
  const segments = roadTypes
    .filter(t => (stats.type_counts[t.code] ?? 0) > 0)
    .map(t => ({
      label: t.label,
      value: stats.type_counts[t.code] ?? 0,
      color: t.color ?? '#94a3b8',
    }));

  if (segments.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.3 }}
      className="flex-1 min-w-[200px] border border-slate-200 bg-white overflow-hidden relative"
    >
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-yellow-400" />
      <div className="px-4 py-3.5">
        <div className="flex items-center gap-2 mb-3">
          <Layers size={14} className="text-slate-400" />
          <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Type Breakdown</p>
        </div>
        <div className="flex h-2.5 rounded-full overflow-hidden gap-px mb-3">
          {segments.map((seg) => (
            <motion.div
              key={seg.label}
              initial={{ flex: 0 }}
              animate={{ flex: seg.value / total }}
              transition={{ duration: 0.8, delay: 0.4 }}
              style={{ background: seg.color, minWidth: seg.value > 0 ? 2 : 0 }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: seg.color }} />
              <span className="text-[10.5px] text-slate-600">{seg.label}</span>
              <span className="text-[10.5px] font-bold ml-auto" style={{ color: seg.color }}>{seg.value}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

interface RoadStatsStripProps {
  stats: RoadStats | null | undefined;
  isLoading?: boolean;
  roadTypes?: RoadTypeDefinition[];
}

export default function RoadStatsStrip({ stats, isLoading, roadTypes = [] }: RoadStatsStripProps) {
  const s: RoadStats = stats ?? {
    total: 0, total_km: 0, type_counts: {}, blocks_served: 0, active_count: 0, inactive_count: 0,
  };

  if (isLoading) {
    return (
      <div className="flex gap-3 flex-wrap">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex-1 min-w-[140px] h-[88px] bg-slate-100 animate-pulse border border-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-3 flex-wrap">
      <StatCard label="Total Roads" value={s.total} icon={Route} color="#1a56db" bgColor="#eef3fb" borderColor="#c5d6f0" delay={0} pill={{ label: "All Tiers", color: "#1a56db", bg: "#dce9f8" }} />
      <StatCard label="Network Length" value={Math.round(s.total_km || 0)} suffix="km" icon={TrendingUp} color="#0d9488" bgColor="#f0fdfa" borderColor="#99f6e4" delay={0.05} pill={{ label: "Total Distance", color: "#0d9488", bg: "#ccfbf1" }} />
      <StatCard label="Blocks Served" value={s.blocks_served} icon={Building2} color="#7c3aed" bgColor="#f5f3ff" borderColor="#ddd6fe" delay={0.1} pill={{ label: "Connected", color: "#7c3aed", bg: "#ede9fe" }} />
      <StatCard label="Active" value={s.active_count} icon={CheckCircle2} color="#16a34a" bgColor="#f0fdf4" borderColor="#86efac" delay={0.15} pill={{ label: "In Service", color: "#16a34a", bg: "#dcfce7" }} />
      <StatCard label="Inactive" value={s.inactive_count} icon={MinusCircle} color="#94a3b8" bgColor="#f8fafc" borderColor="#e2e8f0" delay={0.2} />
      {roadTypes.length > 0 && <TypeBreakdownBar stats={s} roadTypes={roadTypes} />}
    </div>
  );
}
