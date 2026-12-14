import * as React from "react";
import {
  MapPin, Building2, Users, Globe, CheckCircle2, MinusCircle,
  TrendingUp, RefreshCcw,
} from "lucide-react";
import type { Jurisdiction, JurisdictionStats } from "../../../../api/jurisdictions";
import { jurisdictionApi } from "../../../../api/jurisdictions";

// ── Animated count-up hook ────────────────────────────────────────────────────
function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    if (target === 0) { setValue(0); return; }
    let start = 0;
    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // Ease out quad
      const eased = 1 - (1 - progress) * (1 - progress);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return value;
}

function fmtPop(n: number | null | undefined): string {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  subtext?: string;
  color: string;
  bg: string;
  animateTarget?: number;
  loading?: boolean;
}

function StatCard({ icon: Icon, label, value, subtext, color, bg, animateTarget, loading }: StatCardProps) {
  const animated = useCountUp(animateTarget ?? 0);
  const display = loading ? "—" : (animateTarget !== undefined ? animated : value);

  return (
    <div
      className="group relative flex items-center gap-3 px-4 py-3 border border-white/60 bg-white/70 backdrop-blur-sm hover:bg-white/90 transition-all duration-200 hover:shadow-md hover:-translate-y-[1px] overflow-hidden"
      style={{ borderRadius: 2 }}
    >
      {/* Decorative gradient strip */}
      <div
        className="absolute left-0 top-0 bottom-0 w-0.5 group-hover:w-1 transition-all duration-300"
        style={{ background: color }}
      />
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: bg }}
      >
        {loading ? (
          <RefreshCcw size={14} className="animate-spin" style={{ color }} />
        ) : (
          <Icon size={14} style={{ color }} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-black text-[#0d2137] tabular-nums leading-none" style={{ letterSpacing: "-0.01em" }}>
          {display}
        </p>
        <p className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wide mt-0.5 truncate">{label}</p>
        {subtext && <p className="text-[9px] text-slate-400 mt-0.5 truncate">{subtext}</p>}
      </div>
    </div>
  );
}

interface Props {
  jurisdiction: Jurisdiction | null;
}

export default function JurisdictionStatsStrip({ jurisdiction }: Props) {
  const [stats, setStats] = React.useState<JurisdictionStats | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    if (!jurisdiction) { setStats(null); return; }
    setLoading(true);
    setError(false);
    jurisdictionApi.getStats(jurisdiction.id)
      .then((s) => { setStats(s); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [jurisdiction?.id]);

  // While no jurisdiction selected, show placeholder
  if (!jurisdiction) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-[62px] bg-slate-100 animate-pulse border border-slate-100" style={{ borderRadius: 2 }} />
        ))}
      </div>
    );
  }

  // Derived values  (fall back gracefully when stats API is unavailable)
  const totalChildren   = stats?.total_children ?? jurisdiction.children_count ?? 0;
  const totalDesc       = stats?.total_descendants ?? 0;
  const activeCount     = stats?.active_count ?? 0;
  const inactiveCount   = stats?.inactive_count ?? 0;
  const boundaryMapped  = stats?.boundary_mapped_count ?? (jurisdiction.boundary_geojson ? 1 : 0);
  const totalProperties = stats?.total_properties ?? 0;
  const totalTerminals  = stats?.total_terminals ?? 0;
  const totalPop        = stats?.total_population ?? jurisdiction.profile?.population ?? null;

  const cards: StatCardProps[] = [
    {
      icon: MapPin,
      label: "Direct Children",
      value: totalChildren,
      animateTarget: totalChildren,
      subtext: totalDesc > 0 ? `${totalDesc} total descendants` : undefined,
      color: "#1a56db",
      bg: "#eef3fb",
    },
    {
      icon: CheckCircle2,
      label: "Active Units",
      value: activeCount,
      animateTarget: activeCount,
      subtext: inactiveCount > 0 ? `${inactiveCount} inactive` : "All active",
      color: "#16a34a",
      bg: "#f0fdf4",
    },
    {
      icon: Globe,
      label: "Boundaries Mapped",
      value: boundaryMapped,
      animateTarget: boundaryMapped,
      subtext: totalChildren > 0 ? `of ${totalChildren} children` : undefined,
      color: "#0891b2",
      bg: "#ecfeff",
    },
    {
      icon: Building2,
      label: "Properties",
      value: totalProperties,
      animateTarget: totalProperties,
      subtext: totalTerminals > 0 ? `in ${totalTerminals} terminal units` : undefined,
      color: "#7c3aed",
      bg: "#faf5ff",
    },
    {
      icon: Users,
      label: "Population",
      value: fmtPop(totalPop),
      animateTarget: totalPop ?? undefined,
      color: "#d97706",
      bg: "#fffbeb",
    },
    {
      icon: TrendingUp,
      label: "Level",
      value: `L${jurisdiction.level}`,
      subtext: jurisdiction.type.replace(/_/g, " "),
      color: "#db2777",
      bg: "#fdf4ff",
    },
  ];

  return (
    <div className="space-y-1.5">
      {error && (
        <p className="text-[10px] text-amber-600 italic px-1">
          ⚠ Stats endpoint not available — showing local data only
        </p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} loading={loading} />
        ))}
      </div>
    </div>
  );
}
