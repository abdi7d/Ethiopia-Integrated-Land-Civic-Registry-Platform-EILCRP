import React from "react";

export interface FormSectionProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  children?: React.ReactNode;
  divider?: boolean;
  className?: string;
}

export function FormSection({
  title,
  subtitle,
  icon,
  badge,
  children,
  divider = false,
  className = "",
}: FormSectionProps) {
  return (
    <div className={`space-y-4 ${divider ? "pt-4 border-t border-[#edf2f4]" : ""} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon && <div className="text-app-accent shrink-0">{icon}</div>}
          <div>
            <h4 className="text-[10.5px] font-black text-app-dark uppercase tracking-widest">
              {title}
            </h4>
            {subtitle && (
              <p className="text-[11px] text-app-muted mt-0.5 leading-normal">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {badge && <div>{badge}</div>}
      </div>
      {children}
    </div>
  );
}

