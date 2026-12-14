import * as React from "react";
import { ArrowUpDown, ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColumnDef<T> {
  id: string;
  header: React.ReactNode;
  accessorKey?: keyof T;
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
  visible?: boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId?: (row: T) => number | string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  emptyState?: React.ReactNode;
  selectedIds?: (number | string)[];
  onToggleSelectId?: (id: number | string) => void;
  onToggleSelectAll?: () => void;
  onRowClick?: (row: T) => void;
  onRowDoubleClick?: (row: T) => void;
  rowClassName?: (row: T, isSelected: boolean) => string;
  selectedRowId?: number | string | null;
  sortColumn?: string;
  sortDir?: "asc" | "desc";
  onSortChange?: (columnId: string) => void;
  pagination?: React.ReactNode;
  showCheckbox?: boolean;
  showHeader?: boolean;
  page?: number;
  perPage?: number;
  showRowNumber?: boolean;

  // ── Native Expandable Sub-Row Configuration ──────────────────────────────
  expandable?: boolean | ((row: T) => boolean);
  expandColumnId?: string;
  singleExpand?: boolean;
  expandedRowIds?: (number | string)[];
  onToggleExpand?: (id: number | string) => void;
  renderSubRow?: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  getRowId = (row: any) => row?.id ?? row?.key ?? row?._id ?? String(Math.random()),
  isLoading = false,
  isError = false,
  onRetry,
  emptyState,
  selectedIds = [],
  onToggleSelectId,
  onToggleSelectAll,
  onRowClick,
  onRowDoubleClick,
  rowClassName,
  selectedRowId,
  sortDir = "asc",
  onSortChange,
  pagination,
  showCheckbox = true,
  showHeader = true,
  page = 1,
  perPage = 10,
  showRowNumber = true,
  expandable = false,
  expandColumnId,
  singleExpand = true,
  expandedRowIds: externalExpandedRowIds,
  onToggleExpand: externalOnToggleExpand,
  renderSubRow,
}: DataTableProps<T>) {
  // Uncontrolled expansion state fallback
  const [internalExpandedIds, setInternalExpandedIds] = React.useState<(number | string)[]>([]);

  const isControlledExpand = externalExpandedRowIds !== undefined;
  const currentExpandedIds = isControlledExpand ? externalExpandedRowIds : internalExpandedIds;

  const toggleExpand = React.useCallback(
    (id: number | string) => {
      if (isControlledExpand && externalOnToggleExpand) {
        externalOnToggleExpand(id);
      } else {
        setInternalExpandedIds((prev) =>
          singleExpand
            ? prev.includes(id)
              ? []
              : [id]
            : prev.includes(id)
            ? prev.filter((item) => item !== id)
            : [...prev, id]
        );
      }
    },
    [isControlledExpand, externalOnToggleExpand, singleExpand]
  );

  const visibleColumns = React.useMemo(
    () => columns.filter((col) => col.visible !== false),
    [columns]
  );

  const isAllSelected =
    data.length > 0 &&
    data.every((row) => selectedIds.includes(getRowId(row)));

  const isExpandEnabled = Boolean(expandable || renderSubRow);
  const activeColCount =
    visibleColumns.length +
    (showCheckbox ? 1 : 0) +
    (showRowNumber ? 1 : 0);

  return (
    <div className="bg-white border border-app-muted/30 overflow-hidden shadow-xs flex flex-col rounded-none">
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse text-app-dark">
          {showHeader && (
            <thead>
              <tr className="bg-slate-300 text-app-dark text-[11px] font-extrabold uppercase tracking-wider border-b border-app-muted/60">
                {showCheckbox && (
                  <th className="pl-3 pr-1 py-2 w-7 text-center" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        onToggleSelectAll?.();
                      }}
                      aria-label="Select all rows"
                      className="w-3.5 h-3.5 accent-app-accent border-app-muted cursor-pointer rounded-none"
                    />
                  </th>
                )}
                {showRowNumber && <th className="pl-1 pr-3 py-2 w-8 text-center text-app-muted">#</th>}
                {visibleColumns.map((col) => (
                  <th
                    key={col.id}
                    onClick={() => col.sortable && onSortChange?.(col.id)}
                    className={cn(
                      "px-3 py-2 font-bold transition-colors select-none text-app-dark",
                      col.sortable && "cursor-pointer hover:bg-black/5",
                      col.headerClassName
                    )}
                  >
                    <div className="flex items-center gap-1">
                      <span>{col.header}</span>
                      {col.sortable && <ArrowUpDown size={11} className="text-app-muted" />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-100 text-[12px] text-app-dark">
            {isLoading ? (
              <TableSkeleton
                rowCount={perPage > 10 ? 8 : 5}
                colCount={activeColCount}
                showCheckbox={showCheckbox}
                showRowNumber={showRowNumber}
                visibleColumns={visibleColumns}
              />
            ) : isError ? (
              <tr>
                <td colSpan={activeColCount} className="px-4 py-6 text-center text-app-muted">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-xs text-app-accent-dark font-semibold">Failed to load data.</p>
                    {onRetry && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className="px-3 py-1 bg-red-50 text-app-accent border border-red-200 text-xs font-bold hover:bg-red-100 transition-colors rounded-none cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={activeColCount} className="px-4 py-12 text-center text-app-muted">
                  {emptyState || (
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <div className="w-14 h-14 mb-3 flex items-center justify-center bg-slate-50 border border-slate-200">
                        <svg className="w-8 h-8 text-app-muted" viewBox="0 0 48 48" fill="none">
                          <rect x="8" y="10" width="32" height="28" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                          <line x1="8" y1="18" x2="40" y2="18" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="18" y1="18" x2="18" y2="38" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
                          <circle cx="28" cy="28" r="4" stroke="var(--color-app-accent, #C1121F)" strokeWidth="1.5" />
                          <path d="M28 26v4M26 28h4" stroke="var(--color-app-accent, #C1121F)" strokeWidth="1.5" strokeLinecap="square" />
                        </svg>
                      </div>
                      <p className="text-[13px] font-bold text-app-dark uppercase tracking-wide">No Records Found</p>
                      <p className="text-[11px] text-app-muted mt-1 leading-normal font-medium">There are currently no records matching this query or ledger section.</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              data.map((row, idx) => {
                const rowId = getRowId(row);
                const isSelected = selectedRowId === rowId;
                const isChecked = selectedIds.includes(rowId);
                const rowIndex = (page - 1) * perPage + idx + 1;

                const isRowExpandable =
                  typeof expandable === "function"
                    ? expandable(row)
                    : Boolean(expandable || renderSubRow);

                const isExpanded = currentExpandedIds.includes(rowId);

                const customClasses = rowClassName
                  ? rowClassName(row, isSelected)
                  : isSelected
                  ? "bg-slate-100 border-l-[3.5px] border-app-muted font-bold text-app-dark"
                  : isChecked
                  ? "bg-app-light/30 border-l-[3.5px] border-app-muted"
                  : "hover:bg-slate-50 text-app-dark";

                const subRowContent =
                  isExpanded && renderSubRow ? renderSubRow(row) : null;

                return (
                  <React.Fragment key={String(rowId)}>
                    <tr
                      onClick={() => onRowClick?.(row)}
                      onDoubleClick={() => onRowDoubleClick?.(row)}
                      className={cn("transition-all cursor-pointer border-b border-slate-100 text-app-dark", customClasses)}
                    >
                      {showCheckbox && (
                        <td className="pl-3 pr-1 py-1 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => onToggleSelectId?.(rowId)}
                            className="border-app-muted text-app-accent focus:ring-app-accent rounded-none cursor-pointer"
                          />
                        </td>
                      )}

                      {showRowNumber && (
                        <td className="pl-1 pr-3 py-1 text-center text-[11px] font-mono text-app-muted font-semibold">
                          {rowIndex}
                        </td>
                      )}

                      {visibleColumns.map((col, colIdx) => {
                        const isPrimaryColumn = expandColumnId
                          ? col.id === expandColumnId
                          : (col.id === "name" || colIdx === 0);
                        const showChevronHere = isExpandEnabled && isPrimaryColumn;

                        return (
                           <td key={col.id || colIdx} className={cn("px-3 py-1 align-middle text-app-dark", col.className)}>
                            <div className="flex items-center gap-2 min-w-0">
                              {showChevronHere && (
                                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                                  {isRowExpandable ? (
                                    <button
                                      type="button"
                                      onClick={() => toggleExpand(rowId)}
                                      className="p-0.5 hover:bg-slate-100 text-app-dark transition-colors rounded-none cursor-pointer border border-app-muted/30"
                                      title={isExpanded ? "Collapse sub-levels" : "Expand sub-levels"}
                                    >
                                      {isExpanded ? (
                                        <ChevronDown size={13} className="text-app-accent" />
                                      ) : (
                                        <ChevronRight size={13} className="text-app-dark" />
                                      )}
                                    </button>
                                  ) : (
                                    <span className="w-5 inline-block" />
                                  )}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                {(() => {
                                  if (col.cell) {
                                    try {
                                      const rendered = (col.cell as any)(row, idx);
                                      if (rendered !== undefined) return rendered;
                                    } catch {
                                      // Fallback adapter for TanStack style destructured ({ row }) callback
                                      try {
                                        return (col.cell as any)({
                                          row: { original: row, index: idx, id: String(rowId) },
                                          getValue: () => col.accessorKey ? row[col.accessorKey] : undefined,
                                        });
                                      } catch {
                                        return null;
                                      }
                                    }
                                  }
                                  return col.accessorKey ? (row[col.accessorKey] as React.ReactNode) : null;
                                })()}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                    {subRowContent && (
                      <tr className="bg-slate-50 border-b border-app-muted/30">
                        <td colSpan={activeColCount} className="p-0">
                          {subRowContent}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="border-t border-slate-100 bg-white px-3 py-2">
          {pagination}
        </div>
      )}
    </div>
  );
}

// ── Advanced Table Skeleton Component ─────────────────────────────────────────
function TableSkeleton({
  rowCount = 5,
  showCheckbox,
  showRowNumber,
  visibleColumns,
}: {
  rowCount?: number;
  colCount: number;
  showCheckbox?: boolean;
  showRowNumber?: boolean;
  visibleColumns: { id: string }[];
}) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-slate-100 animate-pulse">
          {showCheckbox && (
            <td className="pl-3 pr-1 py-2 text-center">
              <div className="w-3.5 h-3.5 bg-slate-200/80 rounded-none mx-auto" />
            </td>
          )}
          {showRowNumber && (
            <td className="pl-1 pr-3 py-2 text-center">
              <div className="w-3.5 h-3 bg-slate-200/70 rounded-none mx-auto" />
            </td>
          )}
          {visibleColumns.map((col, cIdx) => (
            <td key={col.id || cIdx} className="px-3 py-2.5 align-middle">
              <div className="flex items-center gap-2">
                {cIdx === 0 && <div className="w-3.5 h-3.5 bg-slate-200/90 rounded-none shrink-0" />}
                <div
                  className={cn(
                    "h-3.5 bg-slate-200/80 rounded-none",
                    cIdx === 0
                      ? "w-2/3 max-w-[150px]"
                      : cIdx === 1
                      ? "w-1/2 max-w-[90px]"
                      : cIdx === 2
                      ? "w-3/4 max-w-[120px]"
                      : "w-1/3 max-w-[65px]"
                  )}
                />
              </div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ── Reusable Sub-Data-Table Component for Expandable Content ────────────────
export interface SubDataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => number | string;
  title?: React.ReactNode;
  emptyMessage?: string;
  headerAction?: React.ReactNode;
  isLoading?: boolean;
  expandable?: boolean | ((row: T) => boolean);
  renderSubRow?: (row: T) => React.ReactNode;
  showHeader?: boolean;
}

export function SubDataTable<T>({
  data,
  columns,
  getRowId,
  title,
  emptyMessage = "No child records found",
  headerAction,
  isLoading = false,
  expandable = false,
  renderSubRow,
  showHeader = false,
}: SubDataTableProps<T>) {
  return (
    <div className="py-2 px-3 pl-7 bg-slate-50 border-t border-b border-app-muted/30 space-y-1.5">
      {(title || headerAction) && (
        <div className="flex items-center justify-between py-0.5">
          {title ? (
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-app-dark" />
              <div className="text-[11px] font-black text-app-dark uppercase tracking-wider">
                {title}
              </div>
            </div>
          ) : <div />}
          {headerAction}
        </div>
      )}

      {isLoading || data.length > 0 ? (
        <DataTable<T>
          data={data}
          columns={columns}
          getRowId={getRowId}
          isLoading={isLoading}
          showCheckbox={false}
          showRowNumber={false}
          showHeader={showHeader}
          expandable={expandable}
          singleExpand={true}
          renderSubRow={renderSubRow}
        />
      ) : (
        <div className="py-2 px-3 bg-white border border-app-muted/20 text-[11px] font-semibold text-app-muted flex items-center justify-between">
          <span>{emptyMessage}</span>
          {headerAction}
        </div>
      )}
    </div>
  );
}

export default DataTable;
