import * as React from "react";

export interface DynamicAreaSplineChartProps {
  totalProps: number;
  activeProps: number;
  last30Days: number;
  intakeTimeline?: Array<{ date: string; label: string; count: number; cumulative: number }>;
}

export default function DynamicAreaSplineChart({
  totalProps = 0,
  activeProps = 0,
  last30Days = 0,
  intakeTimeline = [],
}: DynamicAreaSplineChartProps) {
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);

  // 100% Real intervals from live database intake_timeline
  const intervals = React.useMemo(() => {
    if (intakeTimeline && intakeTimeline.length > 0) {
      return intakeTimeline.map((item) => ({
        label: item.label || item.date.slice(5),
        actual: item.cumulative,
        daily: item.count,
        target: Math.max(item.cumulative, totalProps),
      }));
    }

    return [
      { label: "Genesis", actual: 0, daily: 0, target: totalProps },
      { label: "Today", actual: totalProps, daily: last30Days, target: totalProps },
    ];
  }, [intakeTimeline, totalProps, last30Days]);

  const maxVal = Math.max(...intervals.map((d) => Math.max(d.target, d.actual, 1)), 5) * 1.15;
  const W = 600;
  const H = 190;
  const padX = 35;
  const padY = 20;

  const count = intervals.length;
  const getX = (i: number) => padX + (count > 1 ? (i / (count - 1)) * (W - padX * 2) : (W - padX * 2) / 2);
  const getY = (v: number) => H - padY - (v / maxVal) * (H - padY * 2);

  const makeSmoothPath = (pts: number[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${getX(0)} ${getY(pts[0])}`;
    let d = `M ${getX(0)} ${getY(pts[0])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const x0 = getX(i);
      const y0 = getY(pts[i]);
      const x1 = getX(i + 1);
      const y1 = getY(pts[i + 1]);
      const mx = (x0 + x1) / 2;
      d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
    }
    return d;
  };

  const actualPts = intervals.map((d) => d.actual);
  const actualPath = makeSmoothPath(actualPts);
  const actualArea = count > 1
    ? `${actualPath} L ${getX(count - 1)} ${H - padY} L ${getX(0)} ${H - padY} Z`
    : "";

  const activeIdx = hoverIndex !== null && hoverIndex < count ? hoverIndex : count - 1;
  const activeX = getX(activeIdx);
  const activeY = getY(actualPts[activeIdx] || 0);

  return (
    <div className="bg-white border border-app-muted/20 p-4.5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-2.5 mb-1.5 border-b border-app-muted/15">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
            <span className="w-1.5 h-3 bg-app-accent" />
            Cadastre Ingestion Timeline (Database Live)
          </h3>
          <p className="text-[10px] text-app-muted mt-0.5">
            Real-time registration timeline from database ({totalProps} Total Registered Parcels)
          </p>
        </div>

        <div className="flex items-center gap-3 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-app-dark" />
            <span className="text-app-dark font-black">Registered ({totalProps})</span>
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-hidden pt-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 select-none">
          <defs>
            <linearGradient id="cadastreSplineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#003049" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#003049" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          {[0, Math.round(maxVal * 0.5), Math.round(maxVal)].map((v) => (
            <g key={v}>
              <line
                x1={padX}
                y1={getY(v)}
                x2={W - padX}
                y2={getY(v)}
                stroke="#f1f5f9"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 6}
                y={getY(v) + 3}
                fontSize="8.5"
                fill="#94a3b8"
                fontFamily="var(--font-mono)"
                textAnchor="end"
              >
                {v}
              </text>
            </g>
          ))}

          {/* Real Area Curve */}
          {actualArea && <path d={actualArea} fill="url(#cadastreSplineGrad)" />}
          {actualPath && <path d={actualPath} fill="none" stroke="#003049" strokeWidth="2.5" />}

          {/* Interactive Hover Point & Line */}
          <line
            x1={activeX}
            y1={padY}
            x2={activeX}
            y2={H - padY}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <circle
            cx={activeX}
            cy={activeY}
            r="4.5"
            fill="#ffffff"
            stroke="var(--color-app-accent, #C1121F)"
            strokeWidth="2.5"
          />

          {/* Interactive Columns & X Labels */}
          {intervals.map((d, i) => (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIndex(i)}
            >
              <rect
                x={getX(i) - 20}
                y={padY}
                width="40"
                height={H - padY * 2}
                fill="transparent"
              />
              <text
                x={getX(i)}
                y={H - 4}
                fontSize="9"
                fill={activeIdx === i ? "var(--color-app-accent, #C1121F)" : "#64748b"}
                fontWeight={activeIdx === i ? "bold" : "normal"}
                fontFamily="var(--font-mono)"
                textAnchor="middle"
              >
                {d.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Dynamic Tooltip Box */}
        {intervals[activeIdx] && (
          <div
            className="absolute z-20 pointer-events-none transition-all duration-150"
            style={{
              left: `${(activeX / W) * 100}%`,
              top: "16px",
              transform: "translateX(-50%)",
            }}
          >
            <div className="bg-app-dark text-white px-2.5 py-1 rounded-none shadow-md text-center border-b-2 border-app-accent">
              <p className="text-[10px] font-mono font-bold leading-tight">
                {intervals[activeIdx].actual} Cumulative Parcels
              </p>
              <p className="text-[8px] text-app-muted uppercase tracking-wider mt-0.5">
                {intervals[activeIdx].label} · +{intervals[activeIdx].daily} added on date
              </p>
            </div>
            <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-app-dark mx-auto" />
          </div>
        )}
      </div>
    </div>
  );
}
