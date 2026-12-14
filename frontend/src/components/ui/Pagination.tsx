import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaginationProps {
  /** Current active page (1-indexed) */
  currentPage: number;
  /** Total number of pages */
  lastPage: number;
  /** Total number of items across all pages */
  total: number;
  /** Index of the first item on the current page */
  from: number;
  /** Index of the last item on the current page */
  to: number;
  /** Label for the item type shown in the summary, e.g. "services", "results" */
  itemLabel?: string;
  /** Called when the user clicks a page button */
  onPageChange: (page: number) => void;
  /** Extra class names applied to the root wrapper */
  className?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildPageList(currentPage: number, lastPage: number): (number | '...')[] {
  const pages: (number | '...')[] = [];

  if (lastPage <= 7) {
    for (let i = 1; i <= lastPage; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('...');
    const start = Math.max(2, currentPage - 1);
    const end   = Math.min(lastPage - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < lastPage - 2) pages.push('...');
    pages.push(lastPage);
  }

  return pages;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Reusable pagination bar.
 *
 * @example
 * <Pagination
 *   currentPage={meta.current_page}
 *   lastPage={meta.last_page}
 *   total={meta.total}
 *   from={meta.from}
 *   to={meta.to}
 *   itemLabel="services"
 *   onPageChange={handlePageChange}
 * />
 */
export const Pagination = ({
  currentPage,
  lastPage,
  total,
  from,
  to,
  itemLabel = 'items',
  onPageChange,
  className,
}: PaginationProps) => {
  if (lastPage <= 1) return null;

  const pages = buildPageList(currentPage, lastPage);

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-slate-200',
        className,
      )}
    >
      {/* Summary */}
      <p className="text-[13px] text-slate-500">
        Showing{' '}
        <span className="font-semibold text-slate-700">{from}–{to}</span>
        {' '}of{' '}
        <span className="font-semibold text-slate-700">{total}</span>
        {' '}{itemLabel}
      </p>

      {/* Page buttons */}
      <div className="flex items-center gap-1">
        {/* Prev */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="w-9 h-9 flex items-center justify-center rounded border border-slate-200
                     text-slate-500 hover:border-[#0d1f3c] hover:text-[#0d1f3c]
                     disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft size={15} />
        </button>

        {pages.map((p, i) =>
          p === '...' ? (
            <span
              key={`ellipsis-${i}`}
              className="w-9 h-9 flex items-center justify-center text-[13px] text-slate-400 select-none"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p as number)}
              aria-label={`Page ${p}`}
              aria-current={p === currentPage ? 'page' : undefined}
              className={cn(
                'w-9 h-9 flex items-center justify-center rounded text-[13px] font-semibold transition-colors border',
                p === currentPage
                  ? 'bg-[#0d1f3c] text-white border-[#0d1f3c]'
                  : 'border-slate-200 text-slate-600 hover:border-[#0d1f3c] hover:text-[#0d1f3c]',
              )}
            >
              {p}
            </button>
          ),
        )}

        {/* Next */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === lastPage}
          aria-label="Next page"
          className="w-9 h-9 flex items-center justify-center rounded border border-slate-200
                     text-slate-500 hover:border-[#0d1f3c] hover:text-[#0d1f3c]
                     disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
