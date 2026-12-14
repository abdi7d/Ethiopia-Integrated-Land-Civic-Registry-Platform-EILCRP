import React from "react";
import { Globe } from "lucide-react";
import { useLanguageStore, type LanguageMode } from "@/store/useLanguageStore";

interface LanguageModeSelectorProps {
  className?: string;
}

export const LanguageModeSelector: React.FC<LanguageModeSelectorProps> = ({ className = "" }) => {
  const { mode, setMode } = useLanguageStore();

  return (
    <div className={`inline-flex items-center gap-1.5 bg-white border border-slate-200 px-2 py-1 text-[11px] font-bold text-app-dark rounded-none shadow-xs ${className}`}>
      <Globe size={13} className="text-app-muted shrink-0" />
      <span className="text-[10px] text-app-muted uppercase tracking-wider">Lang:</span>
      <select
        value={mode}
        onChange={(e) => setMode(e.target.value as LanguageMode)}
        aria-label="Language Mode Selector"
        className="bg-transparent border-none text-[11px] font-bold text-app-dark focus:outline-none cursor-pointer pr-1"
      >
        <option value="en_am">English (Amharic - አማርኛ)</option>
        <option value="en_om">English (Afaan Oromoo)</option>
        <option value="en">English Only</option>
        <option value="am">አማርኛ ብቻ (Amharic Only)</option>
        <option value="om">Afaan Oromoo Qofa</option>
      </select>
    </div>
  );
};
