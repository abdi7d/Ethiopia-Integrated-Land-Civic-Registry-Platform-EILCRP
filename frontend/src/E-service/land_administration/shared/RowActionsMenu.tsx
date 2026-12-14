/**
 * RowActionsMenu — smart-positioned portal dropdown.
 * Measures actual rendered height then repositions to avoid viewport clipping.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface RowAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  destructive?: boolean;
  divider?: boolean;
}

interface RowActionsMenuProps {
  actions: RowAction[];
  label?: string;
  buttonClassName?: string;
}

const MENU_WIDTH = 176; // w-44 = 11rem = 176px
const GAP = 2;          // px gap between button and menu

export function RowActionsMenu({ actions, label = "Actions", buttonClassName }: RowActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos]   = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [flip, setFlip] = useState(false); // true = open above

  const btnRef  = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Step 1: open below at button position (off-screen initially via opacity-0)
  const handleOpen = useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
    setPos({ top: rect.bottom + GAP, left });
    setFlip(false);
    setOpen(true);
  }, []);

  // Step 2: after menu renders, measure its real height and flip if needed
  useEffect(() => {
    if (!open || !menuRef.current || !btnRef.current) return;
    const menuH = menuRef.current.offsetHeight;
    const rect  = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - GAP;

    if (spaceBelow < menuH) {
      // Not enough room below — open above
      const top = Math.max(8, rect.top - menuH - GAP);
      setPos((p) => ({ ...p, top }));
      setFlip(true);
    }
  }, [open]);

  // Close on outside click or scroll
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current  && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    const closeScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", closeScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", closeScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={open ? () => setOpen(false) : handleOpen}
        className={buttonClassName || `flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-all border rounded-none ${
          open 
            ? "bg-slate-100 text-[#0d2137] border-slate-300" 
            : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-[#0d2137] hover:border-slate-300"
        }`}
      >
        {label}
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          className="bg-white border border-[#e2e8f0] shadow-lg py-1 z-[9999]"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            width: MENU_WIDTH,
            // Hide until flip calculation is done to avoid flicker
            visibility: flip || !open ? "visible" : undefined,
          }}
        >
          {actions.map((action, i) => (
            <div key={i}>
              {action.divider && <div className="border-t border-[#f1f5f9] my-1" />}
              <button
                onClick={() => { action.onClick(); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-[12.5px] transition-colors text-left ${
                  action.destructive
                    ? "text-red-600 hover:bg-red-50"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <action.icon size={13} className={action.destructive ? "" : "text-slate-400"} />
                {action.label}
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}
