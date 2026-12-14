import { cn } from '../utils/cn';

// ─── Status config ────────────────────────────────────────────────────────────

interface StatusConfig {
  bg: string;
  text: string;
  border: string;
  dot: string;
  pulse?: boolean;
  ariaLabel: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  draft: {
    bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200',
    dot: 'bg-slate-400',
    ariaLabel: 'Status: Draft — not yet submitted',
  },
  submitted: {
    bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200',
    dot: 'bg-blue-500',
    ariaLabel: 'Status: Submitted — awaiting officer assignment',
  },
  in_progress: {
    bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200',
    dot: 'bg-amber-500',
    ariaLabel: 'Status: In Progress — being processed by an officer',
  },
  awaiting_citizen: {
    bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200',
    dot: 'bg-amber-500',
    pulse: true,
    ariaLabel: 'Status: Awaiting Citizen — your action is required',
  },
  under_review: {
    bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200',
    dot: 'bg-purple-500',
    ariaLabel: 'Status: Under Review — final review in progress',
  },
  approved: {
    bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    ariaLabel: 'Status: Approved — your application has been approved',
  },
  rejected: {
    bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200',
    dot: 'bg-red-500',
    ariaLabel: 'Status: Rejected — your application was not approved',
  },
  cancelled: {
    bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200',
    dot: 'bg-slate-400',
    ariaLabel: 'Status: Cancelled',
  },
  closed: {
    bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200',
    dot: 'bg-slate-400',
    ariaLabel: 'Status: Closed — case has been archived',
  },
};

const FALLBACK_CONFIG: StatusConfig = {
  bg: 'bg-slate-50', text: 'text-slate-500', border: 'border-slate-200',
  dot: 'bg-slate-400',
  ariaLabel: 'Status: Unknown',
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ApplicationStatusBadgeProps {
  /** The status value string, e.g. "in_progress" */
  status: string;
  /** Human-readable label, e.g. "In Progress". Falls back to status value if not provided. */
  label?: string;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Renders a color-coded status badge for an application.
 *
 * Accessibility:
 * - Always includes aria-label with plain-language description
 * - Never relies on color alone — always shows a text label
 * - Includes a colored dot indicator alongside the text
 */
export function ApplicationStatusBadge({
  status,
  label,
  className,
}: ApplicationStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? FALLBACK_CONFIG;
  const displayLabel = label ?? status.replace(/_/g, ' ');

  return (
    <span
      role="status"
      aria-label={config.ariaLabel}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold uppercase tracking-wide border',
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      {/* Color dot — supplementary visual indicator */}
      <span
        aria-hidden="true"
        className={cn(
          'w-1.5 h-1.5 rounded-full shrink-0',
          config.dot,
          config.pulse && 'animate-pulse'
        )}
      />
      {displayLabel}
    </span>
  );
}

export default ApplicationStatusBadge;
