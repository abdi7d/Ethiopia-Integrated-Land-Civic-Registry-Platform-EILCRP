import * as React from "react";

export interface BlockCoverageItem {
  id: number;
  name: string;
  code: string;
  properties_count: number;
  active_count?: number;
  pending_count?: number;
}

export interface DynamicBlockGroupedBarChartProps {
  blocks: BlockCoverageItem[];
}

export default function DynamicBlockGroupedBarChart({
  blocks = [],
}: DynamicBlockGroupedBarChartProps) {
  const [hoveredBar, setHoveredBar] = React.useState<string | null>(null);

  // Map real database block records
  const displayBlocks = React.useMemo(() => {
    return blocks.slice(0, 4).map((b) => {
      const total = b.properties_count || 0;
      const active = b.active_count ?? total;
      const pending = b.pending_count ?? 0;
      return {
        label: b.code || b.name,
        total,
        active,
        pending,
      };
    });
  }, [blocks]);

  const maxVal = Math.max(...displayBlocks.map((d) => d.total), 1);

  return (
    <div className="bg-white border border-app-muted/20 p-5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-app-muted/15">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-3 bg-app-accent shrink-0" />
          <span className="truncate">Terminal Unit Verification Flow (Live Database)</span>
        </h3>
        <span className="text-[9.5px] font-mono font-bold text-app-muted uppercase">
          {displayBlocks.length} Active Terminal Units
        </span>
      </div>

      {displayBlocks.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-app-muted font-medium text-[11px]">
          No demarcated blocks with registered properties yet.
        </div>
      ) : (
        <div className="h-44 flex items-end justify-between gap-4 pt-4 px-2 pb-1 border-b border-slate-100">
          {displayBlocks.map((w, idx) => (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <div className="w-full flex items-end justify-center gap-1.5 h-32">
                {/* Bar 1: Total */}
                <div
                  onMouseEnter={() => setHoveredBar(`${w.label} Total: ${w.total}`)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="w-3.5 bg-app-dark hover:opacity-80 transition-all cursor-pointer"
                  style={{ height: `${Math.max((w.total / maxVal) * 100, 4)}%` }}
                />
                {/* Bar 2: Active */}
                <div
                  onMouseEnter={() => setHoveredBar(`${w.label} Active: ${w.active}`)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="w-3.5 bg-emerald-700 hover:opacity-80 transition-all cursor-pointer"
                  style={{ height: `${Math.max((w.active / maxVal) * 100, 4)}%` }}
                />
                {/* Bar 3: Pending */}
                <div
                  onMouseEnter={() => setHoveredBar(`${w.label} Pending: ${w.pending}`)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="w-3.5 bg-slate-300 hover:opacity-80 transition-all cursor-pointer"
                  style={{ height: `${Math.max((w.pending / maxVal) * 100, 4)}%` }}
                />
              </div>
              <span className="text-[9.5px] font-mono font-bold text-app-muted mt-1 truncate max-w-[50px]">{w.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2.5 flex items-center justify-between text-[10px] text-app-dark">
        {hoveredBar ? (
          <span className="font-mono font-black text-app-accent">{hoveredBar}</span>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-app-dark" />
              <span className="font-bold">Total</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-emerald-700" />
              <span className="font-bold text-emerald-800">Active</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-slate-300" />
              <span className="font-bold text-app-muted">Pending</span>
            </div>
          </div>
        )}
        <span className="text-app-muted font-mono">Live Nodes</span>
      </div>
    </div>
  );
}
