import type { PropertyStatus } from "../../../../api/properties";

interface StatusConfig {
  label: string;
  bg: string;
  text: string;
}

export const STATUS_CONFIG: Record<PropertyStatus, StatusConfig> = {
  pending:            { label: "Pending",            bg: "#fef9c3", text: "#ca8a04" },
  active:             { label: "Active",             bg: "#dcfce7", text: "#16a34a" },
  under_construction: { label: "Under Construction", bg: "#dbeafe", text: "#1d4ed8" },
  vacant:             { label: "Vacant",             bg: "#f1f5f9", text: "#475569" },
  demolished:         { label: "Demolished",         bg: "#fee2e2", text: "#dc2626" },
  disputed:           { label: "Disputed",           bg: "#ffedd5", text: "#ea580c" },
  draft:              { label: "Draft",              bg: "#fffbeb", text: "#b45309" },
};

interface PropertyStatusBadgeProps {
  status: PropertyStatus;
  size?: "sm" | "md";
}

export default function PropertyStatusBadge({
  status,
  size = "md",
}: PropertyStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    bg: "#f1f5f9",
    text: "#475569",
  };
  const fontSize = size === "sm" ? "10px" : "11px";
  const padding  = size === "sm" ? "2px 7px" : "3px 9px";

  return (
    <span
      aria-label={`Status: ${config.label}`}
      style={{
        background: config.bg,
        color: config.text,
        fontSize,
        padding,
        fontWeight: 600,
        whiteSpace: "nowrap",
        display: "inline-block",
      }}
    >
      {config.label}
    </span>
  );
}

export type { StatusConfig };
