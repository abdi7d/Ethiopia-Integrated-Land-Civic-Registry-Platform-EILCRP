import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  ArrowLeft, Building2, User, Users, Key, Briefcase, Home,
  AlertCircle, Loader2, CheckCircle2, UserCheck, Camera
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useProperty, usePropertyUnits } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import toast from "react-hot-toast";
import type { PropertyUnit, UnitType } from "../../../../api/properties";

// ─── Types ────────────────────────────────────────────────────────────────────

type ResidentType = "owner" | "family_member" | "relative" | "tenant" | "domestic_worker" | "caretaker";

interface FormData {
  // Unit
  unit_id: string;
  // Personal
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: "male" | "female";
  date_of_birth: string;
  phone: string;
  fayda_fin: string;
  nationality: string;
  marital_status: string;
  occupation: string;
  mother_name: string;
  birth_place: string;
  // Type
  type: ResidentType;
  // Owner fields
  ownership_type: string;
  ownership_share: string;
  title_deed_number: string;
  land_holding_certificate_number: string;
  acquisition_method: string;
  // Family member
  relationship: string;
  // Relative
  relationship_description: string;
  expected_duration_months: string;
  // Tenant
  contract_number: string;
  monthly_rent: string;
  deposit_amount: string;
  contract_start_date: string;
  contract_end_date: string;
  business_name: string;
  // Domestic worker
  work_type: string;
  // Caretaker
  assigned_by: string;
  duration_months: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const RESIDENT_TYPES: {
  value: ResidentType;
  label: string;
  icon: React.ElementType;
  description: string;
  unitTypes: UnitType[];
}[] = [
  {
    value: "owner",
    label: "Property Owner",
    icon: Home,
    description: "Primary or co-owner with legal title",
    unitTypes: ["residential", "commercial", "storage", "mixed"],
  },
  {
    value: "family_member",
    label: "Family Member",
    icon: Users,
    description: "Spouse, child, parent or sibling",
    unitTypes: ["residential", "mixed"],
  },
  {
    value: "relative",
    label: "Relative",
    icon: User,
    description: "Extended family or temporary occupant",
    unitTypes: ["residential", "mixed"],
  },
  {
    value: "tenant",
    label: "Tenant",
    icon: Key,
    description: "Formal rental with contract",
    unitTypes: ["residential", "commercial", "storage", "mixed"],
  },
  {
    value: "domestic_worker",
    label: "Domestic Worker",
    icon: Briefcase,
    description: "Cook, cleaner, guard, driver or other",
    unitTypes: ["residential", "mixed"],
  },
  {
    value: "caretaker",
    label: "Caretaker",
    icon: UserCheck,
    description: "Assigned to manage the property",
    unitTypes: ["residential", "commercial", "mixed"],
  },
];

const UNIT_TYPE_COLORS: Record<UnitType, string> = {
  residential: "bg-blue-50 text-blue-700 border-blue-200",
  commercial: "bg-amber-50 text-amber-700 border-amber-200",
  storage: "bg-green-50 text-green-700 border-green-200",
  mixed: "bg-purple-50 text-purple-700 border-purple-200",
};

const inputCls =
  "w-full border border-app-muted/40 px-3 py-2 text-[13px] focus:outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 transition-colors bg-white rounded-none";
const labelCls = "block text-[11px] font-bold text-app-muted uppercase tracking-wider mb-1";
const errorCls = "text-[11px] text-app-accent mt-1";

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelCls}>
        {label} {required && <span className="text-app-accent">*</span>}
      </label>
      {children}
      {error && <p className={errorCls}>⚠ {error}</p>}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({
  step,
  title,
  subtitle,
  icon: Icon,
}: {
  step: number;
  title: string;
  subtitle?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-7 h-7 rounded-none bg-app-dark text-white flex items-center justify-center text-[11px] font-black shrink-0">
        {step}
      </div>
      <div className="flex items-center gap-2">
        <Icon size={14} className="text-app-accent" />
        <div>
          <h3 className="text-[13px] font-black text-app-dark uppercase tracking-tight">{title}</h3>
          {subtitle && <p className="text-[10px] text-app-muted font-bold uppercase tracking-widest">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function UnitResidentRegistration() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const propertyIdFromUrl = id ? Number(id) : undefined;
  
  // If no ID in URL, check if we are in the property portal
  const propertyDataRaw = localStorage.getItem("propertyData");
  const propertyDataParsed = propertyDataRaw ? JSON.parse(propertyDataRaw) : null;
  const propertyId = propertyIdFromUrl ?? propertyDataParsed?.id;
  const isPortal = !propertyIdFromUrl && !!propertyDataParsed;

  const preSelectedUnitId = searchParams.get("unit_id");
  const preSelectedType = searchParams.get("type") as ResidentType | null;

  const { data: property, isLoading: isLoadingProperty } = useProperty(propertyId);
  const { data: units } = usePropertyUnits(propertyId);
  const batchRegister = useBatchRegisterResidents();

  const [selectedUnit, setSelectedUnit] = useState<PropertyUnit | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      unit_id: preSelectedUnitId ?? "",
      type: preSelectedType ?? "owner",
      gender: "male",
      ownership_type: "sole",
      ownership_share: "1",
      acquisition_method: "purchase",
      relationship: "spouse",
      work_type: "cook",
      assigned_by: "owner",
      nationality: "Ethiopian",
      marital_status: "single",
    },
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const watchedType = watch("type");
  const watchedUnitId = watch("unit_id");
  const watchedContractStart = watch("contract_start_date");

  // Sync selected unit when unit_id changes
  useEffect(() => {
    if (units && watchedUnitId) {
      const unit = units.find((u) => String(u.id) === String(watchedUnitId));
      setSelectedUnit(unit ?? null);
    } else if (!watchedUnitId) {
      setSelectedUnit(null);
    }
  }, [watchedUnitId, units]);

  // Pre-select unit from URL param
  useEffect(() => {
    if (preSelectedUnitId && units) {
      const unit = units.find((u) => String(u.id) === preSelectedUnitId);
      if (unit) {
        setSelectedUnit(unit);
        setValue("unit_id", preSelectedUnitId);
      }
    }
  }, [preSelectedUnitId, units, setValue]);

  // Pre-fill property details (ownership structure, acquisition method, deed numbers) when property loads
  useEffect(() => {
    if (property) {
      const pAny = property as any;
      if (pAny.ownership_structure || pAny.ownership_type) {
        setValue("ownership_type", pAny.ownership_structure || pAny.ownership_type);
      }
      if (pAny.acquisition_method) {
        setValue("acquisition_method", pAny.acquisition_method);
      }
      if (pAny.title_deed_number) {
        setValue("title_deed_number", pAny.title_deed_number);
      }
      if (pAny.land_holding_certificate_number) {
        setValue("land_holding_certificate_number", pAny.land_holding_certificate_number);
      }
    }
  }, [property, setValue]);

  // Filter resident types based on selected unit type
  const availableTypes = selectedUnit
    ? RESIDENT_TYPES.filter((t) => t.unitTypes.includes(selectedUnit.unit_type))
    : RESIDENT_TYPES;

  // If current type is not available for this unit, reset to first available
  useEffect(() => {
    if (selectedUnit && !availableTypes.find((t) => t.value === watchedType)) {
      setValue("type", availableTypes[0]?.value ?? "owner");
    }
  }, [selectedUnit, availableTypes, watchedType, setValue]);

  const onSubmit = async (data: FormData) => {
    if (!propertyId) return;

    const person: Record<string, unknown> = {
      type: data.type,
      first_name: data.first_name,
      middle_name: data.middle_name || undefined,
      last_name: data.last_name || undefined,
      gender: data.gender,
      date_of_birth: data.date_of_birth || undefined,
      phone: data.phone || undefined,
      fayda_fin: data.fayda_fin || undefined,
      unit_id: data.unit_id ? Number(data.unit_id) : undefined,
    };

    // Type-specific fields
    if (data.type === "owner") {
      person.ownership_type = data.ownership_type;
      person.ownership_share = parseFloat(data.ownership_share);
      person.title_deed_number = data.title_deed_number || undefined;
      person.land_holding_certificate_number = data.land_holding_certificate_number || undefined;
      person.acquisition_method = data.acquisition_method || undefined;
    } else if (data.type === "family_member") {
      person.relationship = data.relationship;
    } else if (data.type === "relative") {
      person.relationship_description = data.relationship_description || undefined;
      person.expected_duration_months = data.expected_duration_months
        ? Number(data.expected_duration_months)
        : undefined;
    } else if (data.type === "tenant") {
      person.contract_number = data.contract_number;
      person.monthly_rent = data.monthly_rent ? parseFloat(data.monthly_rent) : undefined;
      person.deposit_amount = data.deposit_amount ? parseFloat(data.deposit_amount) : undefined;
      person.contract_start_date = data.contract_start_date || undefined;
      person.contract_end_date = data.contract_end_date || undefined;
      person.business_name = data.business_name || undefined;
    } else if (data.type === "domestic_worker") {
      person.work_type = data.work_type;
    } else if (data.type === "caretaker") {
      person.assigned_by = data.assigned_by;
      person.duration_months = data.duration_months ? Number(data.duration_months) : undefined;
    }

    try {
      const formData = new FormData();
      
      // Map person fields to expected backend structure (persons[0][field])
      Object.entries(person).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(`persons[0][${key}]`, String(val));
        }
      });

      // Add new Fayda fields from form data (not in 'person' object above)
      formData.append("persons[0][nationality]", data.nationality || "Ethiopian");
      formData.append("persons[0][marital_status]", data.marital_status || "single");
      formData.append("persons[0][occupation]", data.occupation || "");
      formData.append("persons[0][mother_name]", data.mother_name || "");
      formData.append("persons[0][birth_place]", data.birth_place || "");

      // Append photo
      if (photoFile) {
        formData.append("persons[0][photo]", photoFile);
      }

      await batchRegister.mutateAsync({ propertyId, formData });
      setSubmitted(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      const errs = err?.response?.data?.errors;
      if (errs) {
        Object.values(errs)
          .flat()
          .forEach((e: any) => toast.error(e));
      } else if (msg) {
        toast.error(msg);
      }
    }
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-slate-200 shadow-xl p-10 max-w-md w-full text-center"
        >
          <div className="w-16 h-16 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} className="text-emerald-500" />
          </div>
          <h2 className="text-[18px] font-black text-[#0d2137] mb-2">Request Submitted</h2>
          <p className="text-[13px] text-slate-500 mb-6">
            The registration request has been submitted for review. An admin will approve it shortly.
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => navigate(isPortal ? "/la/property-portal" : `/la/dashboard/properties/${propertyId}`)}
              className="w-full py-2.5 bg-[#0d2137] text-white text-[13px] font-black uppercase tracking-tight hover:bg-slate-800 transition-colors"
            >
              Back to {isPortal ? "Portal" : "Property"}
            </button>
            {!isPortal && (
              <button
                onClick={() => navigate(`/la/dashboard/resident-requests`)}
                className="w-full py-2.5 border border-slate-200 text-slate-600 text-[13px] font-bold hover:bg-slate-50 transition-colors"
              >
                View All Requests
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  if (isLoadingProperty) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-[#1a56db]" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={32} className="text-red-400 mx-auto mb-3" />
          <p className="text-slate-500">Property not found.</p>
        </div>
      </div>
    );
  }

  const selectedTypeConfig = RESIDENT_TYPES.find((t) => t.value === watchedType);
  const isMultiUnit = property.is_multi_unit;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans">
      {/* ── Header ── */}
      <header className="bg-white border-b border-slate-200 px-4 py-2 sticky top-0 z-40 shadow-sm">
        <div className="max-w-[1200px] mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-7 h-7 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-[#1a56db] hover:border-[#1a56db] transition-all"
          >
            <ArrowLeft size={14} />
          </button>
          <div>
            <nav className="text-[8px] text-slate-400 uppercase tracking-widest font-black mb-0.5">
              {property.full_code} / Register Resident
            </nav>
            <h1 className="text-[15px] font-black text-[#0d2137] tracking-tighter leading-none">
              Resident Registration
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 pt-5">
        <div className="grid grid-cols-12 gap-5 items-start">
          {/* ── LEFT: Form ── */}
          <div className="col-span-12 lg:col-span-8 space-y-5">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

              {/* ── Section 1: Unit Selector (multi-unit only) ── */}
              {isMultiUnit && (
                <div className="bg-white border border-slate-200 p-5">
                  <SectionHeader step={1} title="Select Unit" subtitle="Choose the unit for this registration" icon={Building2} />
                  {!units || units.length === 0 ? (
                    <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 text-amber-700 text-[12px]">
                      <AlertCircle size={14} />
                      No units found for this property. Please add units first.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {units.map((unit) => {
                        const isSelected = String(watchedUnitId) === String(unit.id);
                        const colorCls = UNIT_TYPE_COLORS[unit.unit_type] ?? "";
                        return (
                          <button
                            key={unit.id}
                            type="button"
                            onClick={() => setValue("unit_id", String(unit.id))}
                            className={cn(
                              "border p-3 text-left transition-all",
                              isSelected
                                ? "border-[#1a56db] bg-[#eef3fb] shadow-sm"
                                : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                            )}
                          >
                            <p className="text-[13px] font-black text-[#0d2137]">Unit {unit.unit_number}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className={cn("text-[9px] font-bold uppercase px-1.5 py-0.5 border", colorCls)}>
                                {unit.unit_type}
                              </span>
                              {unit.floor_number != null && (
                                <span className="text-[9px] text-slate-400">Floor {unit.floor_number}</span>
                              )}
                            </div>
                            {unit.active_resident_count != null && (
                              <p className="text-[10px] text-slate-400 mt-1">
                                {unit.active_resident_count} resident{unit.active_resident_count !== 1 ? "s" : ""}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {errors.unit_id && (
                    <p className={cn(errorCls, "mt-2")}>⚠ {errors.unit_id.message}</p>
                  )}
                  <input type="hidden" {...register("unit_id", {
                    validate: (v) =>
                      !isMultiUnit || !!v || "Please select a unit for this multi-unit property",
                  })} />
                </div>
              )}

              {/* ── Section 2: Personal Identity ── */}
              <div className="bg-white border border-slate-200 p-5">
                <SectionHeader
                  step={isMultiUnit ? 2 : 1}
                  title="Personal Identity"
                  subtitle="Full legal name as on national ID"
                  icon={User}
                />
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Photo Upload */}
                  <label htmlFor="photo-upload" className="w-28 h-36 shrink-0 bg-slate-50 border-2 border-dashed border-app-muted/30 flex flex-col items-center justify-center text-center p-2 group hover:border-app-accent transition-all cursor-pointer overflow-hidden relative rounded-none">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover absolute inset-0 rounded-none" />
                    ) : (
                      <>
                        <Camera size={18} className="text-app-muted group-hover:text-app-accent mb-1" />
                        <p className="text-[9px] font-black text-app-muted uppercase tracking-tighter">Photo</p>
                        <p className="text-[8px] text-app-muted/60 mt-0.5">Click to browse</p>
                      </>
                    )}
                    <input id="photo-upload" type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
                  </label>

                  <div className="flex-1 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Field label="First Name" required error={errors.first_name?.message}>
                        <input
                          {...register("first_name", { required: "First name is required" })}
                          className={inputCls}
                          placeholder="e.g. Abebe"
                        />
                      </Field>
                      <Field label="Father's Name" required error={errors.middle_name?.message}>
                        <input
                          {...register("middle_name", { required: "Father's name is required" })}
                          className={inputCls}
                          placeholder="e.g. Kebede"
                        />
                      </Field>
                      <Field label="Grandfather's Name" error={errors.last_name?.message}>
                        <input
                          {...register("last_name")}
                          className={inputCls}
                          placeholder="e.g. Girma"
                        />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Field label="Gender" required>
                        <select {...register("gender")} className={inputCls}>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                        </select>
                      </Field>
                      <Field label="Date of Birth" error={errors.date_of_birth?.message}>
                        <input
                          type="date"
                          {...register("date_of_birth")}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Phone Number" error={errors.phone?.message}>
                        <input
                          {...register("phone")}
                          className={inputCls}
                          placeholder="+251 9..."
                        />
                      </Field>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-50">
                  <Field label="Fayda / National ID (FIN)" error={errors.fayda_fin?.message}>
                    <input
                      {...register("fayda_fin")}
                      className={inputCls}
                      placeholder="e.g. ET-000000000"
                    />
                  </Field>
                  <Field label="Nationality">
                    <input
                      {...register("nationality")}
                      className={inputCls}
                      placeholder="Ethiopian"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <Field label="Marital Status">
                    <select {...register("marital_status")} className={inputCls}>
                      <option value="single">Single</option>
                      <option value="married">Married</option>
                      <option value="divorced">Divorced</option>
                      <option value="widowed">Widowed</option>
                    </select>
                  </Field>
                  <Field label="Occupation">
                    <input
                      {...register("occupation")}
                      className={inputCls}
                      placeholder="e.g. Teacher, Merchant"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <Field label="Mother's Name">
                    <input
                      {...register("mother_name")}
                      className={inputCls}
                      placeholder="Mother's first name"
                    />
                  </Field>
                  <Field label="Place of Birth">
                    <input
                      {...register("birth_place")}
                      className={inputCls}
                      placeholder="City / Region"
                    />
                  </Field>
                </div>
              </div>

              {/* ── Section 3: Resident Type ── */}
              <div className="bg-white border border-slate-200 p-5">
                <SectionHeader
                  step={isMultiUnit ? 3 : 2}
                  title="Resident Type"
                  subtitle="Select the role of this person in the property"
                  icon={Users}
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availableTypes.map((t) => {
                    const isSelected = watchedType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setValue("type", t.value)}
                        className={cn(
                          "border p-3 text-left transition-all rounded-none",
                          isSelected
                            ? "border-app-dark bg-slate-100 font-bold"
                            : "border-slate-200 hover:border-app-muted hover:bg-slate-50"
                        )}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <t.icon
                            size={13}
                            className={isSelected ? "text-app-accent" : "text-app-muted"}
                          />
                          <span
                            className={cn(
                              "text-[12px] font-black uppercase tracking-tight",
                              isSelected ? "text-app-dark" : "text-app-dark/80"
                            )}
                          >
                            {t.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-app-muted leading-tight">{t.description}</p>
                      </button>
                    );
                  })}
                </div>
                <input type="hidden" {...register("type")} />
              </div>

              {/* ── Section 4: Type-specific fields ── */}
              <AnimatePresence mode="wait">
                {watchedType === "owner" && (
                  <motion.div
                    key="owner"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Ownership Details"
                      subtitle="Legal ownership documentation"
                      icon={Home}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Ownership Type" required>
                        <select {...register("ownership_type")} className={inputCls}>
                          <option value="sole">Sole Ownership</option>
                          <option value="joint">Joint Ownership</option>
                          <option value="co_ownership">Co-Ownership</option>
                          <option value="government_assigned">Government Assigned</option>
                        </select>
                      </Field>
                      <Field
                        label="Ownership Share (0.0001 – 1.0)"
                        required
                        error={errors.ownership_share?.message}
                      >
                        <input
                          type="number"
                          step="0.0001"
                          min="0.0001"
                          max="1"
                          {...register("ownership_share", {
                            required: "Ownership share is required",
                            min: { value: 0.0001, message: "Minimum share is 0.0001" },
                            max: { value: 1, message: "Maximum share is 1.0" },
                          })}
                          className={inputCls}
                          placeholder="e.g. 1 for 100%, 0.5 for 50%"
                        />
                      </Field>
                      <Field label="Title Deed Number" error={errors.title_deed_number?.message}>
                        <input
                          {...register("title_deed_number")}
                          className={inputCls}
                          placeholder="e.g. TD-2024-001234"
                        />
                      </Field>
                      <Field label="Land Holding Certificate No." error={errors.land_holding_certificate_number?.message}>
                        <input
                          {...register("land_holding_certificate_number")}
                          className={inputCls}
                          placeholder="e.g. LHC-AA-001234"
                        />
                      </Field>
                      <Field label="Acquisition Method">
                        <select {...register("acquisition_method")} className={inputCls}>
                          <option value="purchase">Purchase</option>
                          <option value="inheritance">Inheritance</option>
                          <option value="gift">Gift</option>
                          <option value="government_allocation">Government Allocation</option>
                          <option value="court_order">Court Order</option>
                          <option value="other">Other</option>
                        </select>
                      </Field>
                    </div>
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 text-[11px] text-amber-700 flex items-start gap-2">
                      <AlertCircle size={13} className="shrink-0 mt-0.5" />
                      At least one of Title Deed Number or Land Holding Certificate Number is recommended for ownership verification.
                    </div>
                  </motion.div>
                )}

                {watchedType === "family_member" && (
                  <motion.div
                    key="family"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Family Relationship"
                      subtitle="Relationship to the property owner"
                      icon={Users}
                    />
                    <Field label="Relationship" required>
                      <select {...register("relationship")} className={inputCls}>
                        <option value="spouse">Spouse</option>
                        <option value="child">Child</option>
                        <option value="parent">Parent</option>
                        <option value="sibling">Sibling</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                  </motion.div>
                )}

                {watchedType === "relative" && (
                  <motion.div
                    key="relative"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Relative Details"
                      subtitle="Extended family or temporary occupant"
                      icon={User}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Relationship Description" error={errors.relationship_description?.message}>
                        <input
                          {...register("relationship_description")}
                          className={inputCls}
                          placeholder="e.g. Cousin, Uncle, Friend..."
                        />
                      </Field>
                      <Field label="Expected Duration (months)" error={errors.expected_duration_months?.message}>
                        <input
                          type="number"
                          min="1"
                          {...register("expected_duration_months", {
                            min: { value: 1, message: "Must be at least 1 month" },
                          })}
                          className={inputCls}
                          placeholder="e.g. 6"
                        />
                      </Field>
                    </div>
                  </motion.div>
                )}

                {watchedType === "tenant" && (
                  <motion.div
                    key="tenant"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Tenancy Details"
                      subtitle="Rental contract information"
                      icon={Key}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Contract Number" required error={errors.contract_number?.message}>
                        <input
                          {...register("contract_number", { required: "Contract number is required for tenants" })}
                          className={inputCls}
                          placeholder="e.g. CNT-2024-001"
                        />
                      </Field>
                      <Field label="Monthly Rent (ETB)" required error={errors.monthly_rent?.message}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register("monthly_rent", { required: "Monthly rent is required" })}
                          className={inputCls}
                          placeholder="e.g. 5000"
                        />
                      </Field>
                      <Field label="Deposit Amount (ETB)" error={errors.deposit_amount?.message}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register("deposit_amount")}
                          className={inputCls}
                          placeholder="e.g. 10000"
                        />
                      </Field>
                      <Field label="Contract Start Date" required error={errors.contract_start_date?.message}>
                        <input
                          type="date"
                          {...register("contract_start_date", { required: "Start date is required" })}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Contract End Date" required error={errors.contract_end_date?.message}>
                        <input
                          type="date"
                          {...register("contract_end_date", {
                            required: "End date is required",
                            validate: (v) =>
                              !watchedContractStart ||
                              !v ||
                              v > watchedContractStart ||
                              "End date must be after start date",
                          })}
                          className={inputCls}
                        />
                      </Field>
                      {selectedUnit?.unit_type === "commercial" && (
                        <Field label="Business Name" error={errors.business_name?.message}>
                          <input
                            {...register("business_name")}
                            className={inputCls}
                            placeholder="e.g. Abebe Trading PLC"
                          />
                        </Field>
                      )}
                    </div>
                  </motion.div>
                )}

                {watchedType === "domestic_worker" && (
                  <motion.div
                    key="domestic"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Work Details"
                      subtitle="Type of domestic work performed"
                      icon={Briefcase}
                    />
                    <Field label="Work Type" required>
                      <select {...register("work_type")} className={inputCls}>
                        <option value="cook">Cook</option>
                        <option value="cleaner">Cleaner</option>
                        <option value="guard">Guard / Security</option>
                        <option value="driver">Driver</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                  </motion.div>
                )}

                {watchedType === "caretaker" && (
                  <motion.div
                    key="caretaker"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <SectionHeader
                      step={isMultiUnit ? 4 : 3}
                      title="Caretaker Details"
                      subtitle="Assignment and duration information"
                      icon={UserCheck}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Assigned By" required>
                        <select {...register("assigned_by")} className={inputCls}>
                          <option value="owner">Property Owner</option>
                          <option value="government">Government Authority</option>
                          <option value="association">Residents Association</option>
                        </select>
                      </Field>
                      <Field label="Duration (months)" error={errors.duration_months?.message}>
                        <input
                          type="number"
                          min="1"
                          {...register("duration_months", {
                            min: { value: 1, message: "Must be at least 1 month" },
                          })}
                          className={inputCls}
                          placeholder="e.g. 12"
                        />
                      </Field>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Submit ── */}
              <div className="bg-white border border-slate-200 p-5 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-5 py-2.5 border border-slate-200 text-slate-600 text-[13px] font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={batchRegister.isPending}
                  className="flex items-center gap-2 px-8 py-2.5 bg-[#0d2137] text-white text-[13px] font-black uppercase tracking-tight hover:bg-slate-800 transition-colors disabled:opacity-60"
                >
                  {batchRegister.isPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  {batchRegister.isPending ? "Submitting..." : "Submit Registration"}
                </button>
              </div>
            </form>
          </div>

          {/* ── RIGHT: Side Panel ── */}
          <div className="col-span-12 lg:col-span-4 space-y-4 lg:sticky lg:top-[56px]">

            {/* Property summary */}
            <div className="bg-white border border-slate-200 p-4">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Property</p>
              <p className="text-[18px] font-black text-[#0d2137] font-mono tracking-tight">{property.full_code}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  "text-[9px] font-bold uppercase px-2 py-0.5 border",
                  property.is_multi_unit
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                )}>
                  {property.is_multi_unit ? "Multi-Unit" : "Single Unit"}
                </span>
                <span className="text-[9px] font-bold uppercase px-2 py-0.5 border bg-emerald-50 text-app-success border-emerald-200">
                  {property.status}
                </span>
              </div>
            </div>

            {/* Selected unit summary */}
            {selectedUnit && (
              <div className="bg-white border border-slate-200 p-4">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Selected Unit</p>
                <p className="text-[16px] font-black text-[#0d2137]">Unit {selectedUnit.unit_number}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={cn(
                    "text-[9px] font-bold uppercase px-2 py-0.5 border",
                    UNIT_TYPE_COLORS[selectedUnit.unit_type]
                  )}>
                    {selectedUnit.unit_type}
                  </span>
                  {selectedUnit.floor_number != null && (
                    <span className="text-[10px] text-slate-400">Floor {selectedUnit.floor_number}</span>
                  )}
                </div>
                {selectedUnit.active_resident_count != null && (
                  <p className="text-[11px] text-slate-400 mt-2">
                    {selectedUnit.active_resident_count} current resident{selectedUnit.active_resident_count !== 1 ? "s" : ""}
                  </p>
                )}
                {selectedUnit.area_sqm && (
                  <p className="text-[11px] text-slate-400 mt-1">{selectedUnit.area_sqm} sqm</p>
                )}
              </div>
            )}

            {/* Registration type summary */}
            {selectedTypeConfig && (() => {
              const TypeIcon = selectedTypeConfig.icon;
              return (
                <div className="bg-[#0d2137] p-4">
                  <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-3">Registering As</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-white/10 flex items-center justify-center">
                      <TypeIcon size={16} className="text-white" />
                    </div>
                    <div>
                      <p className="text-[14px] font-black text-white">{selectedTypeConfig.label}</p>
                      <p className="text-[10px] text-white/50">{selectedTypeConfig.description}</p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Info box */}
            <div className="p-4 bg-blue-50 border border-blue-100 text-[11px] text-blue-700 space-y-2">
              <p className="font-black uppercase tracking-wider text-[9px] text-blue-500">How it works</p>
              <p>This request will be submitted for admin review. Once approved, a digital resident ID will be automatically issued.</p>
              <p className="text-blue-500">Processing typically takes 1–2 business days.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

