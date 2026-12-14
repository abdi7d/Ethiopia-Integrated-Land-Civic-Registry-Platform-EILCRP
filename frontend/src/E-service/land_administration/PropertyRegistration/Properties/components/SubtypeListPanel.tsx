import React, { useState, useMemo } from "react";
import { Building2, Plus, SlidersHorizontal, Trash2, Pencil } from "lucide-react";
import type { PropertyCategory, PropertyType } from "@/api/propertyCategories";
import { RowActionsMenu, type RowAction } from "@/E-service/land_administration/shared/RowActionsMenu";
import { TablePagination } from "@/E-service/land_administration/shared/TablePagination";
import { useTrilingual } from "@/store/useLanguageStore";

interface SubtypeListPanelProps {
  activeCategory: PropertyCategory | null;
  subtypes: PropertyType[];
  onAddSubtype: () => void;
  onEditSubtype: (type: PropertyType) => void;
  onDeleteSubtype: (type: PropertyType) => void;
  onManageSchema: (type: PropertyType) => void;
}

export default function SubtypeListPanel({
  activeCategory,
  subtypes,
  onAddSubtype,
  onEditSubtype,
  onDeleteSubtype,
  onManageSchema,
}: SubtypeListPanelProps) {
  const { t } = useTrilingual();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Pagination slicing
  const total = subtypes.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, lastPage);

  const paginatedSubtypes = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return subtypes.slice(start, start + perPage);
  }, [subtypes, currentPage, perPage]);

  const paginationMeta = {
    current_page: currentPage,
    last_page: lastPage,
    per_page: perPage,
    total,
    from: total === 0 ? 0 : (currentPage - 1) * perPage + 1,
    to: Math.min(total, currentPage * perPage),
  };

  if (!activeCategory) {
    return (
      <div className="text-center py-12 border border-dashed border-app-muted/30 p-6">
        <p className="text-[12.5px] text-app-muted font-bold">
          {t("Select a category to view and manage its sub-types.", "ንዑስ ዓይነቶችን ለማየት እና ለማስተዳደር ምድብ ይምረጡ።", "Ramaddii filadhaa gosa qabeenyaa ilaaluu fi bulchuuf.")}
        </p>
      </div>
    );
  }

  const categoryName = t(activeCategory.name, activeCategory.name_am ?? undefined, activeCategory.name_om ?? undefined);

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-[#edf2f4] pb-3 gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-black text-app-dark uppercase tracking-wide">
              {categoryName} {t("Sub-Types", "ንዑስ ዓይነቶች", "Gosoota Qabeenyaa")}
            </h3>
            <span className="font-mono text-[10.5px] font-bold bg-slate-100 text-app-dark px-2 py-0.5 border border-app-muted/30 uppercase">
              {activeCategory.code}
            </span>
          </div>
          <p className="text-[11.5px] text-app-muted font-semibold mt-0.5">
            {t(
              `Configure structural types, unit rules, and dynamic intake schemas for ${activeCategory.name}.`,
              `ለ${categoryName} መዋቅራዊ ዓይነቶችን፣ የክፍል ደንቦችን እና ተለዋዋጭ የመስክ ውቅሮችን ያስተካክሉ።`,
              `Gosoota caasaa, seera kutaalee fi qindaa'ina dirreewwanii ${categoryName} tiif qindeessaa.`
            )}
          </p>
        </div>

        <button
          onClick={onAddSubtype}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider shadow-xs shrink-0"
        >
          <Plus size={13} /> {t("Add Sub-Type", "ንዑስ ዓይነት መዝግብ", "Gosa Qabeenyaa Dabali")}
        </button>
      </div>

      {/* Subtypes List / Table */}
      {subtypes.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-app-muted/30 p-6 space-y-2">
          <Building2 size={24} className="text-app-muted mx-auto mb-1" />
          <p className="text-[13px] font-black text-app-dark">{t("No Sub-types Configured", "ምንም ንዑስ ዓይነት አልተዋቀረም", "Gosi Qabeenyaa Hin Qindeeffamne")}</p>
          <p className="text-[11.5px] text-app-muted">
            {t(
              `No structural sub-types defined under ${activeCategory.name} category yet.`,
              `በ${categoryName} ምድብ ሥር እስካሁን የተገለጸ ምንም ንዑስ ዓይነት የለም።`,
              `Ramaddii ${categoryName} jalatti gosi qabeenyaa tokkollee hin ibsamne.`
            )}
          </p>
          <button
            onClick={onAddSubtype}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider"
          >
            <Plus size={12} /> {t("Add First Sub-Type", "የመጀመሪያውን ንዑስ ዓይነት መዝግብ", "Gosa Qabeenyaa Jalqabaa Dabali")}
          </button>
        </div>
      ) : (
        <div className="border border-app-muted/30 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-app-dark">
            <thead>
              <tr className="bg-[#cbd5e1] text-app-dark border-b border-app-muted text-[11px] font-black uppercase tracking-wider">
                <th className="py-2.5 px-3.5">{t("Sub-Type Name & Code", "የንዑስ ዓይነት ስም እና ኮድ", "Maqaa Gosa Qabeenyaa & Koodii")}</th>
                <th className="py-2.5 px-3">{t("Unit Support", "የክፍል ድጋፍ", "Deeggarsa Kutaalee")}</th>
                <th className="py-2.5 px-3">{t("Schema Version", "የስርዓት ቅጂ", "Vershinii Qindaa'inaa")}</th>
                <th className="py-2.5 px-3">{t("Status", "ሁኔታ", "Haala")}</th>
                <th className="py-2.5 px-3 text-right">{t("Actions", "ድርጊቶች", "Tarkaanfiiwwan")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f4] text-[12px] bg-white">
              {paginatedSubtypes.map((type) => {
                const actions: RowAction[] = [
                  {
                    label: t("Manage Fields", "መስኮችን አስተዳድር", "Dirreewwan Bulchi"),
                    icon: SlidersHorizontal,
                    onClick: () => onManageSchema(type),
                  },
                  {
                    label: t("Edit Sub-Type", "ንዑስ ዓይነት አርትዕ", "Gosa Qabeenyaa Gulaali"),
                    icon: Pencil,
                    onClick: () => onEditSubtype(type),
                  },
                  {
                    label: t("Delete Sub-Type", "ንዑስ ዓይነት ሰርዝ", "Gosa Qabeenyaa Haqi"),
                    icon: Trash2,
                    destructive: true,
                    divider: true,
                    onClick: () => onDeleteSubtype(type),
                  },
                ];

                return (
                  <tr key={type.id} className="hover:bg-slate-50 transition-colors text-app-dark">
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-slate-100 text-app-dark flex items-center justify-center font-black shrink-0">
                          <Building2 size={14} />
                        </div>
                        <div>
                          <span className="font-extrabold text-app-dark block">
                            {t(type.name, type.name_am ?? undefined, type.name_om ?? undefined)}
                          </span>
                          <span className="font-mono text-[10px] text-app-muted block">
                            {type.code}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {type.supports_units ? (
                        <span className="text-[9.5px] font-black text-purple-700 bg-purple-50 px-1.5 py-0.5 border border-purple-200 uppercase">
                          {t("Multi-Unit", "ባለብዙ ክፍል", "Kutaa Hedduu")}
                        </span>
                      ) : (
                        <span className="text-[9.5px] font-bold text-app-muted bg-slate-50 px-1.5 py-0.5 border border-slate-200 uppercase">
                          {t("Single-Unit", "ነጠላ ክፍል", "Kutaa Qeenxee")}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-mono text-[11px] text-app-muted font-bold">
                      v{type.schema_version || 1}
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`text-[9.5px] font-black px-1.5 py-0.5 border uppercase ${
                          type.is_active
                            ? "bg-emerald-50 text-app-success border-emerald-200"
                            : "bg-slate-50 text-app-muted border-slate-200"
                        }`}
                      >
                        {type.is_active
                          ? t("Active", "ንቁ", "Hojii Irra")
                          : t("Inactive", "ቦዝኗል", "Hojii Dhaabe")}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end">
                        <RowActionsMenu
                          actions={actions}
                          buttonClassName="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider bg-app-accent hover:bg-app-accent-dark text-white border border-app-accent rounded-none transition-colors cursor-pointer shadow-xs"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Table Pagination */}
          <TablePagination
            meta={paginationMeta}
            onPageChange={setPage}
            onPerPageChange={(pp) => {
              setPerPage(pp);
              setPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
}
