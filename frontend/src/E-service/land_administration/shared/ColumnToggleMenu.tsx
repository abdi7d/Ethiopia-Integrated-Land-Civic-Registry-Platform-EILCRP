/**
 * ColumnToggleMenu — column visibility dropdown for data tables.
 * Extracted from CategoryList so every table can reuse it.
 *
 * Usage:
 *   const toggleCols = table.getAllColumns()
 *     .filter(col => col.getCanHide())
 *     .map(col => ({
 *       id: col.id,
 *       label: col.id.replace(/_/g, " "),
 *       visible: col.getIsVisible(),
 *       toggle: () => col.toggleVisibility(),
 *     }));
 *
 *   <ColumnToggleMenu columns={toggleCols} />
 */

import { useState, useRef, useEffect } from "react";
import { Columns3, Eye, EyeOff } from "lucide-react";

export interface ColumnToggleItem {
  id: string;
  label: string;
  visible: boolean;
  toggle: () => void;
}

interface ColumnToggleMenuProps {
  columns: ColumnToggleItem[];
}

export function ColumnToggleMenu({ columns }: ColumnToggleMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-colors rounded-none outline-none cursor-pointer"
      >
        <Columns3 size={13} className="text-app-accent" />
        <span>Columns</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-app-muted/40 shadow-md z-[9999] overflow-hidden rounded-none animate-in fade-in duration-100">
          <p className="px-3 py-2 text-[10px] font-extrabold text-white bg-app-dark border-b-2 border-app-accent uppercase tracking-wider">
            Configure Columns
          </p>
          <div className="py-1 divide-y divide-[#edf2f4]">
            {columns.map((col, idx) => (
              <button
                key={col.id || (col as any).key || col.label || `col-toggle-${idx}`}
                onClick={col.toggle}
                className="w-full flex items-center justify-between px-3 py-2 text-[12px] text-app-dark hover:bg-slate-100 font-medium transition-colors cursor-pointer"
              >
                <span className="capitalize">{col.label}</span>
                {col.visible ? (
                  <Eye size={13} className="text-app-accent" />
                ) : (
                  <EyeOff size={13} className="text-app-muted" />
                )}
              </button>
            ))}
          </div>
          <div className="border-t border-[#edf2f4] bg-[#edf2f4]/50 py-1">
            <button
              onClick={() => columns.forEach((c) => { if (!c.visible) c.toggle(); })}
              className="w-full px-3 py-1.5 text-[11px] font-bold text-app-accent hover:bg-app-accent/10 transition-colors text-left cursor-pointer"
            >
              Show All Columns
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
