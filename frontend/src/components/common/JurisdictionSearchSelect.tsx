import * as React from "react";
import { Search, MapPin, X, Check, ChevronDown, Layers, Crosshair } from "lucide-react";
import { useJurisdictions } from "@/hooks/useJurisdictions";
import type { Jurisdiction } from "@/api/jurisdictions";

interface Props {
  value?: number | string | null;
  onChange: (jurisdiction: Jurisdiction | null) => void;
  onFocusOnMap?: (jurisdiction: Jurisdiction) => void;
  label?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
}

export default function JurisdictionSearchSelect({
  value,
  onChange,
  onFocusOnMap,
  label = "Administrative Jurisdiction / Scope",
  required = false,
  error,
  placeholder = "Search jurisdiction by name, code, or hierarchy e.g. Addis Ababa, Bole, Woreda 03...",
  disabled = false,
}: Props) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const { data: jurisdictionsRes, isLoading } = useJurisdictions({
    all: true,
    per_page: 1000,
  });

  const allJurisdictions: Jurisdiction[] = React.useMemo(() => {
    return jurisdictionsRes?.data || [];
  }, [jurisdictionsRes]);

  // Selected jurisdiction record
  const selectedJurisdiction = React.useMemo(() => {
    if (!value) return null;
    return allJurisdictions.find((j) => String(j.id) === String(value) || j.public_id === String(value)) || null;
  }, [value, allJurisdictions]);

  // Close dropdown on outside click
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered jurisdictions based on search query
  const filteredJurisdictions = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) {
      // Default: show all sorted by level/hierarchy
      return allJurisdictions.slice(0, 100);
    }

    return allJurisdictions.filter((j) => {
      const matchName = j.name.toLowerCase().includes(q);
      const matchCode = j.code ? j.code.toLowerCase().includes(q) : false;
      const matchType = j.type ? j.type.toLowerCase().replace(/_/g, " ").includes(q) : false;
      const matchPath = j.full_path ? j.full_path.toLowerCase().includes(q) : false;
      return matchName || matchCode || matchType || matchPath;
    });
  }, [allJurisdictions, searchQuery]);

  const handleSelect = (jur: Jurisdiction) => {
    onChange(jur);
    setIsOpen(false);
    setSearchQuery("");
    if (onFocusOnMap) {
      onFocusOnMap(jur);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
  };

  const formatPath = (pathStr?: string | null) => {
    if (!pathStr) return null;
    return pathStr.split(" / ").join(" → ");
  };

  return (
    <div className="space-y-1.5 font-sans" ref={dropdownRef}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-[12px] font-bold text-app-dark uppercase tracking-wider block">
            {label} {required && <span className="text-app-accent">*</span>}
          </label>
          {selectedJurisdiction && onFocusOnMap && (
            <button
              type="button"
              onClick={() => onFocusOnMap(selectedJurisdiction)}
              className="text-[10.5px] font-bold text-app-accent hover:text-app-accent-dark flex items-center gap-1 transition-colors uppercase tracking-wider cursor-pointer"
              title="Fly map directly to this jurisdiction's boundary or centroid"
            >
              <Crosshair size={12} />
              <span>Center Map Here</span>
            </button>
          )}
        </div>
      )}

      {/* Main Select Button / Trigger */}
      <div className="relative">
        <div
          onClick={() => {
            if (!disabled) {
              setIsOpen((prev) => !prev);
              setTimeout(() => searchInputRef.current?.focus(), 50);
            }
          }}
          className={`min-h-[42px] px-3 py-2 bg-white border flex items-center justify-between gap-2 cursor-pointer transition-all rounded-none ${
            error
              ? "border-app-accent"
              : isOpen
              ? "border-app-dark ring-1 ring-app-dark"
              : "border-slate-300 hover:border-slate-400"
          } ${disabled ? "opacity-60 cursor-not-allowed bg-slate-50" : ""}`}
        >
          {selectedJurisdiction ? (
            <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
              <MapPin size={14} className="text-app-accent shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-xs text-app-dark truncate">
                    {selectedJurisdiction.name}
                  </span>
                  {selectedJurisdiction.code && (
                    <span className="font-mono text-[10px] font-semibold text-slate-500 px-1 bg-slate-100 border border-slate-200">
                      {selectedJurisdiction.code}
                    </span>
                  )}
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 bg-slate-100 text-slate-600 border border-slate-200">
                    {selectedJurisdiction.type?.replace(/_/g, " ")}
                  </span>
                </div>
                {selectedJurisdiction.full_path && (
                  <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                    {formatPath(selectedJurisdiction.full_path)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Search size={14} />
              <span>{placeholder}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {selectedJurisdiction && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Clear selection"
              >
                <X size={13} />
              </button>
            )}
            <ChevronDown
              size={15}
              className={`text-slate-400 transition-transform ${isOpen ? "rotate-180 text-app-dark" : ""}`}
            />
          </div>
        </div>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-300 shadow-xl rounded-none max-h-80 flex flex-col font-sans animate-fadeIn">
            {/* Search Input */}
            <div className="p-2 border-b border-slate-200 bg-slate-50 shrink-0">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type to filter e.g. Addis Ababa, Bole, Woreda..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-300 text-app-dark placeholder-slate-400 focus:outline-hidden focus:border-app-dark rounded-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Jurisdictions Results List */}
            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {isLoading ? (
                <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                  <div className="w-4 h-4 border-2 border-app-accent border-t-transparent animate-spin mx-auto" />
                  <p>Loading administrative hierarchy...</p>
                </div>
              ) : filteredJurisdictions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                  <Layers size={18} className="mx-auto text-slate-400" />
                  <p className="font-bold">No matching jurisdictions found</p>
                  <p className="text-[10.5px] text-slate-400">Try searching for a city, sub-city, or woreda name</p>
                </div>
              ) : (
                filteredJurisdictions.map((jur) => {
                  const isSelected = selectedJurisdiction?.id === jur.id;
                  return (
                    <div
                      key={jur.id}
                      onClick={() => handleSelect(jur)}
                      className={`p-2.5 transition-colors cursor-pointer flex items-center justify-between gap-3 text-left ${
                        isSelected
                          ? "bg-slate-100 border-l-[3.5px] border-app-muted text-app-dark"
                          : "hover:bg-slate-50 border-l-[3.5px] border-transparent"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-app-dark">
                            {jur.name}
                          </span>
                          {jur.code && (
                            <span className="font-mono text-[9.5px] font-semibold text-slate-500 px-1 bg-slate-100 border border-slate-200">
                              {jur.code}
                            </span>
                          )}
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 bg-slate-100 text-slate-600 border border-slate-200">
                            {jur.type?.replace(/_/g, " ")}
                          </span>
                        </div>
                        {jur.full_path && (
                          <p className="text-[10px] text-slate-500 font-mono truncate">
                            {formatPath(jur.full_path)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isSelected && (
                          <span className="w-5 h-5 bg-app-dark text-white flex items-center justify-center text-[10px] rounded-none">
                            <Check size={12} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Summary */}
            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
              <span>{filteredJurisdictions.length} unit(s) available</span>
              <span className="font-mono text-app-accent">Select to center map camera</span>
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-[11px] text-app-accent font-semibold">{error}</p>}
    </div>
  );
}
