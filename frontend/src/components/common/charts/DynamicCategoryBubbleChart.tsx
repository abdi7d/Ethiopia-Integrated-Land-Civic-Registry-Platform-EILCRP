import * as React from "react";

export interface DynamicCategoryBubbleChartProps {
  categories: Array<{ code: string; name: string; total: number }>;
  total: number;
}

export default function DynamicCategoryBubbleChart({
  categories = [],
  total = 0,
}: DynamicCategoryBubbleChartProps) {
  const [hoverCategory, setHoverCategory] = React.useState<string | null>(null);

  // Extract real categories from database
  const cat1 = categories[0];
  const cat2 = categories[1];
  const cat3 = categories[2];

  const pct1 = cat1 && total > 0 ? Math.round((cat1.total / total) * 100) : 0;
  const pct2 = cat2 && total > 0 ? Math.round((cat2.total / total) * 100) : 0;
  const pct3 = cat3 && total > 0 ? Math.round((cat3.total / total) * 100) : 0;

  return (
    <div className="bg-white border border-app-muted/20 p-5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-app-muted/15">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-3 bg-app-accent shrink-0" />
          <span className="truncate">Land Use Circle Packing (Real)</span>
        </h3>
        <span className="text-[9.5px] font-mono font-bold text-app-muted uppercase">{total} Total</span>
      </div>

      {!cat1 && !cat2 && !cat3 ? (
        <div className="h-44 flex items-center justify-center text-app-muted font-medium text-[11px]">
          No land use categories recorded yet.
        </div>
      ) : (
        <div className="relative h-44 flex items-center justify-center my-1 select-none">
          {/* Circle 1 */}
          {cat1 && (
            <div
              onMouseEnter={() => setHoverCategory(cat1.name)}
              onMouseLeave={() => setHoverCategory(null)}
              className={`absolute left-6 w-32 h-32 rounded-full bg-app-dark text-white flex flex-col items-center justify-center transition-transform duration-200 cursor-pointer shadow-sm z-10 ${
                hoverCategory === cat1.name ? "scale-105 ring-2 ring-app-accent" : ""
              }`}
            >
              <span className="text-[20px] font-mono font-black">{pct1}%</span>
              <span className="text-[8px] font-black uppercase tracking-widest text-app-muted truncate max-w-[100px] text-center px-1">
                {cat1.name}
              </span>
              <span className="text-[7.5px] font-mono text-white/60">({cat1.total} Units)</span>
            </div>
          )}

          {/* Circle 2 */}
          {cat2 && (
            <div
              onMouseEnter={() => setHoverCategory(cat2.name)}
              onMouseLeave={() => setHoverCategory(null)}
              className={`absolute right-12 top-3 w-24 h-24 rounded-full bg-app-accent text-white flex flex-col items-center justify-center transition-transform duration-200 cursor-pointer shadow-sm z-20 ${
                hoverCategory === cat2.name ? "scale-105 ring-2 ring-white" : ""
              }`}
            >
              <span className="text-[16px] font-mono font-black">{pct2}%</span>
              <span className="text-[7.5px] font-black uppercase tracking-widest text-white/90 truncate max-w-[80px] text-center px-1">
                {cat2.name}
              </span>
              <span className="text-[7px] font-mono text-white/70">({cat2.total} Units)</span>
            </div>
          )}

          {/* Circle 3 */}
          {cat3 && (
            <div
              onMouseEnter={() => setHoverCategory(cat3.name)}
              onMouseLeave={() => setHoverCategory(null)}
              className={`absolute right-20 bottom-3 w-16 h-16 rounded-full bg-slate-300 text-app-dark flex flex-col items-center justify-center transition-transform duration-200 cursor-pointer shadow-xs z-30 border border-white ${
                hoverCategory === cat3.name ? "scale-105 ring-2 ring-app-dark" : ""
              }`}
            >
              <span className="text-[13px] font-mono font-black">{pct3}%</span>
              <span className="text-[6.5px] font-black uppercase tracking-widest text-app-muted truncate max-w-[50px] text-center">
                {cat3.name}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-around text-[10px] text-app-dark">
        {cat1 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-app-dark" />
            <span className="font-bold truncate max-w-[70px]">{cat1.name}</span>
          </div>
        )}
        {cat2 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-app-accent" />
            <span className="font-bold truncate max-w-[70px]">{cat2.name}</span>
          </div>
        )}
        {cat3 && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-slate-300 border border-slate-400" />
            <span className="font-bold truncate max-w-[70px]">{cat3.name}</span>
          </div>
        )}
      </div>
    </div>
  );
}
