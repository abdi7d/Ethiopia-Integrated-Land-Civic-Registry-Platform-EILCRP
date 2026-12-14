/**
 * TableToolbar — search input + column toggle + record count.
 * Used above every admin data table.
 *
 * Usage:
 *   <TableToolbar
 *     searchValue={searchValue}
 *     onSearchChange={setSearchValue}
 *     searchPlaceholder="Search categories..."
 *     totalCount={totalCount}
 *     filteredCount={filteredCount}
 *     columnToggle={<ColumnToggleMenu columns={toggleCols} />}
 *   />
 */

import { Search } from "lucide-react";
import type { ReactNode } from "react";

interface TableToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  totalCount: number;
  filteredCount: number;
  /** Pass a <ColumnToggleMenu /> or any other control */
  columnToggle?: ReactNode;
  /** Any extra controls to render between count and column toggle */
  extra?: ReactNode;
}

export function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  totalCount,
  filteredCount,
  columnToggle,
  extra,
}: TableToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
      {/* Search */}
      <div className="relative flex-1 max-w-xs">
        <Search
          size={13}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-8 pr-3 py-2 text-[12.5px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 transition-all placeholder:text-slate-400"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 ml-auto">
        <span className="text-[11px] text-slate-400">
          {filteredCount} of {totalCount} records
        </span>
        {extra}
        {columnToggle}
      </div>
    </div>
  );
}
