/**
 * PageHeader — reusable admin page header.
 *
 * Usage:
 *   <PageHeader
 *     title="Service Categories"
 *     subtitle="Manage top-level categories that classify government services."
 *     actions={<><button>Export</button><button>Add</button></>}
 *   />
 */

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Buttons / controls rendered on the right side */
  actions?: React.ReactNode;
}

import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div>
        <h1 className="text-[20px] sm:text-[22px] font-bold text-[#0d2137] tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
