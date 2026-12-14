import * as React from "react";
import SlideOver from "@/E-service/land_administration/PropertyRegistration/shared/SlideOver";

export interface SlideOverFormProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  width?: "sm" | "md" | "lg" | "xl" | "full";
  children: React.ReactNode;
}

export function SlideOverForm({
  isOpen,
  onClose,
  title,
  subtitle,
  width = "full",
  children,
}: SlideOverFormProps) {
  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={
        subtitle ? (
          <div>
            <div>{title}</div>
            <p className="text-[11px] font-normal text-slate-400 normal-case mt-0.5">{subtitle}</p>
          </div>
        ) : (
          title
        )
      }
      width={width}
    >
      {children}
    </SlideOver>
  );
}

export default SlideOverForm;
