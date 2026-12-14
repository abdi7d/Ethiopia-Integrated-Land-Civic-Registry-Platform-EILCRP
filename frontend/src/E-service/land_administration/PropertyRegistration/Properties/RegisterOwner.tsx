import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  ArrowLeft, 
  ShieldCheck, 
  Camera, ChevronDown, 
  CheckCircle2, Building2, MapPin, Globe
} from "lucide-react";
import { useProperty } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useTransitionPropertyStatus } from "../../../../hooks/useProperties";
import { useTrilingual } from "@/store/useLanguageStore";

// ─── Sub-components ──────────────────────────────────────────────────────────

const FormSection = ({ number, title, children }: any) => (
  <div className="bg-white border border-app-muted/30 shadow-xs p-4 space-y-4 rounded-none">
    <div className="flex items-center gap-3 border-b border-slate-100 pb-2.5">
      <div className="w-6 h-6 rounded-none bg-app-dark flex items-center justify-center text-white text-[11px] font-black shrink-0">
        {number}
      </div>
      <h3 className="text-[12px] font-black text-app-dark tracking-wide uppercase">{title}</h3>
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
);

const InputGroup = ({ label, children, required, error }: any) => (
  <div className="flex flex-col gap-1">
    <label className="text-[9.5px] font-black text-app-muted uppercase tracking-wider flex items-center gap-1">
      {label} {required && <span className="text-app-accent">*</span>}
    </label>
    {children}
    {error && <p className="text-[9px] text-app-accent font-bold mt-0.5">⚠ {error}</p>}
  </div>
);

const Input = ({ placeholder, type = "text", className = "", ...props }: any) => (
  <input 
    type={type}
    placeholder={placeholder}
    className={cn(
      "w-full px-3 py-1.5 bg-white border border-app-muted/40 text-[11px] font-medium text-app-dark placeholder:text-app-muted outline-none focus:border-app-dark rounded-none transition-all",
      className
    )}
    {...props}
  />
);

