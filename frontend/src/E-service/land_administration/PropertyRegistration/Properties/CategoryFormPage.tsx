import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { ChevronLeft, Lock, Pencil } from "lucide-react";
import {
  usePropertyCategories,
  useCreatePropertyCategory,
  useUpdatePropertyCategory,
} from "@/hooks/usePropertyCategories";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { OdaaLoader } from "@/components/common/OdaaLoader";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
} from "@/components/common/forms";
import { useTrilingual } from "@/store/useLanguageStore";

export interface CategoryFormInputs {
  code: string;
  name: string;
  name_am?: string;
  name_om?: string;
  sort_order: string;
  is_active: boolean;
}

interface CategoryFormPageProps {
  isEdit?: boolean;
}

export default function CategoryFormPage({ isEdit = false }: CategoryFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const catId = id ? Number(id) : undefined;
  const { mode, t } = useTrilingual();

  const [isCodeEditable, setIsCodeEditable] = useState(false);

  const { data: categories = [], isLoading: catLoading, refetch } = usePropertyCategories();
  const createCatMut = useCreatePropertyCategory();
  const updateCatMut = useUpdatePropertyCategory();

  const editingCategory = React.useMemo(() => {
    if (!isEdit || !catId) return null;
    return categories.find((c) => c.id === catId) || null;
  }, [isEdit, catId, categories]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormInputs>({
    defaultValues: {
      code: "",
      name: "",
      name_am: "",
      name_om: "",
      sort_order: "0",
      is_active: true,
    },
  });

  const enteredName = watch("name");

  // Auto-generate code from name in create mode when not manually unlocked
  useEffect(() => {
    if (!isEdit && !isCodeEditable && enteredName) {
      const generatedCode = enteredName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setValue("code", generatedCode, { shouldValidate: true });
    }
  }, [enteredName, isEdit, isCodeEditable, setValue]);

  // Load editing data into form
  useEffect(() => {
    if (isEdit && editingCategory) {
      reset({
        code: editingCategory.code,
        name: editingCategory.name,
        name_am: editingCategory.name_am || "",
        name_om: editingCategory.name_om || "",
        sort_order: String(editingCategory.sort_order ?? 0),
        is_active: editingCategory.is_active ?? true,
      });
    }
  }, [isEdit, editingCategory, reset]);

  const onSubmit = async (data: CategoryFormInputs) => {
    try {
      if (isEdit && catId) {
        await updateCatMut.mutateAsync({
          id: catId,
          payload: {
            name: data.name.trim(),
            name_am: data.name_am?.trim() || null,
            name_om: data.name_om?.trim() || null,
            sort_order: Number(data.sort_order) || 0,
            is_active: data.is_active,
          },
        });
        toast.success(t("Category updated successfully", "ምድብ በተሳካ ሁኔታ ተሻሽሏል", "Ramaddiin milkaa'inaan fooyya'eera"));
      } else {
        await createCatMut.mutateAsync({
          code: data.code.trim(),
          name: data.name.trim(),
          name_am: data.name_am?.trim() || null,
          name_om: data.name_om?.trim() || null,
          sort_order: Number(data.sort_order) || 0,
          is_active: data.is_active,
        });
        toast.success(t("Category created successfully", "ምድብ በተሳካ ሁኔታ ተፈጥሯል", "Ramaddiin milkaa'inaan uumameera"));
      }
      refetch();
      navigate("/la/dashboard/configuration?tab=property-types");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || t("Failed to save category", "ምድብ ማስቀመጥ አልተሳካም", "Ramaddii olkaawuun hin danda'amne"));
    }
  };

  if (isEdit && catLoading) {
    return (
      <div className="flex items-center justify-center min-h-[340px] w-full">
        <OdaaLoader size="sm" message={t("Loading Category...", "ምድብ እየተጫነ ነው...", "Ramaddii fe'amaa jira...")} />
      </div>
    );
  }

  const isPending = createCatMut.isPending || updateCatMut.isPending;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash" },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "config" },
    { label: t("Property Categories", "የይዞታ ምድቦች", "Ramaddii Qabeenyaa"), code: "property-types" },
    {
      label: isEdit
        ? `${t("Edit Category", "ምድብ አርትዕ", "Ramaddii Gulaali")}: ${editingCategory?.name || ""}`
        : t("Add Property Category", "የይዞታ ምድብ መዝግብ", "Ramaddii Qabeenyaa Dabali"),
      isLast: true,
    },
  ];

  return (
    <div className="w-full max-w-full space-y-4">
      {/* ── 1. BREADCRUMB & EMERALD BACK BUTTON (PER RULE 8) ── */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/la/dashboard/configuration?tab=property-types")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-app-success hover:bg-app-success-hover text-white text-[11px] font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
          >
            <ChevronLeft size={13} /> {t("Back", "ተመለስ", "Deebi'i")}
          </button>
          <Breadcrumb items={breadcrumbs} />
        </div>
      </div>

      {/* ── 2. THIN DARK NAVY HERO BANNER WITH DOTTED MATRIX WORLD MAP (PER RULE 8) ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-3.5 overflow-hidden">
        {/* Technical Grid Pattern */}
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Dotted Vector World Map Watermark SVG */}
        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[180px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cat-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="cat-world-map-mask">
              <g fill="#ffffff">
                <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
                <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
                <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
                <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
                <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
                <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
              </g>
            </mask>
          </defs>
          <rect width="1000" height="400" fill="url(#cat-hex-dots)" mask="url(#cat-world-map-mask)" />
          <g className="text-app-accent" fill="currentColor" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
          </g>
        </svg>

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[18px] font-black uppercase tracking-wider text-white">
              {isEdit
                ? `${t("EDIT CATEGORY", "ምድብ አርትዕ", "RAMADDII GULAALI")} — ${editingCategory?.name || ""}`
                : t("ADD PROPERTY CATEGORY", "የይዞታ ምድብ መመዝገቢያ", "RAMADDII QABEENYAA DABALI")}
            </h1>
            {isEdit && editingCategory?.code && (
              <span className="font-mono text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                • {editingCategory.code}
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-app-light mt-0.5">
            {t(
              "Configure dynamic top-level land use category classification and multilingual display names.",
              "የመሬት አጠቃቀም ዋና ዋና የምድብ ክፍሎችን እና የባለብዙ ቋንቋ ማሳያ ስሞችን ያዋቅሩ።",
              "Ramaddii gurguddaa qabeenya lafaa fi moggaasa afaanota adda addaa qindeessaa."
            )}
          </p>
        </div>
      </div>

      {/* ── 3. FORM (FULL-WIDTH STACKED SECTIONS ACCORDING TO SKETCH) ── */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ── SECTION 1: CATEGORY CLASSIFICATION ── */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("1. Category Classification", "1. የምድብ ክፍፍል", "1. Ramaddii Qabeenyaa")}
            subtitle={t("Define the top-level property category name and unique system identifier.", "ዋናውን የይዞታ ምድብ ስም እና ልዩ የስርዓት መለያውን ይግለጹ።", "Maqaa ramaddii qabeenyaa olaanaa fi koodii addaa ibsaa.")}
          />

          {/* Row 1: Category Code (Auto) & Sort Order */}
          <FormGrid cols={2}>
            <FormField
              label={
                <div className="flex items-center justify-between w-full">
                  <span>{t("Category Code", "የምድብ ኮድ", "Koodii Ramaddii")}</span>
                  {!isEdit && (
                    <button
                      type="button"
                      onClick={() => setIsCodeEditable(!isCodeEditable)}
                      className="text-[10px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {isCodeEditable ? (
                        <>
                          <Lock size={10} /> {t("Lock Code", "ቆልፍ", "Cufi")}
                        </>
                      ) : (
                        <>
                          <Pencil size={10} /> {t("Edit Code", "ኮድ አርትዕ", "Koodii Gulaali")}
                        </>
                      )}
                    </button>
                  )}
                </div>
              }
              hint={
                !isCodeEditable && !isEdit
                  ? t("Auto-generated from English name. Click 'Edit Code' to customize.", "ከእንግሊዝኛ ስሙ በራሱ የሚመነጭ። ለማበጀት 'ኮድ አርትዕ'ን ይጫኑ።", "Ofumaan kan maddisiifamu. Gulaaluuf 'Koodii Gulaali' cuqqaasaa.")
                  : t("Custom database identifier code. Use lowercase and underscores only.", "ብጁ የዳታቤዝ መለያ ኮድ። ትናንሽ ፊደላትንና _ ብቻ ይጠቀሙ።", "Koodii dhuunfaa. Qubee xixiqqaa fi _ qofa fayyadamaa.")
              }
              error={errors.code?.message}
            >
              <div className="relative">
                <FormInput
                  {...register("code", { required: t("Category code is required", "የምድብ ኮድ ያስፈልጋል", "Koodiin ramaddii barbaachisaadha") })}
                  placeholder="auto-generated code..."
                  readOnly={!isCodeEditable && !isEdit}
                  disabled={isEdit}
                  className={`font-mono transition-colors ${
                    !isCodeEditable || isEdit
                      ? "bg-slate-100/80 text-app-dark border-slate-300 cursor-not-allowed select-all font-bold"
                      : "bg-white text-app-dark border-app-accent focus:ring-1 focus:ring-app-accent font-bold"
                  }`}
                  isError={!!errors.code}
                />
                {(!isCodeEditable || isEdit) && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded-none border border-slate-300 pointer-events-none">
                    {t("Read-Only", "ተነባቢ ብቻ", "Dubbisuuf Qofa")}
                  </span>
                )}
              </div>
            </FormField>

            <FormField
              label={t("Sort Order", "ቅደም ተከተል", "Tartiiba")}
              hint={t("Lower numbers appear first in dropdowns", "ዝቅተኛ ቁጥሮች በዝርዝሩ ላይ ቀድመው ይታያሉ", "Lakkoofsi xiqqaan dursee mul'ata")}
            >
              <FormInput
                type="number"
                {...register("sort_order")}
                placeholder="0"
              />
            </FormField>
          </FormGrid>

          {/* Row 2: Category Name (3 Multilingual Columns: English *, Amharic, Afaan Oromoo) */}
          <div className="pt-2">
            <FormGrid cols={3}>
              <FormField
                label={t("Category Name (In English *)", "የምድብ ስም (በእንግሊዝኛ *)", "Maqaa Ramaddii (Afaan Ingiliffaatiin *)")}
                required
                error={errors.name?.message}
              >
                <FormInput
                  {...register("name", { required: t("Category name is required", "የምድብ ስም ያስፈልጋል", "Maqaan ramaddii barbaachisaadha") })}
                  placeholder={t("e.g. Residential, Commercial, Industrial...", "ምሳሌ፦ መኖሪያ፣ ንግድ፣ ኢንዱስትሪ...", "fkn. Jireenyaa, Daldalaa, Indaastirii...")}
                  isError={!!errors.name}
                />
              </FormField>

              <FormField
                label={t("Category Name (In Amharic)", "የምድብ ስም (በአማርኛ)", "Maqaa Ramaddii (Afaan Amaariffaatiin)")}
                hint={t("Optional Amharic translation", "አማራጭ የአማርኛ ትርጉም", "Hiika Amaariffaa filannoo")}
              >
                <FormInput
                  {...register("name_am")}
                  placeholder="ምሳሌ፦ መኖሪያ፣ ንግድ፣ ኢንዱስትሪ"
                />
              </FormField>

              <FormField
                label={t("Category Name (In Afaan Oromoo)", "የምድብ ስም (በአፋን ኦሮሞ)", "Maqaa Ramaddii (Afaan Oromootiin)")}
                hint={t("Optional Afaan Oromoo translation", "አማራጭ የአፋን ኦሮሞ ትርጉም", "Hiika Afaan Oromoo filannoo")}
              >
                <FormInput
                  {...register("name_om")}
                  placeholder="fkn. Jireenyaa, Daldalaa, Indaastirii"
                />
              </FormField>
            </FormGrid>
          </div>
        </div>

        {/* ── SECTION 2: AVAILABILITY & GOVERNANCE (DISPLAYS DIRECTLY UNDER SECTION 1) ── */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("2. Availability & Governance", "2. ዝግጁነት እና አስተዳደር", "2. Qophii fi Bulchiinsa")}
            subtitle={t("Control whether this category is active for property and subtype registration.", "ይህ ምድብ ለይዞታ እና ለይዞታ ዓይነት ምዝገባ ክፍት መሆኑን ይቆጣጠሩ።", "Ramaddiin kun galmee qabeenyaa fi gosa qabeenyaaf banaa ta'uu isaa to'adhaa.")}
          />

          <div className="pt-1">
            <label className="flex items-start gap-3 p-3 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer select-none group">
              <input
                type="checkbox"
                id="cat_is_active"
                {...register("is_active")}
                className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                  {t("Active Category", "ንቁ ምድብ", "Ramaddii Hojii Irra Jiru")}
                </span>
                <p className="text-[10.5px] text-app-muted mt-0.5 leading-relaxed">
                  {t(
                    "When active, subtypes can be registered and assigned under this category across all property registration forms.",
                    "ንቁ በሚሆንበት ጊዜ፣ በሁሉም የይዞታ ምዝገባ ቅጾች ውስጥ ንዑስ ዓይነቶች በዚህ ምድብ ሥር ሊመዘገቡ ይችላሉ።",
                    "Yeroo hojii irra jiru, gosa qabeenyaa ramaddii kana jalatti galmeessuun ni danda'ama."
                  )}
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* ── ACTION FOOTER ── */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => navigate("/la/dashboard/configuration?tab=property-types")}
            className="px-4 py-2 text-[12px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 rounded-none cursor-pointer uppercase tracking-wider transition-colors"
          >
            {t("Cancel", "ሰርዝ", "Haqi")}
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2 text-[12px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider disabled:opacity-50 shadow-xs transition-colors"
          >
            {isPending
              ? t("Saving...", "በማስቀመጥ ላይ...", "Olkaa'amaa jira...")
              : isEdit
              ? t("Update Category", "ምድብ አሻሽል", "Ramaddii Fooyyessi")
              : t("Create Category", "ምድብ ፍጠር", "Ramaddii Uumi")}
          </button>
        </div>
      </form>
    </div>
  );
}
