import * as React from "react";

export interface BlockCoverageItem {
  id: number;
  name: string;
  code: string;
  properties_count: number;
  active_count?: number;
}

export interface DynamicStackedBlockChartProps {
  blocks: BlockCoverageItem[];
}

export default function DynamicStackedBlockChart({
  blocks = [],
}: DynamicStackedBlockChartProps) {
  const [hoverInfo, setHoverInfo] = React.useState<string | null>(null);

  // Map real database block items
  const displayList = React.useMemo(() => {
    return blocks.slice(0, 10).map((b) => {
      const registered = b.properties_count || 0;
      const active = b.active_count ?? registered;
      return {
        label: b.code || b.name,
        registered,
        active,
      };
    });
  }, [blocks]);

  const maxH = Math.max(...displayList.map((d) => d.registered), 1);

  return (
    <div className="bg-white border border-app-muted/20 p-5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-app-muted/15">
        <div>
          <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5 truncate">
            <span className="w-1.5 h-3 bg-app-accent shrink-0" />
            <span>Block Density &amp; Active Parcel Status (Live Database)</span>
          </h3>
          <p className="text-[10px] text-app-muted mt-0.5">
            Registered parcels compared with verified active status across municipal blocks
          </p>
        </div>

        <div className="flex items-center gap-4 text-[10px] text-app-dark">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-slate-200 border border-slate-300" />
            <span className="text-app-muted font-bold">Total Ingested</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-app-accent" />
            <span className="font-bold text-app-dark">Verified Active</span>
          </div>
        </div>
      </div>

      {displayList.length === 0 ? (
        <div className="h-36 flex items-center justify-center text-app-muted font-medium text-[11px]">
          No municipal blocks demarcated in database yet.
        </div>
      ) : (
        <div className="h-36 flex items-end justify-between gap-2 pt-2 px-2 border-b border-slate-100">
          {displayList.map((op, idx) => (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <div
                onMouseEnter={() => setHoverInfo(`${op.label}: ${op.active} active of ${op.registered} total registered`)}
                onMouseLeave={() => setHoverInfo(null)}
                className="relative w-full max-w-[18px] bg-slate-200 flex items-end overflow-hidden cursor-pointer hover:opacity-80 transition-all"
                style={{ height: `${(op.registered / maxH) * 100}%` }}
              >
                <div
                  className="w-full bg-app-accent transition-all duration-300"
                  style={{ height: op.registered > 0 ? `${(op.active / op.registered) * 100}%` : "0%" }}
                />
              </div>
              <span className="text-[8.5px] font-mono text-app-muted mt-1 truncate max-w-[32px]">{op.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 flex items-center justify-between text-[10px]">
        {hoverInfo ? (
          <span className="font-mono font-black text-app-accent">{hoverInfo}</span>
        ) : (
          <span className="text-app-muted font-medium">Urban Block Status:</span>
        )}
        <span className="font-mono font-bold text-app-dark">
          {displayList.length} Blocks Monitored
        </span>
      </div>
    </div>
  );
}
