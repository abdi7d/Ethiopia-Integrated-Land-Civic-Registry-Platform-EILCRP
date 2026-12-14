import React from "react";
import { Building2, Plus, Pencil } from "lucide-react";
import type { PropertyCategory, PropertyType } from "@/api/propertyCategories";
import { useTrilingual } from "@/store/useLanguageStore";

interface CategoryListPanelProps {
  categories: PropertyCategory[];
  types: PropertyType[];
  selectedCatId: number | null;
  onSelectCategory: (id: number) => void;
  onAddCategory: () => void;
  onEditCategory: (category: PropertyCategory) => void;
  onDeleteCategory: (category: PropertyCategory) => void;
}

export default function CategoryListPanel({
  categories,
  types,
  selectedCatId,
  onSelectCategory,
  onAddCategory,
  onEditCategory,
}: CategoryListPanelProps) {
  const { t } = useTrilingual();

  return (
    <div className="bg-white border border-app-muted/30 p-3 space-y-3 sticky top-4 shadow-2xs rounded-none">
      {/* Categories Header — Single Row, Thin Action Button */}
      <div className="flex items-center justify-between gap-2 border-b border-[#edf2f4] pb-2.5 bg-transparent">
        <span className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5 truncate">
          <Building2 size={13} className="text-app-dark shrink-0" />
          <span>{t("Categories", "ምድቦች", "Ramaddii")} ({categories.length})</span>
        </span>
        <button
          type="button"
          onClick={onAddCategory}
          className="flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider shadow-2xs whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus size={12} /> {t("Add Category", "ምድብ መዝግብ", "Ramaddii Dabali")}
        </button>
      </div>

      {/* Scrollable Categories List */}
      <div className="space-y-1.5 max-h-[calc(100vh-220px)] overflow-y-auto pr-0.5 no-scrollbar scrollbar-none">
        {categories.length === 0 ? (
          <p className="text-[11px] text-app-muted font-semibold text-center py-6">
            {t("No categories yet.", "ምንም ምድቦች አልተገኙም።", "Ramaddiin tokkollee hin jiru.")}
          </p>
        ) : (
          categories.map((cat) => {
            const isSelected = selectedCatId === cat.id;
            const subCount = types.filter(
              (tItem) => tItem.category_id === cat.id || tItem.category?.id === cat.id
            ).length;

            return (
              <div
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`group w-full flex items-center justify-between p-2.5 text-left transition-all rounded-none cursor-pointer border ${
                  isSelected
                    ? "bg-slate-100 border-[#cbd5e1] border-l-[3.5px] border-l-[#669BBC] text-app-dark font-bold shadow-2xs"
                    : "bg-white hover:bg-slate-50 border-slate-200/60 hover:border-slate-300 text-app-muted border-l-[3.5px] border-l-transparent"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[12px] font-bold truncate block leading-tight ${
                        isSelected ? "text-app-dark" : "text-app-dark/90"
                      }`}
                    >
                      {t(cat.name, cat.name_am ?? undefined, cat.name_om ?? undefined)}
                    </span>
                    {!cat.is_active && (
                      <span className="text-[9px] font-mono font-bold px-1 py-0.2 bg-slate-100 text-app-muted uppercase">
                        {t("Inactive", "ቦዝኗል", "Hojii Dhaabe")}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[9.5px] text-app-muted block uppercase mt-0.5">
                    {cat.code}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-none ${
                      isSelected
                        ? "bg-app-dark text-white"
                        : "bg-slate-100 text-app-dark/70 group-hover:bg-[#cbd5e1] group-hover:text-app-dark"
                    }`}
                  >
                    {subCount}
                  </span>

                  {/* Edit Category Trigger */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditCategory(cat);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-app-muted hover:text-app-accent hover:bg-white border border-app-muted/30 rounded-none cursor-pointer transition-all"
                    title={t("Edit Category", "ምድብ አርትዕ", "Ramaddii Gulaali")}
                  >
                    <Pencil size={11} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
