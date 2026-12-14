import * as React from "react";

export interface SpatialJurisdictionItem {
  id: number;
  name: string;
  code: string;
  type?: string;
  terminals_count?: number;
  properties_count: number;
}

export interface JurisdictionMapProps {
  subCityName?: string;
  totalParcels: number;
  activeParcels: number;
  totalTerminals?: number;
  /** @deprecated use totalTerminals */
  totalBlocks?: number;
  woredaCount: number;
  kebeleCount: number;
  spatialList?: SpatialJurisdictionItem[];
}

// Extended polygon templates — 8 zones arranged to fill a wider viewport
const POLYGON_TEMPLATES = [
  {
    id: "sec-01",
    path: "M 60,40  L 160,28  L 185,100 L 130,130 L 50,110 Z",
    labelX: 115, labelY: 78,
    color: "var(--color-app-dark, #003049)",
  },
  {
    id: "sec-02",
    path: "M 160,28 L 265,35  L 295,115 L 225,140 L 185,100 Z",
    labelX: 228, labelY: 85,
    color: "var(--color-app-accent, #C1121F)",
  },
  {
    id: "sec-03",
    path: "M 50,110 L 130,130 L 150,210 L 65,200 L 28,155 Z",
    labelX: 85,  labelY: 165,
    color: "#669BBC",
  },
  {
    id: "sec-04",
    path: "M 130,130 L 225,140 L 255,220 L 150,210 Z",
    labelX: 190, labelY: 178,
    color: "#0284c7",
  },
  {
    id: "sec-05",
    path: "M 265,35 L 380,50  L 395,130 L 295,115 Z",
    labelX: 335, labelY: 82,
    color: "#334155",
  },
  {
    id: "sec-06",
    path: "M 295,115 L 395,130 L 400,220 L 255,220 Z",
    labelX: 338, labelY: 170,
    color: "#64748b",
  },
  {
    id: "sec-07",
    path: "M 400,220 L 460,200 L 460,280 L 395,285 Z",
    labelX: 430, labelY: 248,
    color: "#94a3b8",
  },
  {
    id: "sec-08",
    path: "M 20,40  L 60,40  L 50,110 L 28,100 Z",
    labelX: 38,  labelY: 73,
    color: "#cbd5e1",
  },
];

