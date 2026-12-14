import * as React from "react";
import { ShieldCheck } from "lucide-react";

export interface DynamicRadialGaugeProps {
  total: number;
  active: number;
  label?: string;
}

export default function DynamicRadialGauge({
  total = 0,
  active = 0,
  label = "Cadastre Compliance Rate",
}: DynamicRadialGaugeProps) {
  const percentage = total > 0 ? Math.round((active / total) * 100) : 0;
  const radius = 70;
  const circumference = 220;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-white border border-app-muted/20 p-5 rounded-none flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-app-muted/15">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5 truncate">
          <span className="w-1.5 h-3 bg-app-accent shrink-0" />
          <span className="truncate">{label}</span>
        </h3>
        <span className="text-[9.5px] font-mono font-bold text-app-success uppercase flex items-center gap-1">
          <ShieldCheck size={11} /> Live Metric
        </span>
      </div>

      <div className="relative h-36 flex flex-col items-center justify-center select-none pt-2">
        <svg width="170" height="95" viewBox="0 0 170 95" className="overflow-visible">
          <path
            d="M 15,85 A 70,70 0 0,1 155,85"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="13"
            strokeLinecap="butt"
          />
          <path
            d="M 15,85 A 70,70 0 0,1 155,85"
            fill="none"
            stroke="var(--color-app-accent, #C1121F)"
            strokeWidth="13"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="butt"
          />
        </svg>

        <div className="text-center -mt-8">
          <span className="text-[24px] font-mono font-black text-app-dark leading-none">{percentage}%</span>
          <p className="text-[9.5px] font-black uppercase tracking-wider text-app-muted mt-1">
            {active} of {total} Verified
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
        <span className="text-app-muted font-medium">Cadastral Baseline:</span>
        <span className="font-mono font-bold text-app-dark">Standard ISO 19152</span>
      </div>
    </div>
  );
}
