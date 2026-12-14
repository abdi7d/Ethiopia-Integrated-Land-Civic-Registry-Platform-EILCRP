import * as React from "react";
import { useJurisdictions } from "../../../hooks/useJurisdictions";
import { jurisdictionApi, type Jurisdiction } from "../../../api/jurisdictions";
import { ChevronRight, RefreshCcw } from "lucide-react";

import { useSystemRoot } from "../../../hooks/useSystemSettings";

interface CascadingJurisdictionSelectProps {
  onSelectionComplete: (jurisdictionId: number | null) => void;
  initialJurisdictionId?: number | null;
  isRequired?: boolean;
}

export function CascadingJurisdictionSelect({ onSelectionComplete, initialJurisdictionId, isRequired = false }: CascadingJurisdictionSelectProps) {
  // Store the path of selected jurisdictions
  // path[0] = country, path[1] = region, etc.
  const [selectedPath, setSelectedPath] = React.useState<Jurisdiction[]>([]);
  const { data: systemRoot } = useSystemRoot();

  // Pre-fill path when initialJurisdictionId changes
  React.useEffect(() => {
    if (!initialJurisdictionId) return;
    let isMounted = true;
    const loadChain = async () => {
      const chain: Jurisdiction[] = [];
      let currId: number | null = initialJurisdictionId;
      while (currId && chain.length < 12) {
        try {
          const jur = await jurisdictionApi.getById(currId);
          chain.unshift(jur);
          currId = jur.parent_id ?? jur.parent?.id ?? null;
        } catch {
          break;
        }
      }
      if (isMounted && chain.length > 0) {
        setSelectedPath(chain);
      }
    };
    loadChain();
    return () => { isMounted = false; };
  }, [initialJurisdictionId]);

  // The final selected ID (deepest)
  const finalId = selectedPath.length > 0 ? selectedPath[selectedPath.length - 1].id : null;

  React.useEffect(() => {
    onSelectionComplete(finalId);
  }, [finalId, onSelectionComplete]);

  // The root jurisdiction is systemRoot
  const rootJurisdiction = systemRoot;

  React.useEffect(() => {
    if (rootJurisdiction && selectedPath.length === 0) {
      setSelectedPath([rootJurisdiction]);
    }
  }, [rootJurisdiction, selectedPath.length]);

  return (
    <div className="space-y-4">
      {/* We skip rendering a dropdown for the root itself (Ethiopia) */}

      {/* Render subsequent dropdowns based on selections */}
      {selectedPath.map((jur, index) => (
        <DropdownLevel
          key={jur.id}
          level={index + 1}
          parentId={jur.id}
          selectedId={selectedPath[index + 1]?.id || ""}
          isRequired={isRequired}
          onSelect={(childJur) => {
            if (!childJur) {
              // Cut the path back to the current level
              setSelectedPath(prev => prev.slice(0, index + 1));
            } else {
              // Replace anything after the current level with the new selection
              setSelectedPath(prev => [...prev.slice(0, index + 1), childJur]);
            }
          }}
        />
      ))}
    </div>
  );
}

function DropdownLevel({
  level,
  parentId,
  selectedId,
  isRequired,
  onSelect
}: {
  level: number;
  parentId: number | null;
  selectedId: number | string;
  isRequired?: boolean;
  onSelect: (jur: Jurisdiction | null) => void;
}) {
  const { data, isLoading } = useJurisdictions({
    parent_id: parentId,
    per_page: 100,
  });

  const jurisdictions = data?.data || [];

  // If we are at level > 0 and there are no children, we don't render a dropdown.
  if (!isLoading && level > 0 && jurisdictions.length === 0) {
    return null;
  }

  const TYPE_LABELS: Record<string, string> = {
    country:        "Country / Biyya",
    region:         "Region / Naannoo",
    chartered_city: "Chartered City / Magaalaa Heera",
    zone:           "Zone / Zooni",
    city:           "City / Magaalaa",
    sub_city:       "Sub-city / Aanaa Magaalaa",
    woreda:         "Woreda / Aanaa",
    sector_zone:    "Sector Zone / Sectoral-Zonii",
    kebele:         "Kebele / Ganda",
    got:            "Got / Armi-Gotii",
    garee:          "Garee / Garee Xiqqaa",
    blokii:         "Block / Blokii ⛔",
    block:          "Block / Blokii ⛔",
  };

  const getLabel = () => {
    if (jurisdictions.length > 0) {
      const uniqueTypes = Array.from(new Set(jurisdictions.map(j => j.type)));
      return uniqueTypes.map(t => TYPE_LABELS[t] ?? t.replace("_", " ")).join("  ·  ");
    }
    return "Next Level";
  };

  return (
    <div className="flex items-center gap-3">
      {level > 1 && <ChevronRight size={16} className="text-slate-300 shrink-0" />}
      <div className="flex-1 space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          {isLoading ? "Loading..." : getLabel()}
          {isRequired && <span className="text-red-500 ml-1">*</span>}
        </label>
        <div className="relative">
          <select
            value={selectedId}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                onSelect(null);
              } else {
                const jur = jurisdictions.find(j => j.id === Number(val));
                if (jur) onSelect(jur);
              }
            }}
            disabled={isLoading}
            className="w-full border border-[#e2e8f0] px-3 py-2.5 text-[12.5px] outline-none focus:border-[#1a56db] bg-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed appearance-none"
          >
            <option value="">-- Select --</option>
            {jurisdictions.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}  ({TYPE_LABELS[j.type] ?? j.type.replace("_", " ")})
              </option>
            ))}
          </select>
          {isLoading && (
            <RefreshCcw size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 animate-spin pointer-events-none" />
          )}
          {!isLoading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              ▼
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
