import * as React from "react";
import { cn } from "@/lib/utils";

export interface PageSkeletonProps {
  type?: "detail" | "list" | "card" | "form";
  className?: string;
}

export function DetailSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full max-w-full space-y-4 animate-pulse", className)}>
      {/* ── Top Hero Banner Skeleton ── */}
      <div className="bg-app-dark border-b border-app-muted/30 px-6 py-5 text-white space-y-3.5 rounded-none">
        {/* Breadcrumb Skeleton */}
        <div className="flex items-center gap-2">
          <div className="w-20 h-3 bg-app-muted/30 rounded-none" />
          <span className="text-app-muted/40 font-mono">→</span>
          <div className="w-28 h-3 bg-app-light/30 rounded-none" />
        </div>

        {/* Title & Badge Row Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-64 h-7 bg-white/20 rounded-none" />
              <div className="w-20 h-5 bg-app-accent/40 rounded-none" />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-32 h-3.5 bg-app-light/25 rounded-none" />
              <div className="w-40 h-3.5 bg-white/15 rounded-none" />
            </div>
          </div>

          {/* Action Buttons Skeleton */}
          <div className="flex items-center gap-2">
            <div className="w-24 h-8 bg-app-success/50 rounded-none" />
            <div className="w-28 h-8 bg-app-accent/60 rounded-none" />
          </div>
        </div>

        {/* Quick Stats Cards Row Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-3 bg-white/5 border border-white/10 space-y-1.5 rounded-none">
              <div className="w-16 h-2.5 bg-app-muted/30 rounded-none" />
              <div className="w-24 h-5 bg-white/25 rounded-none" />
            </div>
          ))}
        </div>
      </div>

      {/* ── Tabs Skeleton ── */}
      <div className="flex items-center gap-2 border-b border-slate-300 pb-0.5">
        <div className="w-32 h-8 bg-app-light border-t-[3.5px] border-t-app-accent border-x border-slate-300 rounded-none" />
        <div className="w-32 h-8 bg-slate-200/80 border border-slate-300 rounded-none" />
        <div className="w-32 h-8 bg-slate-200/80 border border-slate-300 rounded-none" />
      </div>

      {/* ── Main Grid Section Skeleton ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 bg-white border border-slate-200 space-y-4 rounded-none shadow-2xs">
            <div className="w-44 h-5 bg-app-dark/20 rounded-none" />
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="w-20 h-3 bg-slate-200 rounded-none" />
                  <div className="w-36 h-4 bg-slate-300/80 rounded-none" />
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 bg-white border border-slate-200 space-y-3 rounded-none shadow-2xs">
            <div className="w-48 h-5 bg-app-dark/20 rounded-none" />
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 bg-slate-50 border border-slate-200 rounded-none" />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div className="p-5 bg-white border border-slate-200 space-y-3 rounded-none shadow-2xs">
            <div className="w-36 h-5 bg-app-dark/20 rounded-none" />
            <div className="h-[220px] bg-slate-100 border border-slate-200 rounded-none" />
          </div>

          <div className="p-5 bg-white border border-slate-200 space-y-3 rounded-none shadow-2xs">
            <div className="w-44 h-5 bg-app-dark/20 rounded-none" />
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-8 bg-slate-100 rounded-none" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full max-w-full space-y-4 animate-pulse", className)}>
      {/* ── Header Toolbar Skeleton ── */}
      <div className="flex items-center justify-between py-2 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="w-48 h-6 bg-app-dark/20 rounded-none" />
          <div className="w-64 h-3 bg-app-muted/40 rounded-none" />
        </div>
        <div className="w-36 h-8 bg-app-accent/80 rounded-none" />
      </div>

      {/* ── Filter Bar Skeleton ── */}
      <div className="flex items-center justify-between gap-3 p-2 bg-white border border-slate-200">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-56 h-8 bg-slate-100 border border-slate-200 rounded-none" />
          <div className="w-32 h-8 bg-slate-100 border border-slate-200 rounded-none" />
        </div>
        <div className="w-24 h-8 bg-slate-100 border border-slate-200 rounded-none" />
      </div>

      {/* ── Solid Table Skeletons ── */}
      <div className="border border-slate-300 bg-white shadow-2xs">
        {/* Solid Grey Table Header */}
        <div className="h-9 bg-slate-300 border-b border-app-muted flex items-center px-4 justify-between">
          <div className="w-24 h-3.5 bg-app-dark/30 rounded-none" />
          <div className="w-32 h-3.5 bg-app-dark/30 rounded-none" />
          <div className="w-20 h-3.5 bg-app-dark/30 rounded-none" />
          <div className="w-20 h-3.5 bg-app-dark/30 rounded-none" />
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-slate-200">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 px-4 flex items-center justify-between gap-4">
              <div className="w-1/3 h-4 bg-slate-200/90 rounded-none" />
              <div className="w-1/4 h-4 bg-slate-200/70 rounded-none" />
              <div className="w-1/6 h-4 bg-slate-200/80 rounded-none" />
              <div className="w-20 h-6 bg-app-accent/20 rounded-none" />
            </div>
          ))}
        </div>

        {/* Table Pagination Skeleton */}
        <div className="h-10 bg-white border-t border-slate-200 px-4 flex items-center justify-between">
          <div className="w-36 h-3.5 bg-slate-200 rounded-none" />
          <div className="w-48 h-6 bg-slate-100 border border-slate-200 rounded-none" />
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full max-w-full space-y-6 animate-pulse", className)}>
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="space-y-1.5">
          <div className="w-56 h-6 bg-app-dark/20 rounded-none" />
          <div className="w-72 h-3.5 bg-app-muted/40 rounded-none" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 h-8 bg-app-success/50 rounded-none" />
          <div className="w-28 h-8 bg-app-accent/60 rounded-none" />
        </div>
      </div>

      {/* Form Section 1 */}
      <div className="space-y-4">
        <div className="w-48 h-4 bg-app-dark/30 rounded-none" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-11 bg-white border-[1.5px] border-app-dark/40 rounded-none relative">
              <div className="absolute -top-2 left-3 w-20 h-3 bg-white border border-slate-200" />
            </div>
          ))}
        </div>
      </div>

      {/* Form Section 2 */}
      <div className="space-y-4 pt-4">
        <div className="w-48 h-4 bg-app-dark/30 rounded-none" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-11 bg-white border-[1.5px] border-app-dark/40 rounded-none relative">
              <div className="absolute -top-2 left-3 w-24 h-3 bg-white border border-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VerificationSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full max-w-full space-y-4 animate-pulse", className)}>
      {/* ── Top Telemetry Skeleton ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="w-48 h-3.5 bg-emerald-700/30 rounded-none" />
        <div className="w-32 h-3.5 bg-slate-200 rounded-none" />
      </div>

      {/* ── Dual-Column Profiles Skeleton ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Left Column Skeleton */}
        <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
          <div className="bg-slate-300 border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
            <div className="w-48 h-4 bg-app-dark/30 rounded-none" />
            <div className="w-24 h-3 bg-app-dark/20 rounded-none" />
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-1">
                <div className="w-20 h-2.5 bg-slate-200 rounded-none" />
                <div className="w-28 h-4 bg-slate-300 rounded-none" />
              </div>
              <div className="space-y-1">
                <div className="w-20 h-2.5 bg-slate-200 rounded-none" />
                <div className="w-24 h-4 bg-slate-300 rounded-none" />
              </div>
            </div>
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100">
                  <div className="w-24 h-3 bg-slate-200 rounded-none" />
                  <div className="w-40 h-3.5 bg-slate-300/80 rounded-none" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column Skeleton */}
        <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col">
          <div className="bg-slate-300 border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
            <div className="w-48 h-4 bg-app-dark/30 rounded-none" />
            <div className="w-24 h-3 bg-app-dark/20 rounded-none" />
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-1">
                <div className="w-20 h-2.5 bg-slate-200 rounded-none" />
                <div className="w-28 h-4 bg-slate-300 rounded-none" />
              </div>
              <div className="space-y-1">
                <div className="w-20 h-2.5 bg-slate-200 rounded-none" />
                <div className="w-24 h-4 bg-slate-300 rounded-none" />
              </div>
            </div>
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100">
                  <div className="w-24 h-3 bg-slate-200 rounded-none" />
                  <div className="w-40 h-3.5 bg-slate-300/80 rounded-none" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Document Evidence Rows Skeleton ── */}
      <div className="bg-white border border-app-muted/30 shadow-xs">
        <div className="bg-slate-300 border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
          <div className="w-64 h-4 bg-app-dark/30 rounded-none" />
          <div className="w-32 h-3 bg-app-dark/20 rounded-none" />
        </div>
        <div className="p-4 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border border-app-muted/30 bg-slate-50 flex flex-col">
              <div className="bg-slate-200 border-b border-slate-300 px-3 py-2 flex items-center justify-between">
                <div className="w-44 h-3.5 bg-slate-300 rounded-none" />
                <div className="w-32 h-6 bg-app-dark/30 rounded-none" />
              </div>
              <div className="p-3">
                <div className="grid grid-cols-2 gap-3 h-36">
                  <div className="bg-white border border-slate-200 rounded-none" />
                  <div className="bg-white border border-slate-200 rounded-none" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton({ type = "detail", className }: PageSkeletonProps) {
  if (type === "list") return <ListSkeleton className={className} />;
  if (type === "form") return <FormSkeleton className={className} />;
  return <DetailSkeleton className={className} />;
}

export default PageSkeleton;
