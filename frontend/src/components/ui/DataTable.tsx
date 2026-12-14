import * as React from "react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  header: React.ReactNode;
  accessor: keyof T | ((row: T) => React.ReactNode);
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  className?: string;
  rowClassName?: string;
}

export function DataTable<T>({
  data,
  columns,
  onRowClick,
  emptyMessage = "No records found.",
  className,
  rowClassName,
}: DataTableProps<T>) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-2xl border border-slate-100/80 bg-white", className)}>
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/50">
            {columns.map((col, index) => (
              <th
                key={index}
                className={cn(
                  "px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-500 whitespace-nowrap",
                  col.className
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.length > 0 ? (
            data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  "group transition-all duration-150 hover:bg-slate-50/60",
                  onRowClick && "cursor-pointer active:bg-slate-100",
                  rowClassName
                )}
              >
                {columns.map((col, colIndex) => {
                  const content =
                    typeof col.accessor === "function"
                      ? col.accessor(row)
                      : (row[col.accessor] as React.ReactNode);

                  return (
                    <td
                      key={colIndex}
                      className={cn(
                        "px-6 py-4.5 text-slate-700 text-[13.5px] font-semibold whitespace-nowrap align-middle transition-colors group-hover:text-app-dark",
                        col.className
                      )}
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.length}
                className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-[11px]"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
