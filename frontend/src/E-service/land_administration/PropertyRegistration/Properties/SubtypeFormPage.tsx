import React, { useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { ChevronLeft, Lock, Pencil } from "lucide-react";
import {
  usePropertyCategories,
  usePropertyTypes,
  useCreatePropertyType,
  useUpdatePropertyType,
} from "@/hooks/usePropertyCategories";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { OdaaLoader } from "@/components/common/OdaaLoader";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/common/forms";
import { useTrilingual } from "@/store/useLanguageStore";

export interface SubtypeFormInputs {
  category_id: string;
  code: string;
  name: string;
  name_am?: string;
  name_om?: string;
  description?: string;
  description_am?: string;
  description_om?: string;
  supports_units: boolean;
  generates_residency_ledger: boolean;
  requires_title_deed: boolean;
  sort_order: string;
  is_active: boolean;
}

interface SubtypeFormPageProps {
  isEdit?: boolean;
}

export default function SubtypeFormPage({ isEdit = false }: SubtypeFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const urlCategoryId = searchParams.get("category_id");
  const navigate = useNavigate();
  const typeId = id ? Number(id) : undefined;
  const { mode, t } = useTrilingual();

  const [isCodeEditable, setIsCodeEditable] = React.useState(false);

  const { data: categories = [], isLoading: catLoading } = usePropertyCategories();
  const { data: types = [], isLoading: typesLoading, refetch } = usePropertyTypes();

  const createTypeMut = useCreatePropertyType();
  const updateTypeMut = useUpdatePropertyType();

  const editingSubtype = React.useMemo(() => {
    if (!isEdit || !typeId) return null;
    return types.find((t) => t.id === typeId) || null;
  }, [isEdit, typeId, types]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SubtypeFormInputs>({
    defaultValues: {
      category_id: urlCategoryId || "",
      code: "",
      name: "",
      name_am: "",
      name_om: "",
      description: "",
      description_am: "",
      description_om: "",
      supports_units: false,
      generates_residency_ledger: true,
      requires_title_deed: true,
      sort_order: "0",
      is_active: true,
    },
  });

  // Auto-fill active category when provided via URL parameter
  useEffect(() => {
    if (!isEdit && urlCategoryId) {
      setValue("category_id", urlCategoryId, { shouldValidate: true });
    }
  }, [isEdit, urlCategoryId, setValue]);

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
    if (isEdit && editingSubtype) {
      reset({
        category_id: String(editingSubtype.category_id || editingSubtype.category?.id || ""),
        code: editingSubtype.code,
        name: editingSubtype.name,
        name_am: editingSubtype.name_am || "",
        name_om: editingSubtype.name_om || "",
        description: editingSubtype.description || "",
        description_am: editingSubtype.description_am || "",
        description_om: editingSubtype.description_om || "",
        supports_units: editingSubtype.supports_units ?? false,
        generates_residency_ledger: editingSubtype.generates_residency_ledger ?? true,
        requires_title_deed: editingSubtype.requires_title_deed ?? true,
        sort_order: String(editingSubtype.sort_order ?? 0),
        is_active: editingSubtype.is_active ?? true,
      });
    }
  }, [isEdit, editingSubtype, reset]);

  const onSubmit = async (data: SubtypeFormInputs) => {
    try {
      const payload = {
        category_id: Number(data.category_id),
        name: data.name.trim(),
        name_am: data.name_am?.trim() || null,
        name_om: data.name_om?.trim() || null,
        description: data.description?.trim() || null,
        description_am: data.description_am?.trim() || null,
        description_om: data.description_om?.trim() || null,
        supports_units: data.supports_units,
        generates_residency_ledger: data.generates_residency_ledger,
        requires_title_deed: data.requires_title_deed,
        sort_order: Number(data.sort_order) || 0,
        is_active: data.is_active,
        verification_workflow: data.generates_residency_ledger
          ? "standard_crosscheck"
          : "institutional_principal",
      };

      if (isEdit && typeId) {
        await updateTypeMut.mutateAsync({
          id: typeId,
          payload,
        });
        toast.success(t("Sub-type updated successfully", "የይዞታ ዓይነት በተሳካ ሁኔታ ተሻሽሏል", "Gosi qabeenyaa milkaa'inaan fooyya'eera"));
      } else {
        await createTypeMut.mutateAsync({
          ...payload,
          code: data.code.trim(),
        });
        toast.success(t("Sub-type registered successfully", "የይዞታ ዓይነት በተሳካ ሁኔታ ተመዝግቧል", "Gosi qabeenyaa milkaa'inaan galmaa'eera"));
      }
      refetch();
      navigate("/la/dashboard/configuration?tab=property-types");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || t("Failed to save sub-type", "የይዞታ ዓይነት ማስቀመጥ አልተሳካም", "Gosa qabeenyaa olkaawuun hin danda'amne"));
    }
  };

  if (catLoading || typesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[340px] w-full">
        <OdaaLoader size="sm" message={t("Loading Sub-Type...", "የይዞታ ዓይነት እየተጫነ ነው...", "Gosa Qabeenyaa fe'amaa jira...")} />
      </div>
    );
  }

  const isPending = createTypeMut.isPending || updateTypeMut.isPending;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash" },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "config" },
    { label: t("Property Types", "የይዞታ ዓይነቶች", "Gosa Qabeenyaa"), code: "property-types" },
    { label: isEdit ? `${t("Edit", "አርትዕ", "Gulaali")}: ${editingSubtype?.name || ""}` : t("Add Sub-Type", "የይዞታ ዓይነት መዝግብ", "Gosa Qabeenyaa Dabali"), isLast: true },
  ];

  return (
    <div className="w-full max-w-full space-y-4">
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
            <pattern id="st-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="st-world-map-mask">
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
          <rect width="1000" height="400" fill="url(#st-hex-dots)" mask="url(#st-world-map-mask)" />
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
              {isEdit ? `${t("EDIT SUB-TYPE", "የይዞታ ዓይነት አርትዕ", "GOSA QABEENYAA GULAALI")} — ${editingSubtype?.name || ""}` : t("ADD PROPERTY SUB-TYPE", "የይዞታ ዓይነት መመዝገቢያ", "GOSA QABEENYAA HAARAA DABALI")}
            </h1>
            {isEdit && editingSubtype?.code && (
              <span className="font-mono text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                • {editingSubtype.code}
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-app-light mt-0.5">
            {t(
              "Configure land use sub-types, multilingual naming, governance capabilities, and citizen ledger policies.",
              "የመሬት አጠቃቀም ዓይነቶችን፣ ባለብዙ ቋንቋ ስያሜዎችን፣ የይዞታ መመሪያዎችን እና የነዋሪዎች መዝገብ ደንቦችን ያዋቅሩ።",
              "Gosa qabeenya lafaa, moggaasa afaanota adda addaa, qajeelfama bulchiinsaa fi galmee jiraattotaa qindeessaa."
            )}
          </p>
        </div>
      </div>

      {/* ── 3. SMOOTH FORM (FULL-WIDTH STACKED SECTIONS ACCORDING TO SKETCH) ── */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ── SECTION 1: CLASSIFICATION & SUB-TYPE IDENTITY ── */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("1. Classification & Sub-Type Identity", "1. ምደባ እና የይዞታ ዓይነት መለያ", "1. Ramaddii fi Eenyummaa Gosa Qabeenyaa")}
            subtitle={t("Specify top-level domain classification and multilingual names.", "ዋናውን የምድብ ዘርፍ እና የባለብዙ ቋንቋ ስሞችን ይግለጹ።", "Ramaddii olaanaa fi maqaa afaanota adda addaa ibsaa.")}
          />

          {/* Row 1: Parent Category & Sub-Type Code & Sort Order */}
          <FormGrid cols={3}>
            <FormField
              label={t("Parent Category", "ዋና ምድብ", "Ramaddii Guddaa")}
              required
              error={errors.category_id?.message}
            >
              <FormSelect
                {...register("category_id", { required: t("Parent category is required", "ዋና ምድብ ያስፈልጋል", "Ramaddii guddaan barbaachisaadha") })}
                isError={!!errors.category_id}
              >
                <option value="">{t("Select Parent Category...", "ዋና ምድብ ይምረጡ...", "Ramaddii Guddaa Filadhaa...")}</option>
                {categories.map((cat) => {
                  const catLabel = mode === "am" && cat.name_am ? cat.name_am : mode === "om" && cat.name_om ? cat.name_om : cat.name;
                  return (
                    <option key={cat.id} value={cat.id}>
                      {catLabel} ({cat.code})
                    </option>
                  );
                })}
              </FormSelect>
            </FormField>

            <FormField
              label={
                <div className="flex items-center justify-between w-full">
                  <span>{t("Sub-Type Code", "የይዞታ ዓይነት ኮድ", "Koodii Gosa Qabeenyaa")}</span>
                  <button
                    type="button"
                    onClick={() => setIsCodeEditable(!isCodeEditable)}
                    className="text-[10px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isCodeEditable ? (
                      <>
                        <Lock size={10} /> {t("Lock Code", "ኮዱን ቆልፍ", "Koodii Cufi")}
                      </>
                    ) : (
                      <>
                        <Pencil size={10} /> {t("Edit Code", "ኮድ አርትዕ", "Koodii Gulaali")}
                      </>
                    )}
                  </button>
                </div>
              }
              hint={
                !isCodeEditable
                  ? t("Auto-generated from English name. Click 'Edit Code' to customize.", "ከእንግሊዝኛ ስሙ በራሱ የሚመነጭ። ለማበጀት 'ኮድ አርትዕ'ን ይጫኑ።", "Ofumaan kan maddisiifamu. Gulaaluuf 'Koodii Gulaali' cuqqaasaa.")
                  : t("Custom database identifier code. Use lowercase and underscores only.", "ብጁ የዳታቤዝ መለያ ኮድ። ትናንሽ ፊደላትንና _ ብቻ ይጠቀሙ።", "Koodii dhuunfaa. Qubee xixiqqaa fi _ qofa fayyadamaa.")
              }
              error={errors.code?.message}
            >
              <div className="relative">
                <FormInput
                  {...register("code", { required: t("Sub-type code is required", "የይዞታ ዓይነት ኮድ ያስፈልጋል", "Koodiin gosa qabeenyaa barbaachisaadha") })}
                  placeholder="auto-generated code..."
                  readOnly={!isCodeEditable}
                  className={`font-mono transition-colors ${
                    !isCodeEditable
                      ? "bg-slate-100/80 text-app-dark border-slate-300 cursor-not-allowed select-all"
                      : "bg-white text-app-dark border-app-accent focus:ring-1 focus:ring-app-accent"
                  }`}
                  isError={!!errors.code}
                />
                {!isCodeEditable && (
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

          {/* Row 2: Sub-Type Name (3 Multilingual Columns: English *, Amharic, Afaan Oromoo) */}
          <div className="pt-2">
            <FormGrid cols={3}>
              <FormField
                label={t("Sub-Type Name (In English *)", "የይዞታ ዓይነት ስም (በእንግሊዝኛ *)", "Maqaa Gosa Qabeenyaa (Afaan Ingiliffaatiin *)")}
                required
                error={errors.name?.message}
              >
                <FormInput
                  {...register("name", { required: t("Sub-type name is required", "የይዞታ ዓይነት ስም ያስፈልጋል", "Maqaan gosa qabeenyaa barbaachisaadha") })}
                  placeholder={t("e.g. Private House, Primary School...", "ምሳሌ፦ የግል ቤት፣ የመጀመሪያ ደረጃ ት/ቤት...", "fkn. Mana Dhuunfaa, Mana Barumsaa...")}
                  isError={!!errors.name}
                />
              </FormField>

              <FormField
                label={t("Sub-Type Name (In Amharic)", "የይዞታ ዓይነት ስም (በአማርኛ)", "Maqaa Gosa Qabeenyaa (Afaan Amaariffaatiin)")}
                hint={t("Optional Amharic translation", "አማራጭ የአማርኛ ትርጉም", "Hiika Amaariffaa filannoo")}
              >
                <FormInput
                  {...register("name_am")}
                  placeholder="ምሳሌ፦ የመኖሪያ ቤት፣ የመጀመሪያ ደረጃ ት/ቤት"
                />
              </FormField>

              <FormField
                label={t("Sub-Type Name (In Afaan Oromoo)", "የይዞታ ዓይነት ስም (በአፋን ኦሮሞ)", "Maqaa Gosa Qabeenyaa (Afaan Oromootiin)")}
                hint={t("Optional Afaan Oromoo translation", "አማራጭ የአፋን ኦሮሞ ትርጉም", "Hiika Afaan Oromoo filannoo")}
              >
                <FormInput
                  {...register("name_om")}
                  placeholder="fkn. Mana Jireenyaa, Mana Barumsaa"
                />
              </FormField>
            </FormGrid>
          </div>

          {/* Row 3: Description / Purpose (3 Multilingual Columns: English, Amharic, Afaan Oromoo) */}
          <div className="pt-2">
            <FormGrid cols={3}>
              <FormField
                label={t("Description (In English)", "መግለጫ (በእንግሊዝኛ)", "Ibsa (Afaan Ingiliffaatiin)")}
                hint={t("Operational purpose in English", "የአሠራር ዓላማ በእንግሊዝኛ", "Kaayyoo hojii Ingiliffaan")}
              >
                <FormTextarea
                  {...register("description")}
                  rows={2}
                  placeholder={t("Operational purpose, structural guidelines...", "የአሠራር ዓላማ፣ መዋቅራዊ መመሪያዎች...", "Kaayyoo hojii, qajeelfama ijaarsaa...")}
                />
              </FormField>

              <FormField
                label={t("Description (In Amharic)", "መግለጫ (በአማርኛ)", "Ibsa (Afaan Amaariffaatiin)")}
                hint={t("Operational purpose in Amharic", "የአሠራር ዓላማ በአማርኛ", "Kaayyoo hojii Amaariffaan")}
              >
                <FormTextarea
                  {...register("description_am")}
                  rows={2}
                  placeholder="የይዞታው የአሠራር ዓላማና መመሪያ..."
                />
              </FormField>

              <FormField
                label={t("Description (In Afaan Oromoo)", "መግለጫ (በአፋን ኦሮሞ)", "Ibsa (Afaan Oromootiin)")}
                hint={t("Operational purpose in Afaan Oromoo", "የአሠራር ዓላማ በአፋን ኦሮሞ", "Kaayyoo hojii Afaan Oromootiin")}
              >
                <FormTextarea
                  {...register("description_om")}
                  rows={2}
                  placeholder="Kaayyoo fi qajeelfama gosa qabeenyaa..."
                />
              </FormField>
            </FormGrid>
          </div>
        </div>

        {/* ── SECTION 2: OPERATIONAL CAPABILITIES & GOVERNANCE (DISPLAYS DIRECTLY UNDER SECTION 1) ── */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("2. Operational Capabilities & Governance", "2. የአሠራር አቅሞች እና አስተዳደር", "2. Dandeettii Hojii fi Bulchiinsaa")}
            subtitle={t("Configure citizen residency, land title deed enforcement, and multi-unit breakdown rules.", "የነዋሪዎች ምዝገባን፣ የይዞታ ማረጋገጫ ሰነድ አፈጻጸምን እና የክፍሎች አከፋፈል ደንቦችን ያዋቅሩ።", "Galmee jiraattotaa, mirkaneessa ragaa qabiyyee fi seera qoqqoodiinsa kutaa qindeessaa.")}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <label className="flex items-start gap-3 p-3 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer select-none group">
              <input
                type="checkbox"
                id="page_generates_residency_ledger"
                {...register("generates_residency_ledger")}
                className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                  {t("Generates Citizen Residency Ledger", "የነዋሪዎች መዝገብ የሚያመነጭ", "Galmee Jiraattotaa Kan Maddisiisu")}
                </span>
                <p className="text-[10.5px] text-app-muted mt-0.5 leading-relaxed">
                  {t(
                    "Establishes official household and resident records in the municipal citizen registry. (Uncheck for commercial, industrial, or institutional properties).",
                    "በማዘጋጃ ቤቱ የነዋሪዎች መዝገብ ውስጥ ይፋዊ የቤተሰብ እና የነዋሪ መዝገቦችን ያቋቁማል። (ለንግድ፣ ለኢንዱስትሪ ወይም ለተቋማት ይዞታዎች ምልክቱን ያንሱ)።",
                    "Galmee jiraattota magaalaa keessatti galmee maatii fi jiraattotaa seera qabeessa hundeessa. (Daldala, indaastirii ykn dhaabbataaf mallattoo irraa kaasisaa)."
                  )}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer select-none group">
              <input
                type="checkbox"
                id="page_requires_title_deed"
                {...register("requires_title_deed")}
                className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                  {t("Requires Title Deed & Ownership Shares", "የባለቤትነት ማረጋገጫ ካርታ እና የድርሻ ክፍፍል የሚጠይቅ", "Ragaa Abbaa Qabiyyee fi Qooda Abbaa Qabeenyummaa Kan Barbaadu")}
                </span>
                <p className="text-[10.5px] text-app-muted mt-0.5 leading-relaxed">
                  {t(
                    "Enforces land holding certificates and 100% share split validation. (Uncheck for government or institutional facilities represented by custodians).",
                    "የይዞታ ማረጋገጫ ሰነዶችን እና የ100% ድርሻ ክፍፍል ትክክለኛነትን ያረጋግጣል። (በአስተዳዳሪዎች ለሚወከሉ የመንግሥት ወይም የተቋማት ይዞታዎች ምልክቱን ያንሱ)።",
                    "Waraqaa ragaa qabiyyee fi qooda dhibbentaa 100 mirkaneessa. (Qabeenya mootummaa ykn dhaabbilee bakka bu'ootaan bulaniif mallattoo irraa kaasisaa)."
                  )}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer select-none group">
              <input
                type="checkbox"
                id="page_supports_units"
                {...register("supports_units")}
                className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                  {t("Supports Multi-Unit Breakdown", "ባለብዙ ክፍል አከፋፈልን የሚደግፍ", "Qoqqoodiinsa Kutaa Hedduu Kan Deeggaru")}
                </span>
                <p className="text-[10.5px] text-app-muted mt-0.5 leading-relaxed">
                  {t(
                    "Enables sub-unit property division (apartments, condominium units, retail rental stalls, or office suites) with individual unit codes.",
                    "በግለሰብ ክፍል ኮዶች የንዑስ ክፍሎች የይዞታ ክፍፍልን (አፓርታማዎችን፣ ኮንዶሚኒየሞችን፣ የንግድ ሱቆችን ወይም ቢሮዎችን) ያስችላል።",
                    "Qoqqoodiinsa kutaa dabalataa (appaartaamaa, kondoomiiniyeemii, suuqii daldalaa ykn waajjira) koodii dhuunfaatiin dandeessisa."
                  )}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer select-none group">
              <input
                type="checkbox"
                id="page_is_active"
                {...register("is_active")}
                className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                  {t("Active Sub-Type", "ንቁ የይዞታ ዓይነት", "Gosa Qabeenyaa Hojii Irra Jiru")}
                </span>
                <p className="text-[10.5px] text-app-muted mt-0.5 leading-relaxed">
                  {t(
                    "When active, this subtype appears immediately in the property registration form selector. Deactivating hides it from new registrations without deleting historical property records.",
                    "ንቁ በሚሆንበት ጊዜ፣ ይህ የይዞታ ዓይነት በይዞታ ምዝገባ ቅጽ መምረጫ ውስጥ ወዲያውኑ ይታያል። ማቦዘን የታሪክ መዛግብትን ሳይሰርዝ ከአዲስ ምዝገባዎች ይደብቀዋል።",
                    "Yeroo hojii irra jiru, gosi qabeenyaa kun battalumatti filannoo unka galmee qabeenyaa keessatti mul'ata. Hojiirraa dhaabun ragaalee duraanii osoo hin haqin galmee haaraa irraa dhoksa."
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
              ? t("Update Sub-Type", "የይዞታ ዓይነት አሻሽል", "Gosa Qabeenyaa Fooyyessi")
              : t("Create Sub-Type", "የይዞታ ዓይነት ፍጠር", "Gosa Qabeenyaa Uumi")}
          </button>
        </div>
      </form>
    </div>
  );
}
