import * as React from "react";
import { ChevronLeft } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  code?: string;
  onClick?: () => void;
  isLast?: boolean;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onBack?: () => void;
  canBack?: boolean;
  actionButton?: React.ReactNode;
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  onBack,
  canBack = true,
  actionButton,
  className = "",
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div className={`py-1 flex items-center justify-between gap-3 text-xs ${className}`}>
      <div className="flex items-center gap-2 flex-1 min-w-0 overflow-x-auto no-scrollbar">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={!canBack}
            className="px-2.5 py-1 text-[11px] font-bold text-white bg-app-success hover:bg-app-success-hover border border-app-success disabled:opacity-30 disabled:hover:bg-app-success transition-colors shrink-0 flex items-center gap-1 rounded-none cursor-pointer shadow-xs"
            title="Move back up one level"
          >
            <ChevronLeft size={13} />
            <span>Back</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto no-scrollbar">
          {items.map((item, idx) => {
            const isLast = item.isLast ?? idx === items.length - 1;
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-app-muted font-bold text-[11px] shrink-0">&gt;</span>}
                <div
                  onClick={item.onClick}
                  className={`flex items-center text-[11px] shrink-0 ${
                    item.onClick ? "cursor-pointer hover:underline" : ""
                  }`}
                >
                  <span
                    className={`truncate max-w-[120px] inline-block ${
                      isLast ? "font-bold text-app-accent" : "font-medium text-app-dark"
                    }`}
                    title={item.label}
                  >
                    {item.label}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {actionButton && <div className="flex items-center gap-1.5 shrink-0">{actionButton}</div>}
    </div>
  );
};

export default Breadcrumb;
