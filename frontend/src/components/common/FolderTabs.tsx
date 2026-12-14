import * as React from "react";

export interface FolderTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number | string;
  icon?: React.ElementType;
  disabled?: boolean;
  tag?: string;
}

export interface FolderTabsProps<T extends string = string> {
  tabs: FolderTabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  rightAction?: React.ReactNode;
  className?: string;
}

export default function FolderTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  rightAction,
  className = "",
}: FolderTabsProps<T>) {
  return (
    <div
      className={`w-full relative bg-slate-50 border-b-2 border-slate-300 select-none overflow-x-auto no-scrollbar pt-2.5 px-3 ${className}`}
    >
      {/* ── Subtle Dotted Architectural Grid Watermark ── */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#669BBC 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      />

      <div className="relative z-10 flex items-end justify-between gap-4">
        {/* ── Raised Architectural Tab Row ── */}
        <div className="flex items-end gap-1 shrink-0 -mb-[2px]">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                disabled={tab.disabled}
                onClick={() => !tab.disabled && onChange(tab.id)}
                className={`relative flex items-center gap-2 px-5 py-2.5 text-[11.5px] uppercase tracking-wider transition-all duration-150 cursor-pointer whitespace-nowrap rounded-t-none ${
                  isActive
                    ? "bg-app-light text-app-dark font-black border-t-[3.5px] border-t-app-accent border-x border-slate-300 border-b-2 border-b-app-light shadow-xs z-20"
                    : "bg-slate-200/80 hover:bg-slate-300/90 text-slate-700 hover:text-app-dark font-bold border-t border-x border-slate-300/90 border-b-2 border-b-slate-300 hover:-translate-y-0.5 z-10"
                } ${tab.disabled ? "opacity-35 cursor-not-allowed pointer-events-none" : ""}`}
              >

                {/* Optional Icon */}
                {Icon && (
                  <Icon
                    size={13}
                    className={`shrink-0 transition-colors ${
                      isActive ? "text-app-accent" : "text-slate-500 group-hover:text-app-dark"
                    }`}
                  />
                )}

                {/* Tab Text Label */}
                <span className={isActive ? "text-app-dark font-black tracking-wide" : "tracking-normal font-bold"}>
                  {tab.label}
                </span>

                {/* Counter Pill */}
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[9.5px] font-bold px-1.5 py-0.2 rounded-none transition-colors ${
                      isActive
                        ? "bg-app-accent text-white shadow-2xs font-black"
                        : "bg-white text-slate-700 border border-slate-300 font-bold"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Optional Right-Aligned Control Actions ── */}
        {rightAction && (
          <div className="flex items-center gap-2 pb-2 pr-1 shrink-0">
            {rightAction}
          </div>
        )}
      </div>
    </div>
  );
}
