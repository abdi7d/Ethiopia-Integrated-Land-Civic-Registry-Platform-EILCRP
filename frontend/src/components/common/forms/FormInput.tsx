import React from "react";

export interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  isError?: boolean;
  hasError?: boolean;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      className = "",
      type = "text",
      isError = false,
      hasError,
      disabled,
      min,
      step,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const errorState = isError || hasError || false;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (type === "number") {
        // Disallow 'e', 'E', '+' (scientific notation)
        if (e.key === "e" || e.key === "E" || e.key === "+") {
          e.preventDefault();
        }
        // If min is 0 or greater, disallow negative sign '-'
        const minNum = min !== undefined ? Number(min) : undefined;
        if (minNum !== undefined && minNum >= 0 && e.key === "-") {
          e.preventDefault();
        }
        // If step is "1" or 1, disallow decimal point '.'
        if ((step === "1" || step === 1) && e.key === ".") {
          e.preventDefault();
        }
      }
      onKeyDown?.(e);
    };

    return (
      <input
        ref={ref}
        type={type}
        min={min}
        step={step}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        className={`w-full h-[42px] border-[1.5px] px-3.5 text-[12.5px] outline-none transition-colors rounded-none font-medium text-app-dark placeholder:text-app-muted/60 ${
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

FormInput.displayName = "FormInput";