export default function DynamicJurisdictionMap({
  subCityName = "Jurisdiction Territory",
  totalParcels = 0,
  activeParcels = 0,
  totalTerminals,
  totalBlocks = 0,
  woredaCount = 0,
  kebeleCount = 0,
  spatialList = [],
}: JurisdictionMapProps) {
  const terminalCount = totalTerminals ?? totalBlocks;
  const [hoveredZone, setHoveredZone] = React.useState<{
    id: string;
    name: string;
    code: string;
    parcels: number;
    terminals: number;
    color: string;
  } | null>(null);

  // Map real database jurisdictions to spatial polygons.
  const zones = React.useMemo(() => {
    const realCount = spatialList && spatialList.length > 0 ? spatialList.length : 4;
    const activeTemplates = POLYGON_TEMPLATES.slice(0, Math.min(realCount, POLYGON_TEMPLATES.length));

    return activeTemplates.map((template, idx) => {
      const j = spatialList[idx];
      if (j) {
        return {
          id: template.id,
          code: j.code || `W0${idx + 1}`,
          name: j.name,
          parcels: j.properties_count || 0,
          terminals: j.terminals_count || 0,
          path: template.path,
          color: template.color,
          labelX: template.labelX,
          labelY: template.labelY,
        };
      }
      const share = 1 / activeTemplates.length;
      return {
        id: template.id,
        code: `W0${idx + 1}`,
        name: `Jurisdiction 0${idx + 1}`,
        parcels: Math.round(totalParcels * share),
        terminals: Math.round(terminalCount * share),
        path: template.path,
        color: template.color,
        labelX: template.labelX,
        labelY: template.labelY,
      };
    });
  }, [spatialList, totalParcels, terminalCount]);

  const activePct =
    totalParcels > 0 ? Math.round((activeParcels / totalParcels) * 100) : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-none flex flex-col">
      {/* ── Header ── */}
      <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
            <span className="w-1.5 h-3 bg-app-accent shrink-0" />
            {subCityName} — Spatial Jurisdiction Map
          </h3>
          <p className="text-[10px] text-app-muted mt-0.5 font-mono">
            Live cadastral zone distribution · {woredaCount} Woredas · {kebeleCount} Kebeles
          </p>
        </div>
        <span className="text-[9px] font-mono font-bold text-app-accent uppercase px-2 py-0.5 bg-red-50 border border-app-accent/30 shrink-0">
          GIS · Live
        </span>
      </div>

      {/* ── Body: Map + Right-side Stats ── */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        {/* SVG Map (grows to fill) */}
        <div className="relative flex-1 flex items-center justify-center p-4 select-none bg-slate-50/30">
          <svg
            viewBox="0 0 490 310"
            className="w-full h-auto max-h-[340px] drop-shadow-sm overflow-visible"
            aria-label={`${subCityName} Spatial Jurisdiction Map`}
          >
            {/* Grid overlay */}
            {[0, 1, 2, 3, 4].map((i) => (
              <line
                key={`h${i}`}
                x1="10"
                y1={i * 60 + 10}
                x2="480"
                y2={i * 60 + 10}
                stroke="#f1f5f9"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <line
                key={`v${i}`}
                x1={i * 70 + 10}
                y1="10"
                x2={i * 70 + 10}
                y2="300"
                stroke="#f1f5f9"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
            ))}

            {/* Zone polygons */}
            {zones.map((zone) => {
              const isHovered = hoveredZone?.id === zone.id;
              const isLight =
                zone.color === "#cbd5e1" || zone.color === "#94a3b8";
              return (
                <g
                  key={zone.id}
                  className="cursor-pointer"
                  onMouseEnter={() =>
                    setHoveredZone({
                      id: zone.id,
                      name: zone.name,
                      code: zone.code,
                      parcels: zone.parcels,
                      terminals: zone.terminals,
                      color: zone.color,
                    })
                  }
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  <path
                    d={zone.path}
                    fill={zone.color}
                    stroke="#ffffff"
                    strokeWidth={isHovered ? "3" : "1.5"}
                    opacity={isHovered ? 1 : 0.9}
                    style={{ transition: "opacity 0.15s, stroke-width 0.15s" }}
                  />
                  <text
                    x={zone.labelX}
                    y={zone.labelY}
                    fontSize="9.5"
                    fontWeight="bold"
                    fontFamily="var(--font-mono)"
                    fill={isLight ? "#1e293b" : "#ffffff"}
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    {zone.code}
                  </text>
                </g>
              );
            })}

            {/* Compass rose */}
            <g transform="translate(462, 30)" opacity="0.75">
              <circle cx="0" cy="0" r="13" fill="#fff" stroke="#cbd5e1" strokeWidth="1.2" />
              <path d="M 0,-10 L 4,0 L 0,3 L -4,0 Z" fill="var(--color-app-accent, #C1121F)" />
              <path d="M 0,10 L 4,0 L 0,-3 L -4,0 Z" fill="#64748b" />
              <text x="0" y="-14" fontSize="7.5" fontWeight="bold" fontFamily="var(--font-mono)" fill="#64748b" textAnchor="middle">N</text>
            </g>

            {/* Scale bar */}
            <g transform="translate(20, 290)" opacity="0.55">
              <line x1="0" y1="0" x2="50" y2="0" stroke="#64748b" strokeWidth="1.5" />
              <line x1="0" y1="-4" x2="0" y2="4" stroke="#64748b" strokeWidth="1.5" />
              <line x1="50" y1="-4" x2="50" y2="4" stroke="#64748b" strokeWidth="1.5" />
              <text x="25" y="-7" fontSize="7" fontFamily="var(--font-mono)" fill="#64748b" textAnchor="middle">1 km</text>
            </g>
          </svg>

          {/* Hover tooltip */}
          {hoveredZone && (
            <div className="absolute top-3 left-3 bg-app-dark/95 text-white px-3 py-2 text-[10px] rounded-none shadow-lg border-l-2 border-app-accent pointer-events-none z-10">
              <p className="font-black text-[11px]">{hoveredZone.name}</p>
              <p className="font-mono text-slate-300 mt-0.5">{hoveredZone.code}</p>
              <div className="mt-1.5 pt-1.5 border-t border-white/20 flex gap-3">
                <span className="font-mono">{hoveredZone.parcels.toLocaleString()} <span className="text-slate-400 font-normal">parcels</span></span>
                <span className="font-mono">{hoveredZone.terminals} <span className="text-slate-400 font-normal">terminals</span></span>
              </div>
            </div>
          )}
        </div>

        {/* ── Right Stats Panel ── */}
        <div className="md:w-52 shrink-0 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col divide-y divide-slate-100">
          {/* Big Parcel Number */}
          <div className="px-4 py-4">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider mb-1">Total Parcels</p>
            <p className="text-[30px] font-mono font-black text-app-dark leading-none tracking-tight">
              {totalParcels.toLocaleString()}
            </p>
            <p className="text-[9px] text-app-muted font-mono mt-0.5">{activeParcels.toLocaleString()} active · {activePct}%</p>
            {/* Progress bar */}
            <div className="mt-2 h-1 bg-slate-100 w-full">
              <div
                className="h-1 bg-app-dark"
                style={{ width: `${activePct}%`, transition: "width 0.6s ease" }}
              />
            </div>
          </div>

          {/* Terminal Units */}
          <div className="px-4 py-4">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider mb-1">Terminal Units</p>
            <p className="text-[26px] font-mono font-black text-app-accent leading-none">{terminalCount}</p>
            <p className="text-[9px] text-app-muted font-mono mt-0.5">{woredaCount} Woredas · {kebeleCount} Kebeles</p>
          </div>

          {/* Zone Legend */}
          <div className="px-4 py-3 flex-1">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider mb-2">Zone Legend</p>
            <div className="flex flex-col gap-1.5">
              {zones.slice(0, 6).map((z) => (
                <div key={z.id} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{ backgroundColor: z.color }}
                  />
                  <span className="text-[9px] font-mono text-app-dark truncate">{z.name}</span>
                </div>
              ))}
              {zones.length > 6 && (
                <p className="text-[8.5px] font-mono text-app-muted">+{zones.length - 6} more zones</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
