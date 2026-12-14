/**
 * StatCard — summary metric card used in page headers and the dashboard.
 *
 * Usage:
 *   <StatCard label="Total" value={42} />
 *   <StatCard label="Active" value={38} color="#14532d" bg="#f0fdf4" border="#86efac" />
 */

interface StatCardProps {
  label: string;
  value: number | string;
  color?: string;
  bg?: string;
  border?: string;
}

export function StatCard({
  label,
  value,
  color = "#0d2137",
  bg = "#ffffff",
  border = "#e2e8f0",
}: StatCardProps) {
  return (
    <div
      className="px-4 py-3.5 border"
      style={{ background: bg, borderColor: border }}
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p
        className="text-[28px] font-bold mt-1 leading-none"
        style={{ color }}
      >
        {value}
      </p>
    </div>
  );
}
