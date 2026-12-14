/**
 * StatusBadge — colored status pill used in tables and lists.
 *
 * Built-in variants cover the most common statuses.
 * Pass custom style props to override for domain-specific statuses.
 *
 * Usage:
 *   <StatusBadge status="Active" />
 *   <StatusBadge status="Pending" />
 *   <StatusBadge status="Completed" />
 *   <StatusBadge status="Rejected" />
 *   <StatusBadge status="In Progress" />
 *   <StatusBadge status="Custom" bg="#fff" color="#333" border="#ccc" />
 */

interface StatusBadgeProps {
  status: string;
  bg?: string;
  color?: string;
  border?: string;
}

const VARIANTS: Record<string, { bg: string; color: string; border: string }> = {
  // Generic
  Active:        { bg: "#f0fdf4", color: "#14532d", border: "#86efac" },
  Inactive:      { bg: "#f9fafb", color: "#6b7280", border: "#d1d5db" },
  // Request statuses
  Pending:       { bg: "#fffbeb", color: "#92400e", border: "#fcd34d" },
  "In Progress": { bg: "#eff6ff", color: "#1e40af", border: "#93c5fd" },
  Completed:     { bg: "#f0fdf4", color: "#14532d", border: "#86efac" },
  Rejected:      { bg: "#fef2f2", color: "#7f1d1d", border: "#fca5a5" },
  Cancelled:     { bg: "#f9fafb", color: "#6b7280", border: "#d1d5db" },
  Approved:      { bg: "#f0fdf4", color: "#14532d", border: "#86efac" },
  Draft:         { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" },
};

export function StatusBadge({ status, bg, color, border }: StatusBadgeProps) {
  const variant = VARIANTS[status] ?? { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" };

  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 text-[10px] font-bold border"
      style={{
        background: bg ?? variant.bg,
        color: color ?? variant.color,
        borderColor: border ?? variant.border,
      }}
    >
      {status}
    </span>
  );
}
