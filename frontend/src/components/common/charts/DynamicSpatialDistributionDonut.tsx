import * as React from "react";

export interface CategoryStatItem {
  code: string;
  name: string;
  total: number;
}

export interface DynamicSpatialDistributionDonutProps {
  categories: CategoryStatItem[];
  totalProps: number;
  activeProps: number;
}

export default function DynamicSpatialDistributionDonut({
  categories = [],
  totalProps = 0,
  activeProps = 0,
}: DynamicSpatialDistributionDonutProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  // Palette connected to CSS tokens & harmonious accents
  const colors = [
    "#003049",
    "#669BBC",
    "#C1121F",
    "#2A6F97",
    "#059669",
    "#780000",
  ];

  // Process strictly real categories from database
  const processedData = React.useMemo(() => {
    if (!categories || categories.length === 0) {
      return [];
    }
    return categories.map((cat, i) => {
      const pct = totalProps > 0 ? Math.round((cat.total / totalProps) * 100) : 0;
      return {
        name: cat.name || cat.code,
        total: cat.total,
        pct,
        color: colors[i % colors.length],
      };
    });
  }, [categories, totalProps]);

  // Compute SVG Donut paths
  const radius = 60;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = processedData.map((item) => {
    const strokeDash = (item.pct / 100) * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += strokeDash;
    return {
      ...item,
      strokeDasharray: `${Math.max(strokeDash, 0.1)} ${circumference - strokeDash}`,
      strokeDashoffset: -offset,
    };
  });

  const activeItem = hoveredIdx !== null ? processedData[hoveredIdx] : null;

  return (
    <div className="bg-white border border-app-muted/20 p-4.5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-2.5 mb-1.5 border-b border-app-muted/15">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
            <span className="w-1.5 h-3 bg-app-accent" />
            Land Classification &amp; Zoning Breakdown (Live)
          </h3>
          <p className="text-[10px] text-app-muted mt-0.5">
            Real category weights recorded in database
          </p>
        </div>

        <span className="text-[9.5px] font-mono font-bold text-app-muted uppercase">
          {processedData.length} Live Categories
        </span>
      </div>

      {processedData.length === 0 ? (
        <div className="py-12 text-center text-app-muted font-medium text-[11px]">
          No property categories registered in the database yet.
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 py-2 select-none">
          {/* SVG Donut Chart */}
          <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
              {/* Background Circle */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke="#f1f5f9"
                strokeWidth={strokeWidth}
              />
              {/* Real Donut Segments */}
              {segments.map((seg, i) => (
                <circle
                  key={i}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={hoveredIdx === i ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              ))}
            </svg>

            {/* Central Real Statistics Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[18px] font-mono font-black text-app-dark leading-none">
                {activeItem ? `${activeItem.pct}%` : `${totalProps}`}
              </span>
              <span className="text-[8px] font-black uppercase tracking-widest text-app-muted mt-0.5 truncate max-w-[70px]">
                {activeItem ? activeItem.name : "Parcels"}
              </span>
            </div>
          </div>

          {/* Dynamic Real Category List */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {processedData.slice(0, 4).map((item, idx) => (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between p-1.5 text-[11px] transition-colors cursor-pointer border ${
                  hoveredIdx === idx
                    ? "bg-slate-50 border-app-accent"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-bold text-app-dark truncate">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 font-mono shrink-0 ml-2">
                  <span className="font-black text-app-dark">{item.total}</span>
                  <span className="text-app-muted text-[9.5px]">({item.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
        <span className="text-app-muted font-medium">Cadastral Health:</span>
        <span className="font-mono font-bold text-app-success">{activeProps} Active Parcels</span>
      </div>
    </div>
  );
}
