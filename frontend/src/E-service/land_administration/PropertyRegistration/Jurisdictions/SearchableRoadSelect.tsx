import * as React from "react";
import { Search, ChevronDown, CheckCircle2, X } from "lucide-react";

export interface SearchableRoadSelectProps {
  roads: any[];
  value?: string | number;
  onChange: (val: string) => void;
}

export function SearchableRoadSelect({
  roads,
  value,
  onChange,
}: SearchableRoadSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedRoad = React.useMemo(() => {
    if (!value) return null;
    return roads.find((r) => String(r.id) === String(value));
  }, [roads, value]);

  const filteredRoads = React.useMemo(() => {
    if (!search.trim()) return roads;
    const term = search.toLowerCase();
    return roads.filter(
      (r) =>
        r.name?.toLowerCase().includes(term) ||
        r.road_type?.toLowerCase().includes(term) ||
        r.code?.toLowerCase().includes(term)
    );
  }, [roads, search]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex-1 flex items-center justify-between border border-app-muted/60 bg-white px-3.5 py-2.5 text-[12.5px] text-left outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 rounded-none cursor-pointer"
        >
          <span className={selectedRoad ? "text-app-dark font-semibold" : "text-app-muted"}>
            {selectedRoad ? `${selectedRoad.name} (${selectedRoad.road_type.toUpperCase()})` : "No specific road (Unassigned)"}
          </span>
          <ChevronDown size={14} className={`text-app-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="p-2 text-app-accent hover:text-white bg-slate-100 hover:bg-app-accent shrink-0 cursor-pointer rounded-none transition-colors"
            title="Clear selected road"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-app-dark shadow-xl z-50 rounded-none overflow-hidden">
          <div className="p-2 border-b border-[#edf2f4] bg-slate-50 flex items-center gap-2">
            <Search size={13} className="text-app-muted shrink-0" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search road by name or type..."
              className="w-full text-[12px] bg-transparent outline-none text-app-dark placeholder:text-app-muted/60"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} className="text-app-muted hover:text-app-dark cursor-pointer">
                <X size={12} />
              </button>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-[#edf2f4] text-[12px]">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-slate-100 flex items-center justify-between cursor-pointer ${
                !value ? "bg-slate-100 font-semibold text-app-dark" : "text-app-dark"
              }`}
            >
              <span>No specific road (Unassigned)</span>
              {!value && <CheckCircle2 size={12} className="text-app-success" />}
            </button>

            {filteredRoads.length > 0 ? (
              filteredRoads.map((r) => {
                const isSelected = String(r.id) === String(value);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onChange(String(r.id));
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 hover:bg-slate-100 flex items-center justify-between cursor-pointer ${
                      isSelected ? "bg-slate-100 font-bold text-app-dark border-l-[3.5px] border-app-muted" : "text-app-dark"
                    }`}
                  >
                    <div>
                      <span className="font-semibold">{r.name}</span>
                      <span className="ml-2 text-[10px] uppercase px-1.5 py-0.5 bg-slate-100 text-app-dark font-mono rounded-none">
                        {r.road_type}
                      </span>
                    </div>
                    {isSelected && <CheckCircle2 size={12} className="text-app-success shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-app-muted italic text-[11px]">No roads found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SearchableRoadSelect;
