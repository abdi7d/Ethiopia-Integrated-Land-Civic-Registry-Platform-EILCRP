import React from "react";

export interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  isError?: boolean;
  hasError?: boolean;
}

export const FormTextarea = React.forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  ({ className = "", isError = false, hasError, disabled, ...props }, ref) => {
    const errorState = isError || hasError || false;
    return (
      <textarea
        ref={ref}
        disabled={disabled}
        className={`w-full border-[1.5px] px-3.5 py-2.5 text-[12.5px] outline-none transition-colors rounded-none font-medium text-app-dark placeholder:text-app-muted/60 min-h-[75px] resize-y ${
          disabled
            ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
            : errorState
            ? "border-app-accent focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 bg-white"
            : "border-app-dark focus:border-app-dark focus:ring-1 focus:ring-app-dark/20 bg-white"
        } ${className}`}
        {...props}
      />
    );
  }
);

FormTextarea.displayName = "FormTextarea";
