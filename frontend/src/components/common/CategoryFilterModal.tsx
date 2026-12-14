import * as React from "react";
import { X, Search, ChevronRight, ChevronDown, Check, Layers, FolderOpen, Tag } from "lucide-react";
import type { PropertyCategory } from "@/api/propertyCategories";

interface CategoryFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCategoryId?: number;
  selectedTypeId?: number;
  onSelectCategoryOrType: (categoryId?: number, typeId?: number, label?: string) => void;
  categories?: PropertyCategory[];
  isLoading?: boolean;
}

export default function CategoryFilterModal({
  isOpen,
  onClose,
  selectedCategoryId,
  selectedTypeId,
  onSelectCategoryOrType,
  categories = [],
  isLoading = false,
}: CategoryFilterModalProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [expandedCategoryIds, setExpandedCategoryIds] = React.useState<number[]>([]);

  React.useEffect(() => {
    if (categories.length > 0) {
      setExpandedCategoryIds(categories.map((c) => c.id));
    }
  }, [categories]);

  if (!isOpen) return null;

  const toggleExpand = (id: number) => {
    setExpandedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredCategories = categories.filter((cat) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const matchesCat = cat.name.toLowerCase().includes(term) || cat.code.toLowerCase().includes(term);
    const matchesSub = cat.property_types?.some((pt) => pt.name.toLowerCase().includes(term) || pt.code.toLowerCase().includes(term));
    return matchesCat || matchesSub;
  });

  return (
    <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white border border-[#2b2d42]/30 shadow-2xl w-full max-w-md rounded-none overflow-hidden flex flex-col max-h-[70vh]">
        
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#2b2d42] text-white border-b border-[#8d99ae]/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-app-accent" />
            <div>
              <h3 className="text-[12px] font-black uppercase tracking-wider text-white">
                Property Category & Subtype Hierarchy
              </h3>
              <p className="text-[10.5px] text-[#edf2f4]/70 font-medium">
                Filter property records by category or specific structural subtype.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-app-muted hover:text-white hover:bg-white/10 transition-colors cursor-pointer rounded-none"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search Toolbar */}
        <div className="p-3 bg-slate-50 border-b border-[#edf2f4] shrink-0">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search category or subtype (e.g. Residential, Private House)..."
              className="w-full pl-8 pr-2.5 py-1.5 border border-[#8d99ae]/40 text-[11.5px] outline-none focus:border-[#ef233c] bg-white font-medium rounded-none"
            />
          </div>
        </div>

        {/* Tree List Body */}
        <div className="p-3 overflow-y-auto space-y-1 flex-1 no-scrollbar">
          
          {/* Top All Categories option */}
          <div
            onClick={() => {
              onSelectCategoryOrType(undefined, undefined, undefined);
              onClose();
            }}
            className={`flex items-center justify-between px-3 py-2 text-[12px] border transition-all cursor-pointer rounded-none mb-2 ${
              !selectedCategoryId && !selectedTypeId
                ? "bg-slate-100 border-l-[3.5px] border-[#8d99ae] text-app-dark font-extrabold shadow-xs"
                : "bg-white border-[#edf2f4] hover:bg-slate-50 text-app-dark"
            }`}
          >
            <div className="flex items-center gap-2">
              <FolderOpen size={14} className="text-app-accent" />
              <span>All Property Categories</span>
            </div>
            {!selectedCategoryId && !selectedTypeId && (
              <span className="text-[10px] font-bold text-app-success bg-emerald-50 px-2 py-0.5 border border-emerald-200 uppercase">
                Active Filter
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-[12px] text-app-muted font-medium">
              Loading category hierarchy...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="py-8 text-center text-[12px] text-app-muted font-medium">
              No matching categories or subtypes found.
            </div>
          ) : (
            filteredCategories.map((cat) => {
              const isCatSelected = selectedCategoryId === cat.id && !selectedTypeId;
              const isExpanded = expandedCategoryIds.includes(cat.id);
              const subtypes = cat.property_types ?? [];
              const hasSubtypes = subtypes.length > 0;

              return (
                <div key={cat.id} className="select-none">
                  {/* Category Parent Node */}
                  <div
                    onClick={() => {
                      onSelectCategoryOrType(cat.id, undefined, cat.name);
                      onClose();
                    }}
                    className={`flex items-center justify-between px-3 py-2 text-[12px] border transition-all cursor-pointer rounded-none my-1 ${
                      isCatSelected
                        ? "bg-slate-100 border-l-[3.5px] border-[#8d99ae] text-app-dark font-extrabold shadow-xs"
                        : "bg-white border-[#edf2f4] hover:bg-slate-50 text-app-dark"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {hasSubtypes ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(cat.id);
                          }}
                          className="p-0.5 text-app-muted hover:text-app-dark shrink-0"
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      ) : (
                        <span className="w-3.5 shrink-0" />
                      )}

                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-app-dark uppercase shrink-0 border border-[#8d99ae]/20">
                        CAT
                      </span>

                      <span className={`truncate ${isCatSelected ? "font-black" : "font-bold"}`}>
                        {cat.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-2">
                      <span className="font-mono text-[10px] text-app-muted font-bold">
                        {subtypes.length} Subtypes
                      </span>
                      {isCatSelected && (
                        <div className="w-4 h-4 bg-app-success text-white flex items-center justify-center rounded-none shadow-xs">
                          <Check size={11} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Subtypes Child Nodes */}
                  {hasSubtypes && isExpanded && (
                    <div className="border-l border-dashed border-[#8d99ae]/40 ml-4 pl-1 space-y-1">
                      {subtypes.map((sub) => {
                        const isSubSelected = selectedTypeId === sub.id;
                        return (
                          <div
                            key={sub.id}
                            onClick={() => {
                              onSelectCategoryOrType(cat.id, sub.id, `${cat.name} → ${sub.name}`);
                              onClose();
                            }}
                            className={`flex items-center justify-between px-3 py-1.5 text-[11.5px] border transition-all cursor-pointer rounded-none ${
                              isSubSelected
                                ? "bg-slate-100 border-l-[3.5px] border-[#8d99ae] text-app-dark font-black shadow-xs"
                                : "bg-white border-[#edf2f4] hover:bg-slate-50 text-app-dark"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-app-muted font-mono text-[10px] shrink-0">└─</span>
                              <Tag size={12} className="text-app-accent shrink-0" />
                              <span className={`truncate ${isSubSelected ? "font-black" : "font-medium"}`}>
                                {sub.name}
                              </span>
                            </div>

                            {isSubSelected && (
                              <div className="w-4 h-4 bg-app-success text-white flex items-center justify-center rounded-none shadow-xs shrink-0">
                                <Check size={11} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-50 border-t border-[#edf2f4] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectCategoryOrType(undefined, undefined, undefined);
              onClose();
            }}
            className="px-3 py-1.5 text-[11px] font-bold text-app-accent border border-[#ef233c]/40 hover:bg-red-50 transition-colors cursor-pointer rounded-none uppercase tracking-wider"
          >
            Clear Category Filter
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-[11px] font-bold text-white bg-[#2b2d42] hover:bg-[#ef233c] transition-colors cursor-pointer rounded-none uppercase tracking-wider"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
