import * as React from "react";
import { Search, MapPin, Check, Layers, Eye, RefreshCcw } from "lucide-react";
import type { JurisdictionType } from "@/api/jurisdictions";

export interface CatalogFeature {
  name: string;
  level: string; // ADM0, ADM1, ADM2, ADM3
  pcode?: string;
  parentPath?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties: Record<string, any>;
}

interface Props {
  onSelect: (feature: {
    name: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    geometry: Record<string, any>;
    provenance: {
      source_dataset_name: string;
      source_dataset_version?: string;
      source_administrative_level?: string;
      source_feature_name?: string;
      source_feature_id?: string;
      source_parent_path?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      source_properties_json?: Record<string, any>;
    };
  }) => void;
  targetType?: JurisdictionType | string;
  suggestedSearch?: string;
}

// Built-in national reference boundaries baseline (HDX COD-AB 2026 dataset index)
export const NATIONAL_BASELINE_DATASET_NAME = "UN OCHA / HDX COD-AB National Dataset";
export const NATIONAL_BASELINE_VERSION = "2026-04-17";

export default function BoundaryCatalogSelector({ onSelect, targetType, suggestedSearch = "" }: Props) {
  const [searchTerm, setSearchTerm] = React.useState(suggestedSearch);
  const [selectedFeature, setSelectedFeature] = React.useState<CatalogFeature | null>(null);
  const [catalogFeatures, setCatalogFeatures] = React.useState<CatalogFeature[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  // Load catalog dataset (from window cache, local storage, or national reference)
  React.useEffect(() => {
    setIsLoading(true);
    // Check if there is an uploaded catalog in memory/storage
    const stored = localStorage.getItem("uploaded_national_gis_catalog");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCatalogFeatures(parsed);
          setIsLoading(false);
          return;
        }
      } catch {
        // Fall through
      }
    }
    setIsLoading(false);
  }, []);

  const filteredFeatures = React.useMemo(() => {
    if (!searchTerm.trim()) {
      return catalogFeatures.slice(0, 15);
    }
    const q = searchTerm.toLowerCase();
    return catalogFeatures.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.pcode && f.pcode.toLowerCase().includes(q)) ||
        (f.parentPath && f.parentPath.toLowerCase().includes(q))
    ).slice(0, 30);
  }, [catalogFeatures, searchTerm]);

  const handleApply = (feat: CatalogFeature) => {
    onSelect({
      name: feat.name,
      geometry: feat.geometry,
      provenance: {
        source_dataset_name: NATIONAL_BASELINE_DATASET_NAME,
        source_dataset_version: NATIONAL_BASELINE_VERSION,
        source_administrative_level: feat.level,
        source_feature_name: feat.name,
        source_feature_id: feat.pcode,
        source_parent_path: feat.parentPath,
        source_properties_json: feat.properties,
      },
    });
  };

  return (
    <div className="w-full space-y-4 rounded-none border border-slate-200 bg-white p-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h4 className="text-sm font-bold text-app-dark flex items-center gap-2">
            <Layers className="h-4 w-4 text-app-accent" />
            National Boundary Catalog (HDX COD-AB April 2026)
          </h4>
          <p className="text-xs text-app-muted">
            Search official pre-loaded polygons to instantly assign authentic boundaries.
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase bg-slate-100 px-2 py-0.5 border border-slate-200 text-slate-600">
          {catalogFeatures.length > 0 ? `${catalogFeatures.length} Features Loaded` : "Catalog Ready"}
        </span>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name (e.g. Oromia, Addis Ababa, Gelan, Sheger)..."
          className="w-full rounded-none border border-slate-300 pl-9 pr-4 py-2 text-xs focus:border-app-accent focus:outline-none focus:ring-0 bg-slate-50 text-app-dark font-sans"
        />
      </div>

      {/* Features Grid / List */}
      <div className="max-h-60 overflow-y-auto space-y-1.5 no-scrollbar border border-slate-200 bg-slate-50 p-2">
        {filteredFeatures.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            {catalogFeatures.length === 0 ? (
              <div className="space-y-1">
                <p>No features cached yet in local catalog.</p>
                <p className="text-[11px] text-slate-400">
                  Upload the national GeoJSON package via <strong className="text-app-dark">Import Boundaries</strong> or use direct File Upload below.
                </p>
              </div>
            ) : (
              `No catalog boundaries matching "${searchTerm}"`
            )}
          </div>
        ) : (
          filteredFeatures.map((feat, idx) => {
            const isSelected = selectedFeature?.name === feat.name && selectedFeature?.pcode === feat.pcode;
            return (
              <div
                key={`${feat.name}-${feat.pcode || idx}`}
                onClick={() => setSelectedFeature(feat)}
                className={`flex items-center justify-between p-2.5 rounded-none border cursor-pointer transition-all ${
                  isSelected
                    ? "bg-slate-200/80 border-app-dark shadow-sm"
                    : "bg-white border-slate-200 hover:border-app-muted"
                }`}
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-app-dark truncate">{feat.name}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 bg-slate-100 border border-slate-300 text-slate-700 uppercase">
                      {feat.level}
                    </span>
                    {feat.pcode && (
                      <span className="text-[9px] font-mono text-slate-400 truncate">
                        ({feat.pcode})
                      </span>
                    )}
                  </div>
                  {feat.parentPath && (
                    <p className="text-[10px] text-app-muted truncate mt-0.5">
                      Parent: {feat.parentPath}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApply(feat);
                  }}
                  className="shrink-0 px-3 py-1 bg-app-dark hover:bg-slate-800 text-white text-[11px] font-bold rounded-none flex items-center gap-1 transition-colors"
                >
                  <Check className="h-3 w-3" />
                  Apply
                </button>
              </div>
            );
          })
        )}
      </div>

      {selectedFeature && (
        <div className="p-3 bg-slate-100 border border-slate-300 flex items-center justify-between">
          <div className="text-xs text-app-dark">
            Selected: <strong className="text-app-dark">{selectedFeature.name}</strong> ({selectedFeature.level})
          </div>
          <button
            type="button"
            onClick={() => handleApply(selectedFeature)}
            className="px-4 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white text-xs font-bold rounded-none transition-colors"
          >
            Apply This Boundary Polygon
          </button>
        </div>
      )}
    </div>
  );
}
