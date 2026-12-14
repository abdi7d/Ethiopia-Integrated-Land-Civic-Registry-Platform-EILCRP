import * as React from "react";
import { Users, Plus, Trash2 } from "lucide-react";
import { usePropertyCategories } from "@/hooks/usePropertyCategories";
import { useTrilingual } from "@/store/useLanguageStore";

export interface UnitRow {
  unit_number: string;
  unit_name: string;
  unit_type: string;
  property_category_id?: string;
  property_type_id?: string;
  floor_number: string;
  area_sqm: string;
  undivided_land_share_pct?: string;
  room_count: string;
  bathroom_count: string;
  sub_meter_water: string;
  sub_meter_electricity: string;
  tin_number?: string;
  business_license_no?: string;
  lease_contract_no?: string;
}

export interface UnitsPreviewSectionProps {
  unitRows: UnitRow[];
  setUnitRows: React.Dispatch<React.SetStateAction<UnitRow[]>>;
}

export function UnitsPreviewSection({
  unitRows,
  setUnitRows,
}: UnitsPreviewSectionProps) {
  const { data: categories = [] } = usePropertyCategories(true);
  const { t } = useTrilingual();

  const addRow = () =>
    setUnitRows((prev) => [
      ...prev,
      {
        unit_number: "",
        unit_name: "",
        unit_type: "residential",
        property_category_id: categories[0]?.id ? String(categories[0].id) : "",
        property_type_id: "",
        floor_number: "",
        area_sqm: "",
        undivided_land_share_pct: "",
        room_count: "",
        bathroom_count: "",
        sub_meter_water: "",
        sub_meter_electricity: "",
        tin_number: "",
        business_license_no: "",
        lease_contract_no: "",
      },
    ]);

  const removeRow = (idx: number) =>
    setUnitRows((prev) => prev.filter((_, i) => i !== idx));

  const updateRow = (idx: number, field: keyof UnitRow, value: string) =>
    setUnitRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );

  return (
    <div className="bg-white border border-slate-200 mt-4 rounded-none shadow-xs">
      <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 bg-slate-50">
        <Users size={14} className="text-app-accent" />
        <h2 className="text-[12px] font-black text-app-dark uppercase tracking-wide">
          {t("Multi-Unit Specification List", "???? ???? ????", "Tarree Kutaalee")}
        </h2>
        <span className="ml-auto text-[11px] text-app-muted font-bold">
          {unitRows.length} {unitRows.length !== 1 ? t("units", "????", "kutaalee") : t("unit", "???", "kutaa")}
        </span>
      </div>

      <div className="p-4 space-y-3">
        {unitRows.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-slate-200 p-4">
            <p className="text-[11.5px] text-app-muted font-medium">
              {t(
                "No units added yet. Define individual condominium/apartment units for this property.",
                "????? ??? ???? ???????? ??? ??? ???????? ???? ?????",
                "Hanga ammaatti kutaan hin dabalamin. Kutaalee kondominiiyamii kanaaf ibsaa."
              )}
            </p>
            <button
              type="button"
              onClick={addRow}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider shadow-xs transition-colors"
            >
              <Plus size={12} /> {t("Add First Unit", "?????? ??? ???", "Kutaa Jalqabaa Dabaluu")}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11.5px] border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-300 text-app-dark border-b border-app-muted text-[10.5px] font-black uppercase tracking-wider">
                    <th className="p-2 border-r border-slate-300">{t("Unit #", "??? ?.", "Lakk. Kutaa")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Name / Label", "?? / ????", "Maqaa")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Type", "????", "Gosa")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Floor", "??", "Darii")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Area (m2)", "??? (?.?)", "Bal'ina (m2)")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Rooms", "????", "Kutaalee")}</th>
                    <th className="p-2 border-r border-slate-300">{t("Baths", "??????", "Mana Fincilaa")}</th>
                    <th className="p-2 text-right">{t("Actions", "?????", "Tartiiba")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {unitRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-1.5 border-r border-slate-100">
                        <input
                          type="text"
                          value={row.unit_number}
                          onChange={(e) => updateRow(idx, "unit_number", e.target.value)}
                          placeholder="e.g. 101"
                          className="w-full px-2 py-1 border border-slate-200 text-[11.5px] font-mono outline-none focus:border-app-dark rounded-none"
                        />
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <input
                          type="text"
                          value={row.unit_name}
                          onChange={(e) => updateRow(idx, "unit_name", e.target.value)}
                          placeholder="e.g. Apt 101"
                          className="w-full px-2 py-1 border border-slate-200 text-[11.5px] outline-none focus:border-app-dark rounded-none"
                        />
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <select
                          value={row.property_category_id || row.unit_type}
                          onChange={(e) => {
                            const val = e.target.value;
                            const matchedCat = categories.find((c) => String(c.id) === val);
                            setUnitRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, property_category_id: val, unit_type: matchedCat?.code || val }
                                  : r
                              )
                            );
                          }}
                          className="w-full px-2 py-1 border border-slate-200 text-[11.5px] outline-none focus:border-app-dark rounded-none bg-white font-medium text-app-dark"
                        >
                          <option value="">{t("Select Category...", "??? ????...", "Ramaddii Filadhaa...")}</option>
                          {categories.map((c) => (
                            <option key={c.id} value={String(c.id)}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <input type="text" value={row.floor_number} onChange={(e) => updateRow(idx, "floor_number", e.target.value)} placeholder="e.g. 1" className="w-16 px-2 py-1 border border-slate-200 text-[11.5px] font-mono outline-none focus:border-app-dark rounded-none" />
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <input type="text" value={row.area_sqm} onChange={(e) => updateRow(idx, "area_sqm", e.target.value)} placeholder="e.g. 75" className="w-16 px-2 py-1 border border-slate-200 text-[11.5px] font-mono outline-none focus:border-app-dark rounded-none" />
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <input type="text" value={row.room_count} onChange={(e) => updateRow(idx, "room_count", e.target.value)} placeholder="e.g. 2" className="w-14 px-2 py-1 border border-slate-200 text-[11.5px] font-mono outline-none focus:border-app-dark rounded-none" />
                      </td>
                      <td className="p-1.5 border-r border-slate-100">
                        <input type="text" value={row.bathroom_count} onChange={(e) => updateRow(idx, "bathroom_count", e.target.value)} placeholder="e.g. 1" className="w-14 px-2 py-1 border border-slate-200 text-[11.5px] font-mono outline-none focus:border-app-dark rounded-none" />
                      </td>
                      <td className="p-1.5 text-right">
                        <button type="button" onClick={() => removeRow(idx)} className="p-1 text-app-accent-dark hover:bg-slate-100 rounded-none cursor-pointer transition-colors" title={t("Delete unit", "???? ???", "Kutaa Haqi")}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end pt-1">
              <button type="button" onClick={addRow} className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-dark hover:bg-app-dark/90 rounded-none cursor-pointer uppercase tracking-wider transition-colors shadow-xs">
                <Plus size={12} /> {t("Add Another Unit", "?? ??? ???", "Kutaa Biraa Dabaluu")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UnitsPreviewSection;
