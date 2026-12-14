import React from "react";
import { ChevronDown } from "lucide-react";

export interface FormSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: FormSelectOption[];
  isError?: boolean;
  hasError?: boolean;
  placeholder?: string;
}

export const FormSelect = React.forwardRef<HTMLSelectElement, FormSelectProps>(
  (
    {
      className = "",
      isError = false,
      hasError,
      disabled,
      options,
      placeholder,
      children,
      value,
      defaultValue,
      onChange,
      ...props
    },
    ref
  ) => {
    const errorState = isError || hasError || false;
    const [currentVal, setCurrentVal] = React.useState<string | number | readonly string[] | undefined>(
      value !== undefined ? value : defaultValue !== undefined ? defaultValue : ""
    );

    React.useEffect(() => {
      if (value !== undefined) {
        setCurrentVal(value);
      }
    }, [value]);

    const isPlaceholder = currentVal === "" || currentVal === undefined || currentVal === null;

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      setCurrentVal(e.target.value);
      onChange?.(e);
    };

    return (
      <div className="relative w-full">
        <select
          ref={ref}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          className={`w-full h-[42px] border-[1.5px] px-3.5 text-[12.5px] outline-none transition-colors rounded-none font-medium appearance-none pr-8 cursor-pointer bg-white ${
            isPlaceholder ? "text-app-muted" : "text-app-dark"
          } ${
            disabled
              ? "bg-slate-50 !text-slate-400 border-slate-200 cursor-not-allowed"
              : errorState
              ? "border-app-accent focus:border-app-accent focus:ring-1 focus:ring-app-accent/20"
              : "border-app-dark focus:border-app-dark focus:ring-1 focus:ring-app-dark/20"
          } ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" className="text-app-muted bg-white">
              {placeholder}
            </option>
          )}
          {options
            ? options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                  className={opt.value === "" ? "text-app-muted bg-white" : "text-app-dark bg-white"}
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          size={13}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
      </div>
    );
  }
);

FormSelect.displayName = "FormSelect";
