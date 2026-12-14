/**
 * TablePagination — reusable server-side pagination bar.
 *
 * Usage:
 *   <TablePagination
 *     meta={meta}
 *     onPageChange={setPage}
 *     onPerPageChange={(pp) => { setPerPage(pp); setPage(1); }}
 *   />
 */

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import type { PaginationMeta } from "@/api/pagination";
import { PER_PAGE_OPTIONS } from "@/api/pagination";

interface TablePaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
}

export function TablePagination({ meta, onPageChange, onPerPageChange }: TablePaginationProps) {
  const { current_page, last_page, per_page, total, from, to } = meta;

  // Build visible page numbers — show at most 5 pages around current
  const getPageNumbers = (): (number | "...")[] => {
    if (last_page <= 7) {
      return Array.from({ length: last_page }, (_, i) => i + 1);
    }
    const pages: (number | "...")[] = [1];
    if (current_page > 3) pages.push("...");
    const start = Math.max(2, current_page - 1);
    const end   = Math.min(last_page - 1, current_page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current_page < last_page - 2) pages.push("...");
    pages.push(last_page);
    return pages;
  };

  const btnBase = "flex items-center justify-center h-7 min-w-[28px] px-1 text-[11.5px] font-bold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed rounded-none";
  const btnDefault = `${btnBase} bg-white text-app-dark border-app-muted/30 hover:bg-slate-100`;
  const btnActive  = `${btnBase} bg-app-dark text-white border-app-dark`;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 border-t border-slate-200 bg-white">

      {/* Left: record info + per-page selector */}
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-medium text-app-dark">
          {total === 0 ? "No records" : `${from}–${to} of ${total} record${total !== 1 ? "s" : ""}`}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-app-muted">Per page:</span>
          <select
            value={per_page}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className="h-7 px-2 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 outline-none focus:border-app-accent rounded-none cursor-pointer"
          >
            {PER_PAGE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: page navigation */}
      <div className="flex items-center gap-1">
          {/* First */}
          <button
            onClick={() => onPageChange(1)}
            disabled={current_page === 1}
            className={btnDefault}
            title="First page"
          >
            <ChevronsLeft size={13} />
          </button>

          {/* Previous */}
          <button
            onClick={() => onPageChange(current_page - 1)}
            disabled={current_page === 1}
            className={`${btnDefault} gap-1 px-2`}
            title="Previous page"
          >
            <ChevronLeft size={13} /> Prev
          </button>

          {/* Page numbers */}
          {getPageNumbers().map((page, i) =>
            page === "..." ? (
              <span key={`ellipsis-${i}`} className="px-1 text-[12px] text-slate-400 select-none">
                …
              </span>
            ) : (
              <button
                key={page}
                onClick={() => onPageChange(page as number)}
                className={current_page === page ? btnActive : btnDefault}
              >
                {page}
              </button>
            )
          )}

          {/* Next */}
          <button
            onClick={() => onPageChange(current_page + 1)}
            disabled={current_page === last_page}
            className={`${btnDefault} gap-1 px-2`}
            title="Next page"
          >
            Next <ChevronRight size={13} />
          </button>

          {/* Last */}
          <button
            onClick={() => onPageChange(last_page)}
            disabled={current_page === last_page}
            className={btnDefault}
            title="Last page"
          >
            <ChevronsRight size={13} />
          </button>
        </div>
    </div>
  );
}
