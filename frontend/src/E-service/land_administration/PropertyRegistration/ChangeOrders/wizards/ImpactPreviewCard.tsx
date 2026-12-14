import * as React from "react";
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  GitBranch,
  MapPin,
  Navigation,
  ShieldAlert,
} from "lucide-react";
import type { ChangeOrderImpactPreview } from "@/api/changeOrders";

interface ImpactPreviewCardProps {
  impact: ChangeOrderImpactPreview | null;
  isLoading?: boolean;
}

export default function ImpactPreviewCard({
  impact,
  isLoading,
}: ImpactPreviewCardProps) {
  if (isLoading) {
    return (
      <div className="p-6 bg-slate-50 border border-slate-200 rounded-none flex items-center justify-center space-x-3 text-app-muted font-sans animate-pulse">
        <div className="w-5 h-5 border-2 border-app-accent border-t-transparent animate-spin" />
        <span className="text-sm font-medium">
          Computing real-time topological impact & downstream system footprint...
        </span>
      </div>
    );
  }

  if (!impact) {
    return (
      <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-none text-center text-xs text-app-muted font-sans">
        Select target jurisdiction and operation parameters to view real-time system impact analysis.
      </div>
    );
  }

  const hasWarnings = impact.validation_warnings && impact.validation_warnings.length > 0;

  return (
    <div className="bg-white border border-slate-200 rounded-none shadow-sm font-sans">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <GitBranch className="w-4 h-4 text-app-accent" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-app-dark">
            Real-Time Administrative Impact Preview
          </h4>
        </div>
        {hasWarnings ? (
          <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded-none">
            <AlertTriangle className="w-3 h-3 mr-1 text-amber-700" />
            Validation Notices
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold bg-emerald-50 text-app-success border border-emerald-300 rounded-none">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Topologically Clean
          </span>
        )}
      </div>

      {/* Warnings Banner if any */}
      {hasWarnings && (
        <div className="p-3 bg-amber-50 border-b border-amber-200 space-y-1">
          {impact.validation_warnings.map((warning, idx) => (
            <div key={idx} className="flex items-start space-x-2 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}

      {/* Path Comparison */}
      {(impact.old_path || impact.proposed_new_path) && (
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 space-y-2">
          <div className="text-xs text-app-muted uppercase font-bold tracking-wider">
            Canonical Hierarchy Transformation
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 bg-white border border-slate-200 rounded-none">
              <div className="text-[11px] font-semibold text-slate-500 mb-1">CURRENT PATH</div>
              <div className="font-mono text-app-dark break-all">{impact.old_path || "—"}</div>
            </div>
            <div className="p-2.5 bg-emerald-50/40 border border-emerald-200 rounded-none">
              <div className="text-[11px] font-semibold text-emerald-800 mb-1">PROPOSED NEW PATH</div>
              <div className="font-mono text-emerald-950 font-bold break-all">{impact.proposed_new_path || "—"}</div>
            </div>
          </div>
        </div>
      )}

      {/* Numerical Impact Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-200 text-center bg-white">
        <div className="p-3.5">
          <div className="flex items-center justify-center space-x-1.5 text-slate-500 mb-1">
            <MapPin className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Subtree Units</span>
          </div>
          <div className="text-xl font-bold font-display text-app-dark">
            {impact.descendant_count}
          </div>
          <div className="text-[10px] text-app-muted">descendant nodes</div>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-center space-x-1.5 text-slate-500 mb-1">
            <Building className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Properties</span>
          </div>
          <div className="text-xl font-bold font-display text-app-dark">
            {impact.affected_properties_count}
          </div>
          <div className="text-[10px] text-app-muted">address-linked units</div>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-center space-x-1.5 text-slate-500 mb-1">
            <Navigation className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Road Segments</span>
          </div>
          <div className="text-xl font-bold font-display text-app-dark">
            {impact.affected_roads_count}
          </div>
          <div className="text-[10px] text-app-muted">corridors impacted</div>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-center space-x-1.5 text-slate-500 mb-1">
            <GitBranch className="w-3.5 h-3.5" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Lineage</span>
          </div>
          <div className="text-xl font-bold font-display text-app-dark">
            {impact.lineage_transitions ? impact.lineage_transitions.length : 0}
          </div>
          <div className="text-[10px] text-app-muted">genealogy links</div>
        </div>
      </div>

      {/* Lineage Transitions breakdown if present */}
      {impact.lineage_transitions && impact.lineage_transitions.length > 0 && (
        <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-1.5">
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            Lineage Genealogy Trace
          </div>
          <div className="space-y-1">
            {impact.lineage_transitions.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-none"
              >
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-app-dark">{item.from}</span>
                  <span className="text-app-muted">→</span>
                  <span className="font-bold text-app-accent">{item.to}</span>
                </div>
                <span className="px-1.5 py-0.5 text-[10px] uppercase font-mono font-bold bg-slate-100 text-slate-700">
                  {item.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
