/**
 * SearchOrCreate<T> — Generic reusable search-or-create component.
 *
 * Fully generic — works for any entity (Documents, Categories, Employees, etc.)
 * The caller provides:
 *   - fetchFn: async (query: string) => T[]   — how to search
 *   - renderItem: (item: T) => ReactNode       — how to render each result row
 *   - getKey: (item: T) => string | number     — unique key per item
 *   - getLabel: (item: T) => string            — label shown in input after selection
 *   - onSelect: (item: T) => void              — called when user picks an item
 *   - renderCreateForm?: (query, onCreated, onCancel) => ReactNode  — optional inline create form
 *   - excludeIds?: (string | number)[]         — items to hide from results
 *
 * The DocumentSearchOrCreate wrapper uses this with document-specific logic.
 */

import { useState, useRef, useEffect, type ReactNode } from "react";
import { Search, Plus, RefreshCcw, X, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

// ─── Debounce ─────────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay = 350): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ─── Props ────────────────────────────────────────────────────────────────────
export interface SearchOrCreateProps<T> {
  /** Unique query key prefix for TanStack Query caching */
  queryKey: string;
  /** Async function that fetches results for a given search string */
  fetchFn: (query: string) => Promise<T[]>;
  /** Render a single result row — receives the item */
  renderItem: (item: T, onSelect: (item: T) => void) => ReactNode;
  /** Returns a unique key for each item */
  getKey: (item: T) => string | number;
  /** Returns the display label shown in the input after selection */
  getLabel: (item: T) => string;
  /** Called when user selects an item from the list */
  onSelect: (item: T) => void;
  /** Optional: render an inline create form when user wants to create a new item */
  renderCreateForm?: (
    initialQuery: string,
    onCreated: (item: T) => void,
    onCancel: () => void
  ) => ReactNode;
  /** IDs to exclude from results (e.g. already-added items) */
  excludeKeys?: (string | number)[];
  /** Input placeholder */
  placeholder?: string;
  /** Label shown above the "create new" option */
  createLabel?: string;
  /** Icon shown in each result row — defaults to a generic circle */
  itemIcon?: ReactNode;
  /** Whether the parent is currently loading (e.g. attaching) */
  isLoading?: boolean;
  /** Called after selection + any post-select action is confirmed */
  onConfirmed?: () => void;
  /** Minimum query length before searching (default: 0 = search on focus) */
  minQueryLength?: number;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function SearchOrCreate<T>({
  queryKey,
  fetchFn,
  renderItem,
  getKey,
  getLabel,
  onSelect,
  renderCreateForm,
  excludeKeys = [],
  placeholder = "Search...",
  createLabel = "Create new",
  itemIcon,
  isLoading = false,
  minQueryLength = 0,
}: SearchOrCreateProps<T>) {
  const [query, setQuery]             = useState("");
  const [isOpen, setIsOpen]           = useState(false);
  const [showCreate, setShowCreate]   = useState(false);
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const debouncedQuery                = useDebounce(query, 350);
  const containerRef                  = useRef<HTMLDivElement>(null);
  const inputRef                      = useRef<HTMLInputElement>(null);

  const shouldFetch = debouncedQuery.length >= minQueryLength;

  const { data: results = [], isFetching } = useQuery({
    queryKey: [queryKey, "search", debouncedQuery],
    queryFn: () => fetchFn(debouncedQuery),
    enabled: shouldFetch,
    staleTime: 0,
  });

  const filtered = results.filter((item) => !excludeKeys.includes(getKey(item)));

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (item: T) => {
    setSelectedItem(item);
    setQuery(getLabel(item));
    setIsOpen(false);
    setShowCreate(false);
    onSelect(item);
  };

  const handleCreated = (item: T) => {
    setShowCreate(false);
    handleSelect(item);
  };

  const handleReset = () => {
    setSelectedItem(null);
    setQuery("");
    setIsOpen(false);
    setShowCreate(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* ── Input ── */}
      <div className="relative">
        <Search
          size={13}
          className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
            isFetching
              ? "text-[#1a56db] animate-pulse"
              : selectedItem
              ? "text-[#14532d]"
              : "text-slate-400"
          }`}
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setShowCreate(false);
            if (selectedItem) setSelectedItem(null);
          }}
          onFocus={() => {
            if (!selectedItem && shouldFetch) setIsOpen(true);
          }}
          placeholder={placeholder}
          readOnly={!!selectedItem}
          className={`w-full pl-8 pr-9 py-2.5 text-[12.5px] border outline-none transition-all placeholder:text-slate-400 ${
            selectedItem
              ? "bg-[#f0fdf4] border-[#86efac] text-[#14532d] font-semibold cursor-default"
              : "bg-white border-[#dde3ea] focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
          }`}
        />
        {(query || selectedItem) && (
          <button
            type="button"
            onClick={handleReset}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* ── Dropdown ── */}
      {isOpen && !selectedItem && !showCreate && (
        <div
          className="absolute z-[200] left-0 right-0 top-[calc(100%+3px)] bg-white border border-[#e2e8f0] overflow-hidden"
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)", maxHeight: 300, overflowY: "auto" }}
        >
          {/* Loading */}
          {isFetching && filtered.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-3 text-[12px] text-slate-400">
              <RefreshCcw size={12} className="animate-spin text-[#1a56db]" />
              Searching...
            </div>
          ) : filtered.length > 0 ? (
            <>
              {/* Count header */}
              <div className="px-3 py-1.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {filtered.length} result{filtered.length !== 1 ? "s" : ""}
                  {query && ` for "${query}"`}
                </p>
              </div>

              {/* Results */}
              {filtered.map((item) => (
                <div key={getKey(item)}>
                  {renderItem(item, handleSelect)}
                </div>
              ))}

              {/* Create new option */}
              {renderCreateForm && (
                <button
                  type="button"
                  onClick={() => { setIsOpen(false); setShowCreate(true); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#eef3fb] transition-colors text-left border-t border-[#e2e8f0]"
                >
                  <div className="w-7 h-7 bg-[#1a56db] flex items-center justify-center shrink-0">
                    <Plus size={12} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-[#1a56db]">{createLabel}</p>
                    <p className="text-[10px] text-slate-400">Not in the list? Add it now.</p>
                  </div>
                </button>
              )}
            </>
          ) : (
            /* No results */
            <div className="px-4 py-4">
              <p className="text-[12px] text-slate-500 mb-3">
                {query ? `No results for "${query}"` : "No items available"}
              </p>
              {renderCreateForm && (
                <button
                  type="button"
                  onClick={() => { setIsOpen(false); setShowCreate(true); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors"
                >
                  <Plus size={11} /> {createLabel}{query ? ` "${query}"` : ""}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Inline create form ── */}
      {showCreate && renderCreateForm && (
        <div className="mt-2">
          {renderCreateForm(
            query,
            handleCreated,
            () => { setShowCreate(false); setQuery(""); }
          )}
        </div>
      )}
    </div>
  );
}