const Select = ({ children, className = "", ...props }: any) => (
  <div className="relative group">
    <select 
      className={cn(
        "w-full px-3 py-1.5 bg-white border border-app-muted/40 text-[11px] font-medium text-app-dark outline-none focus:border-app-dark rounded-none transition-all appearance-none cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none transition-colors" />
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

export default function RegisterOwner() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading } = useProperty(id ? Number(id) : undefined);
  const registerMut = useBatchRegisterResidents();
  const transitionMut = useTransitionPropertyStatus();
  const { t } = useTrilingual();
  
  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [isLocalResident, setIsLocalResident] = React.useState(true);

  const isNonResidential = property?.property_type?.category?.code && property?.property_type?.category?.code !== 'residential';

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      fayda_fin: "",
      phone: "",
      digital_id: "",
      gender: "male",
      date_of_birth: "",
      nationality: "Ethiopian",
      marital_status: "single",
      mother_name: "",
      birth_place: "",
      occupation: "",
      attached_resident_id: "",
      external_kebele_id: "",
      commuter_home_city: "",
      work_email: "",
      employee_id: "",
      designation: "Principal",
    }
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data: any) => {
    if (!id) return;
    try {
      const formData = new FormData();
      
      // Determine explicit scenario
      const scenario = isNonResidential
        ? (isLocalResident ? "intra_city_resident" : "external_commuter")
        : (isLocalResident 
            ? (data.attached_resident_id ? "intra_city_resident" : "on_site_resident") 
            : "external_commuter");

      const personData = { 
        ...data, 
        type: 'owner',
        is_local_resident: isLocalResident ? 'yes' : 'no',
        residency_scenario: scenario
      };

      Object.entries(personData).forEach(([key, val]) => {
        if (val !== null && val !== undefined && val !== '') {
          formData.append(`persons[0][${key}]`, String(val));
        }
      });

      if (photoFile) {
        formData.append('persons[0][photo]', photoFile);
      }

      await registerMut.mutateAsync({ propertyId: Number(id), formData });

      if (isNonResidential) {
        await transitionMut.mutateAsync({ id: Number(id), status: 'draft' as any });
        toast.success(t(
          "Institutional property registered as Draft. Awaiting Institutional Verification approval.",
          "ተቋማዊ ይዞታ በረቂቅነት ተመዝግቧል። ተቋማዊ ማረጋገጫ በመጠባበቅ ላይ።",
          "Qabeenyi dhaabbataa akka wixineetti galmaa'eera."
        ));
      } else {
        await transitionMut.mutateAsync({ id: Number(id), status: 'draft' as any });
        toast.success(t(
          "Property owner registered as Draft. Awaiting Government Verification.",
          "ባለይዞታው በረቂቅነት ተመዝግቧል። የመንግስት ማረጋገጫ በመጠባበቅ ላይ።",
          "Abbaan qabeenyaa akka wixineetti galmaa'eera."
        ));
      }
      navigate(`/la/dashboard/properties/${id}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit request");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-app-muted">Loading Ownership Workflow...</div>;
  if (!property) return <div className="p-20 text-center font-bold text-app-muted">Property not found.</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans text-app-dark">
      
      {/* ── Header ── */}
      <header className="bg-white border-b border-app-muted/30 px-4 py-2 sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <button 
              onClick={() => navigate(-1)}
              className="w-7 h-7 flex items-center justify-center text-app-dark bg-slate-100 hover:bg-slate-200 transition-colors rounded-none cursor-pointer"
            >
              <ArrowLeft size={14} />
            </button>
            <div className="min-w-0">
              <nav className="flex items-center gap-1.5 text-[8.5px] text-app-muted uppercase tracking-widest font-black mb-0.5">
                <Link to="/la/dashboard/properties" className="hover:text-app-dark transition-colors">Cadastre Registry</Link>
                <span className="text-slate-300">→</span>
                <span className="text-app-dark">{isNonResidential ? "Institutional Assignment" : "Ownership Registration"}</span>
              </nav>
              <h1 className="text-[14px] font-black text-app-dark tracking-wide leading-none uppercase">
                {isNonResidential ? "Principal / Authorized Stakeholder" : "Primary Property Owner"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-100 text-app-dark border border-app-muted/30">
              {property.full_code}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 pt-4 pb-8">
        <div className="grid grid-cols-12 gap-6 items-start">
          
          {/* FORM COLUMN */}
          <div className="col-span-12 lg:col-span-8 space-y-4">
            
            {/* 1. Identity Verification */}
            <FormSection number="1" title={isNonResidential ? "Representative Personal Identity" : "Primary Identity"}>
              <div className="flex flex-col sm:flex-row gap-6">
                {/* Photo Upload */}
                <label htmlFor="photo-upload" className="w-28 h-36 shrink-0 bg-slate-50 border-2 border-dashed border-app-muted/40 flex flex-col items-center justify-center text-center p-2 group hover:border-app-dark transition-all cursor-pointer overflow-hidden relative rounded-none">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover absolute inset-0" />
                  ) : (
                    <>
                      <Camera size={18} className="text-app-muted group-hover:text-app-dark mb-1" />
                      <p className="text-[9px] font-black text-app-muted uppercase tracking-wider">Photo</p>
                      <p className="text-[8px] text-slate-400 mt-0.5">Click to browse</p>
                    </>
                  )}
                  <input id="photo-upload" type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
                </label>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                  <InputGroup label="First Name" required error={errors.first_name?.message}>
                    <Input placeholder="First name" {...register("first_name", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="Father's Name" required error={errors.middle_name?.message}>
                    <Input placeholder="Father's name" {...register("middle_name", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="Grandfather's Name" required error={errors.last_name?.message}>
                    <Input placeholder="Grandfather's name" {...register("last_name", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="Gender" required>
                    <Select {...register("gender")}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </Select>
                  </InputGroup>
                  <InputGroup label="Date of Birth">
                    <Input type="date" {...register("date_of_birth")} />
                  </InputGroup>
                  <InputGroup label="National ID / Fayda FIN">
                    <Input placeholder="Fayda ID number" {...register("fayda_fin")} />
                  </InputGroup>
                </div>
              </div>
            </FormSection>

            {/* 2. Additional Profile / Institutional Details */}
            <FormSection number="2" title={isNonResidential ? "Institutional Role & Contact Assignment" : "Additional Information"}>
              {isNonResidential ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                  <InputGroup label="Official Work Phone" required error={errors.phone?.message}>
                    <Input placeholder="e.g. +251 9xx xxx xxxx" {...register("phone", { required: "Work phone is required" })} />
                  </InputGroup>
                  <InputGroup label="Official Work Email" error={errors.work_email?.message}>
                    <Input placeholder="e.g. principal@institution.et" {...register("work_email")} />
                  </InputGroup>
                  <InputGroup label="Staff Registry / Employee ID" required error={errors.employee_id?.message}>
                    <Input placeholder="e.g. EMP-2026-09" {...register("employee_id", { required: "Employee ID is required" })} />
                  </InputGroup>
                  <InputGroup label="Designation / Official Role" required>
                    <Select {...register("designation")}>
                      <option value="Principal">Principal</option>
                      <option value="Vice Principal">Vice Principal</option>
                      <option value="General Manager">General Manager</option>
                      <option value="Administrative Director">Administrative Director</option>
                      <option value="Legal Representative">Legal Representative</option>
                    </Select>
                  </InputGroup>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                  <InputGroup label="Phone">
                    <Input placeholder="+251 9xx xxx xxxx" {...register("phone")} />
                  </InputGroup>
                  <InputGroup label="Nationality">
                    <Input placeholder="Ethiopian" {...register("nationality")} />
                  </InputGroup>
                  <InputGroup label="Marital Status">
                    <Select {...register("marital_status")}>
                      <option value="single">Single</option>
                      <option value="married">Married</option>
                      <option value="divorced">Divorced</option>
                      <option value="widowed">Widowed</option>
                    </Select>
                  </InputGroup>
                  <InputGroup label="Occupation">
                    <Input placeholder="e.g. Merchant, Civil Servant" {...register("occupation")} />
                  </InputGroup>
                  <InputGroup label="Mother's Name">
                    <Input placeholder="Mother's first name" {...register("mother_name")} />
                  </InputGroup>
                  <InputGroup label="Place of Birth">
                    <Input placeholder="City / Region" {...register("birth_place")} />
                  </InputGroup>
                </div>
              )}
            </FormSection>

            {/* 3. Stakeholder Origin (2 Scenarios for Non-Residential, 3 Scenarios for Residential) */}
            <FormSection 
              number="3" 
              title={isNonResidential ? "Institutional Stakeholder Origin & Resident Link" : "Residency Context & Origin"}
            >
              <div className="space-y-4">
                {/* 2-Way Stakeholder Origin Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 select-none">
                  <button
                    type="button"
                    onClick={() => setIsLocalResident(true)}
                    className={`py-2 px-3 border transition-all cursor-pointer rounded-none flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-center ${
                      isLocalResident
                        ? "border-app-accent text-app-accent bg-app-accent/5 border-l-[3.5px]"
                        : "border-app-muted/30 text-app-muted bg-transparent hover:border-app-muted hover:text-app-dark"
                    }`}
                  >
                    <MapPin size={13} className={isLocalResident ? "text-app-accent" : "text-app-muted"} />
                    <span>{t("City Resident Stakeholder (Local Digital ID)", "የከተማ ነዋሪ ባለድርሻ", "Jiraataa Magaalaa")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLocalResident(false)}
                    className={`py-2 px-3 border transition-all cursor-pointer rounded-none flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-center ${
                      !isLocalResident
                        ? "border-app-accent text-app-accent bg-app-accent/5 border-l-[3.5px]"
                        : "border-app-muted/30 text-app-muted bg-transparent hover:border-app-muted hover:text-app-dark"
                    }`}
                  >
                    <Globe size={13} className={!isLocalResident ? "text-app-accent" : "text-app-muted"} />
                    <span>{t("External / Commuter Stakeholder", "የውጭ / ተመላላሽ ባለድርሻ", "Qondaaltota Alaa")}</span>
                  </button>
                </div>

                {/* Scenario A: Local Resident ID Link */}
                {isLocalResident && (
                  <div className="space-y-3 bg-white border border-slate-200 p-3.5 rounded-none">
                    <InputGroup 
                      label={isNonResidential ? "Attached Resident Digital ID Number" : "Existing Resident Digital ID Number (Optional)"} 
                      required={isNonResidential} 
                      error={errors.attached_resident_id?.message}
                    >
                      <Input
                        placeholder="e.g. RES-GL-001092"
                        className="font-mono font-bold uppercase"
                        {...register("attached_resident_id", { required: isNonResidential ? "Resident Digital ID is required for local stakeholders" : false })}
                      />
                    </InputGroup>
                    <p className="text-[10px] text-app-success font-medium">
                      ✓ {isNonResidential 
                          ? "Connects this institutional representative role to their residential citizen profile for unified tracking." 
                          : "If owner already has a Digital ID in another Kebele/Woreda, enter it to link records."}
                    </p>
                  </div>
                )}

                {/* Scenario B: External Commuter Stakeholder */}
                {!isLocalResident && (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 p-3.5 rounded-none">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <InputGroup label="Origin Region / City" required error={errors.commuter_home_city?.message}>
                        <Input
                          placeholder="e.g. Addis Ababa / Adama"
                          {...register("commuter_home_city", { required: !isLocalResident ? "Origin city is required" : false })}
                        />
                      </InputGroup>
                      <InputGroup label="Origin Kebele / External ID Number" required error={errors.external_kebele_id?.message}>
                        <Input
                          placeholder="e.g. W03 / Kebele 08 ID"
                          {...register("external_kebele_id", { required: !isLocalResident ? "External ID number is required" : false })}
                        />
                      </InputGroup>
                    </div>
                    <p className="text-[10px] text-amber-800 font-medium">
                      ℹ External commuter stakeholders are registered for asset administration without issuing a local resident card.
                    </p>
                  </div>
                )}
              </div>
            </FormSection>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button 
                type="button"
                onClick={() => navigate(-1)} 
                className="px-4 py-2 text-[11px] font-black text-app-muted uppercase tracking-wider hover:text-app-dark transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending || transitionMut.isPending}
                className="px-6 py-2.5 text-[11.5px] font-black uppercase tracking-wider bg-app-accent hover:bg-app-accent-dark text-white rounded-none cursor-pointer transition-colors shadow-xs disabled:opacity-50"
              >
                {(registerMut.isPending || transitionMut.isPending) ? "Submitting..." : (isNonResidential ? "Register Institutional Stakeholder" : "Register Property Owner")}
              </button>
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="col-span-12 lg:col-span-4 space-y-4 sticky top-20">
            
            {/* Active Context */}
            <div className="bg-app-dark text-white p-4 space-y-4 shadow-xs rounded-none">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Property Code</span>
                <span className="text-[10.5px] font-mono font-bold text-app-accent">{property.full_code}</span>
              </div>
              <div>
                <p className="text-[9.5px] font-bold text-slate-300 uppercase tracking-wider mb-1">Category & Type</p>
                <p className="text-[13px] font-black tracking-tight">{property.property_type?.name || 'Standard Property'}</p>
                <p className="text-[10.5px] text-slate-300 mt-0.5 capitalize">
                  Category: {property.property_type?.category?.name || 'Residential'}
                </p>
              </div>
            </div>

            {/* Verification Note */}
            <div className="bg-white border border-app-muted/30 p-4 space-y-3 shadow-xs rounded-none">
               <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <ShieldCheck size={16} className="text-app-success" />
                  <h5 className="text-[11.5px] font-black text-app-dark uppercase tracking-wide">Government Verification</h5>
               </div>
               <ul className="space-y-2 text-[11px] text-app-muted">
                 <li className="flex items-center gap-2">
                   <CheckCircle2 size={13} className="text-app-success" /> National ID / Fayda Validation
                 </li>
                 <li className="flex items-center gap-2">
                   <CheckCircle2 size={13} className="text-app-success" /> Title Deed & Cadastre Verification
                 </li>
                 <li className="flex items-center gap-2">
                   <CheckCircle2 size={13} className="text-app-success" /> Stakeholder Authority Authentication
                 </li>
               </ul>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

