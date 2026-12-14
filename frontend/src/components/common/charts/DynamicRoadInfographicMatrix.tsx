import * as React from "react";
import { Route, Navigation, Layers, Compass, Milestone, ShieldCheck, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface RoadMatrixProps {
  totalRoads?: number;
  byType?: Record<string, number>;
  matrix?: Array<{ type: string; total: number }>;
}

export default function DynamicRoadInfographicMatrix({
  totalRoads = 0,
  byType = {},
  matrix = [],
}: RoadMatrixProps) {
  const [activePin, setActivePin] = React.useState<number | null>(0);

  const colors = [
    "var(--color-app-dark, #003049)",
    "var(--color-app-accent, #C1121F)",
    "#0284c7",
    "#64748b",
    "#059669",
    "#d97706",
  ];

  // Map strictly real road classifications from database
  const roadTypes = React.useMemo(() => {
    if (matrix && matrix.length > 0) {
      return matrix.map((item, idx) => {
        const count = item.total;
        const pct = totalRoads > 0 ? Math.round((count / totalRoads) * 100) : 0;
        return {
          id: idx,
          code: item.type.toUpperCase(),
          title: item.type.charAt(0).toUpperCase() + item.type.slice(1) + " Corridors",
          count,
          pct,
          description: `Classified ${item.type} roadway network in Gelan`,
          color: colors[idx % colors.length],
          x: 40 + idx * 75,
          y: 70 + (idx % 2 === 0 ? -25 : 30),
        };
      });
    }

    const rawKeys = Object.keys(byType);
    if (rawKeys.length > 0) {
      return rawKeys.map((key, idx) => {
        const count = byType[key] || 0;
        const pct = totalRoads > 0 ? Math.round((count / totalRoads) * 100) : 0;
        return {
          id: idx,
          code: key.toUpperCase(),
          title: key.charAt(0).toUpperCase() + key.slice(1) + " Roadways",
          count,
          pct,
          description: `Classified ${key} network in municipality`,
          color: colors[idx % colors.length],
          x: 40 + idx * 75,
          y: 70 + (idx % 2 === 0 ? -25 : 30),
        };
      });
    }

    return [];
  }, [matrix, byType, totalRoads, colors]);

  const selectedItem = activePin !== null && activePin < roadTypes.length ? roadTypes[activePin] : roadTypes[0];

  return (
    <div className="bg-white border border-app-muted/20 p-5 rounded-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-app-muted/15">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
            <span className="w-1.5 h-3 bg-app-accent" />
            Road Infrastructure &amp; Street Network Roadmap (Live Database)
          </h3>
          <p className="text-[10px] text-app-muted mt-0.5">
            Spatial road classification and network distribution recorded in database
          </p>
        </div>

        <Link
          to="/la/dashboard/roads"
          className="text-[10.5px] font-bold text-app-accent hover:underline flex items-center gap-1 uppercase tracking-wider"
        >
          Manage Roads ({totalRoads}) <ArrowRight size={11} />
        </Link>
      </div>

      {roadTypes.length === 0 ? (
        <div className="py-12 text-center text-app-muted font-medium text-[11px]">
          No transport corridors or road classifications registered in the database yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left Side: Winding Curving Road Perspective SVG */}
          <div className="lg:col-span-7 relative h-56 flex items-center justify-center select-none bg-slate-50/60 border border-slate-100 p-2">
            <svg viewBox="0 0 340 160" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="road-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
              </defs>

              {/* Asphalt Road Body */}
              <path
                d="M -10,35 C 50,35 70,125 150,110 C 220,95 240,40 350,115 L 350,145 C 240,70 220,125 150,140 C 70,155 50,65 -10,65 Z"
                fill="url(#road-grad)"
                stroke="#334155"
                strokeWidth="1.5"
              />

              {/* Center Divider */}
              <path
                d="M -10,50 C 50,50 70,140 150,125 C 220,110 240,55 350,130"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
                opacity="0.9"
              />

              {/* Interactive Pin Markers */}
              {roadTypes.map((rt, idx) => {
                const isSelected = activePin === idx;
                return (
                  <g
                    key={rt.id}
                    transform={`translate(${rt.x}, ${rt.y})`}
                    className="cursor-pointer transition-transform duration-200"
                    onClick={() => setActivePin(idx)}
                    onMouseEnter={() => setActivePin(idx)}
                  >
                    <ellipse cx="0" cy="18" rx="7" ry="2.5" fill="#000000" opacity="0.25" />
                    <path
                      d="M 0,0 C -7,-7 -11,-15 -11,-21 C -11,-27 -6,-32 0,-32 C 6,-32 11,-27 11,-21 C 11,-15 7,-7 0,0 Z"
                      fill={isSelected ? "var(--color-app-accent, #C1121F)" : rt.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="transition-all duration-200"
                    />
                    <circle cx="0" cy="-21" r="3.5" fill="#ffffff" />
                    <text
                      x="0"
                      y="10"
                      fontSize="8.5"
                      fontFamily="var(--font-mono)"
                      fontWeight="bold"
                      fill="#475569"
                      textAnchor="middle"
                    >
                      0{idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Floating Callout Tooltip */}
            {selectedItem && (
              <div
                className="absolute z-20 pointer-events-none transition-all duration-200"
                style={{
                  left: `${(selectedItem.x / 340) * 100}%`,
                  top: `${(selectedItem.y / 160) * 100 - 32}%`,
                  transform: "translateX(-50%)",
                }}
              >
                <div className="bg-white border border-app-muted/30 shadow-md px-3 py-1.5 rounded-none text-center min-w-[120px]">
                  <p className="text-[9px] font-black uppercase tracking-wider text-app-muted">
                    {selectedItem.code}
                  </p>
                  <p className="text-[11px] font-mono font-black text-app-dark">
                    {selectedItem.count} Registered ({selectedItem.pct}%)
                  </p>
                </div>
                <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-white mx-auto" />
              </div>
            )}
          </div>

          {/* Right Side: Real Milestone Cards */}
          <div className="lg:col-span-5 space-y-2">
            {roadTypes.map((item, idx) => {
              const isSelected = activePin === idx;
              return (
                <div
                  key={item.id}
                  onClick={() => setActivePin(idx)}
                  onMouseEnter={() => setActivePin(idx)}
                  className={`flex items-center justify-between p-2.5 border transition-all cursor-pointer rounded-none ${
                    isSelected
                      ? "bg-slate-50 border-app-accent shadow-xs"
                      : "bg-white border-app-muted/20 hover:border-app-muted hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 shrink-0 flex items-center justify-center font-mono font-black text-[11px] text-white rounded-none shadow-xs"
                      style={{ backgroundColor: item.color }}
                    >
                      0{idx + 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[11.5px] font-bold text-app-dark truncate">
                          {item.title}
                        </p>
                        <span className="text-[8.5px] font-mono font-bold uppercase px-1 py-0.2 bg-slate-100 text-app-muted border border-slate-200">
                          {item.code}
                        </span>
                      </div>
                      <p className="text-[9.5px] text-app-muted truncate mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono ml-2">
                    <span className="text-[13px] font-black text-app-dark">{item.count}</span>
                    <p className="text-[9px] text-app-muted">{item.pct}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Info Stat */}
      <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px]">
        <div className="flex items-center gap-2 text-app-muted">
          <Route size={13} className="text-app-accent" />
          <span>Total Municipal Street Infrastructure:</span>
        </div>
        <span className="font-mono font-bold text-app-dark">
          {totalRoads} Designated Transport Corridors Synchronized
        </span>
      </div>
    </div>
  );
}
