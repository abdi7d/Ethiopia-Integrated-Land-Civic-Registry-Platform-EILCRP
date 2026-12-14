import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSidebarStore } from "@/store/useSidebarStore";

interface SlideOverProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  width?: "sm" | "md" | "lg" | "xl" | "full";
  footer?: React.ReactNode;
  offsetTop?: number | string;
}

const WIDTH_MAP = { 
  sm: 400, 
  md: 560, 
  lg: 750, 
  xl: 1150,
  full: 99999
};

export default function SlideOver({
  isOpen,
  onClose,
  title,
  children,
  width = "md",
  footer,
  offsetTop = 40,
}: SlideOverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { isCollapsed } = useSidebarStore();

  // Focus trap — move focus to panel on open
  useEffect(() => {
    if (isOpen && panelRef.current) {
      const firstFocusable = panelRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  const topVal = typeof offsetTop === "number" ? `${offsetTop}px` : offsetTop;
  // Sidebar widths: expanded = 210px, collapsed = 60px
  const sidebarW = isCollapsed ? 60 : 210;
  const targetWidth = width === "full" 
    ? `calc(100vw - ${sidebarW}px)` 
    : `min(${WIDTH_MAP[width]}px, calc(100vw - ${sidebarW}px))`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay — starts strictly to the right of the sidebar on desktop */}
          <motion.div
            initial={{ opacity: 0, left: `${sidebarW}px` }}
            animate={{ opacity: 1, left: `${sidebarW}px` }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed right-0 bottom-0 bg-black/50 z-[39]"
            style={{
              top: topVal,
            }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel — positioned strictly to the right of the sidebar with dynamic responsive width */}
          <motion.div
            ref={panelRef}
            initial={{ x: "100%" }}
            animate={{ 
              x: 0,
              width: targetWidth,
              maxWidth: `calc(100vw - ${sidebarW}px)`
            }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed right-0 bottom-0 z-50 flex flex-col bg-white shadow-2xl border-l border-app-muted/30"
            style={{
              top: topVal,
            }}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : undefined}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-[#edf2f4] text-app-dark shrink-0 shadow-xs">
              <h2 className="text-[14px] font-extrabold text-app-dark tracking-wide flex items-center gap-2">{title}</h2>
              <button
                onClick={onClose}
                className="p-1.5 text-app-muted hover:text-app-dark hover:bg-slate-100 transition-colors rounded-none cursor-pointer"
                aria-label="Close panel"
              >
                <X size={17} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 custom-scrollbar">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="shrink-0 px-5 py-3.5 border-t border-[#edf2f4] bg-white">
                {footer}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
