import * as React from "react";
import { Building2, ChevronDown, Search, CheckCircle2, Check, AlertCircle } from "lucide-react";
import type { PropertyCategory } from "@/api/propertyCategories";
import { useTrilingual } from "@/store/useLanguageStore";

export interface PropertyTypeSelectorProps {
  categories: PropertyCategory[];
  value: string;
  onChange: (val: string) => void;
  error?: string;
}

export function PropertyTypeSelector({
  categories,
  value,
  onChange,
  error,
}: PropertyTypeSelectorProps) {
  const [search, setSearch] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [dropUp, setDropUp] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const btnRef = React.useRef<HTMLButtonElement>(null);

  const selectedType = React.useMemo(() => {
    for (const cat of categories) {
      const t = cat.property_types?.find((pt) => String(pt.id) === value);
      if (t) return { type: t, category: cat };
    }
    return null;
  }, [categories, value]);

  const filtered = React.useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories
      .map((cat) => ({
        ...cat,
        property_types: (cat.property_types || []).filter(
          (t) => t.name.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.property_types.length > 0);
  }, [categories, search]);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const menuHeight = Math.min(360, window.innerHeight * 0.45);
      setDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
    }
    setOpen((o) => !o);
  };

  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const { mode, t } = useTrilingual();

  const getCategoryName = (c: { name: string; name_am?: string | null; name_om?: string | null }) => {
    if (mode === "am" && c.name_am) return c.name_am;
    if (mode === "om" && c.name_om) return c.name_om;
    if (mode === "en_am" && c.name_am) return `${c.name} (${c.name_am})`;
    if (mode === "en_om" && c.name_om) return `${c.name} (${c.name_om})`;
    return c.name;
  };

  const getTypeName = (t: { name: string; name_am?: string | null; name_om?: string | null }) => {
    if (mode === "am" && t.name_am) return t.name_am;
    if (mode === "om" && t.name_om) return t.name_om;
    if (mode === "en_am" && t.name_am) return `${t.name} (${t.name_am})`;
    if (mode === "en_om" && t.name_om) return `${t.name} (${t.name_om})`;
    return t.name;
  };

  return (
    <div ref={ref} className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className={`w-full h-[42px] border-[1.5px] border-app-muted px-3.5 text-[12.5px] outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 transition-colors bg-white rounded-none font-medium text-app-dark placeholder:text-app-muted/50 flex items-center justify-between text-left cursor-pointer ${
          error ? "border-app-accent" : ""
        }`}
      >
        {selectedType ? (
          <div className="flex items-center gap-2 min-w-0">
            <Building2 size={14} className="text-app-accent shrink-0" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-app-dark truncate leading-tight">
                {getTypeName(selectedType.type)}
              </p>
              <p className="text-[10px] font-mono text-app-muted leading-tight">
                {getCategoryName(selectedType.category)}
              </p>
            </div>
          </div>
        ) : (
          <span className="text-slate-400">{t("Select property subtype...", "የይዞታ ዓይነት ይምረጡ...", "Gosa qabeenyaa filadhaa...")}</span>
        )}
        <ChevronDown
          size={14}
          className={`text-slate-400 shrink-0 ml-2 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className="absolute z-[200] left-0 right-0 bg-white border border-slate-200 rounded-none overflow-hidden shadow-2xl"
          style={{
            maxHeight: 360,
            overflowY: "auto",
            ...(dropUp
              ? { bottom: "calc(100% + 4px)", top: "auto" }
              : { top: "calc(100% + 4px)", bottom: "auto" }),
          }}
        >
          <div className="sticky top-0 bg-white border-b border-slate-100 px-3 py-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Search types...", "ዓይነቶችን ፈልግ...", "Gosa barbaadi...")}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 text-[12px] outline-none focus:border-app-dark rounded-none text-app-dark"
              />
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="px-4 py-5 text-center text-[12px] text-slate-400">{t("No matching types found.", "ተዛማጅ ዓይነቶች አልተገኙም።", "Gosa walsimuu hin argamne.")}</div>
          ) : (
            filtered.map((cat) => (
              <div key={cat.id}>
                <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-[10px] font-black text-app-dark uppercase tracking-wider">{getCategoryName(cat)}</p>
                  <span className="text-[9.5px] font-mono text-slate-400">{cat.property_types.length} {t("types", "ዓይነቶች", "gosa")}</span>
                </div>
                {cat.property_types.map((typeItem) => {
                  const isSelected = String(typeItem.id) === value;
                  return (
                    <button
                      key={typeItem.id}
                      type="button"
                      onClick={() => {
                        onChange(String(typeItem.id));
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-[12px] flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer border-l-2 ${
                        isSelected
                          ? "bg-slate-100 border-l-app-dark font-bold text-app-dark"
                          : "border-l-transparent text-slate-700 font-medium"
                      }`}
                    >
                      <span>{getTypeName(typeItem)}</span>
                      {isSelected && <Check size={13} className="text-app-dark shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
      {error && (
        <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
          <AlertCircle size={11} /> {error}
        </p>
      )}
    </div>
  );
}

export default PropertyTypeSelector;
