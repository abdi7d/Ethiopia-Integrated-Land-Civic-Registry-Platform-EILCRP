import React from "react";
import { AlertCircle } from "lucide-react";

export type FormFieldVariant = "notched" | "top-label";

export interface FormFieldProps {
  label?: React.ReactNode;
  required?: boolean;
  error?: string;
  hint?: string;
  variant?: FormFieldVariant;
  colSpan?: 1 | 2 | 3 | 4 | "full";
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  required = false,
  error,
  hint,
  variant = "notched",
  colSpan = 1,
  className = "",
  children,
}: FormFieldProps) {
  const colSpanMap: Record<string, string> = {
    1: "col-span-1",
    2: "col-span-1 md:col-span-2",
    3: "col-span-1 md:col-span-3",
    4: "col-span-1 sm:col-span-2 lg:col-span-4",
    full: "col-span-full",
  };

  const spanClass = colSpanMap[String(colSpan)] || "col-span-1";

  if (variant === "notched") {
    return (
      <div className={`relative pt-2 ${spanClass} ${className}`}>
        {label && (
          <div className="absolute top-0 left-3 px-1.5 bg-white text-[11px] font-black uppercase tracking-wider text-app-dark z-10 select-none flex items-center gap-1.5 whitespace-nowrap">
            <span>{label}</span>
            {required && <span className="text-app-accent font-black">*</span>}
          </div>
        )}
        <div className="w-full">{children}</div>
        {error && (
          <p className="text-[11px] text-app-accent mt-1 flex items-center gap-1 font-medium">
            <AlertCircle size={12} className="shrink-0" />
            <span>{error}</span>
          </p>
        )}
        {hint && !error && (
          <p className="text-[10.5px] text-app-muted mt-1">{hint}</p>
        )}
      </div>
    );
  }

  // "top-label" variant
  return (
    <div className={`flex flex-col justify-start ${spanClass} ${className}`}>
      {label && (
        <label className="block text-[11px] font-black uppercase tracking-wider text-app-dark mb-1 select-none">
          <span>{label}</span>
          {required && <span className="text-app-accent ml-1 font-black">*</span>}
        </label>
      )}
      <div className="w-full">{children}</div>
      {error && (
        <p className="text-[11px] text-app-accent mt-1 flex items-center gap-1 font-medium">
          <AlertCircle size={12} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p className="text-[10.5px] text-app-muted mt-1">{hint}</p>
      )}
    </div>
  );
}

