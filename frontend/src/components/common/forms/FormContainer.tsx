import React from "react";

export interface FormContainerProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export function FormContainer({
  title,
  subtitle,
  icon,
  badge,
  actions,
  children,
  className = "",
  headerClassName = "",
  bodyClassName = "",
}: FormContainerProps) {
  const hasHeader = title || subtitle || icon || badge || actions;

  return (
    <div className={`border border-app-dark rounded-none bg-white overflow-hidden shadow-none ${className}`}>
      {hasHeader && (
        <div
          className={`flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-app-dark gap-3 bg-white ${headerClassName}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && <div className="text-app-accent shrink-0">{icon}</div>}
            <div className="min-w-0">
              {title && (
                <h3 className="text-[12.5px] font-black text-app-dark uppercase tracking-wider truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-[11px] text-app-muted font-medium leading-tight truncate">
                  {subtitle}
                </p>
              )}
            </div>
            {badge && <div className="ml-1">{badge}</div>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className={`p-5 space-y-6 ${bodyClassName}`}>{children}</div>
    </div>
  );
}
