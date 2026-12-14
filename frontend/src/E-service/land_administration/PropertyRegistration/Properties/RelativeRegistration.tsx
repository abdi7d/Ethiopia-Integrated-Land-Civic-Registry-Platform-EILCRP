import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  ArrowLeft, Search, Bell, History, RotateCcw, 
  UserPlus, ShieldCheck, HelpCircle, 
  Camera, ChevronDown, Save, FileText, X,
  Clock, MapPin, AlertTriangle, FileCheck
} from "lucide-react";
import { motion } from "framer-motion";
import { useProperty } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";

// ─── Sub-components ──────────────────────────────────────────────────────────

const FormSection = ({ title, icon: Icon, children }: any) => (
  <div className="bg-white border border-slate-200 shadow-sm p-4 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
        <Icon size={14} />
      </div>
      <h3 className="text-[12px] font-black text-[#0d2137] tracking-tight uppercase">{title}</h3>
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
);

const InputGroup = ({ label, children, required, error }: any) => (
  <div className="flex flex-col gap-1">
    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error && <p className="text-[9px] text-red-500 font-bold mt-0.5">⚠ {error}</p>}
  </div>
);

const Input = ({ placeholder, type = "text", ...props }: any) => (
  <input 
    type={type}
    placeholder={placeholder}
    className="w-full px-3 py-1.5 bg-white border border-slate-200 text-[11px] font-medium placeholder:text-slate-300 outline-none focus:border-blue-600 transition-all"
    {...props}
  />
);

const Select = ({ children, ...props }: any) => (
  <div className="relative group">
    <select 
      className="w-full px-3 py-1.5 bg-white border border-slate-200 text-[11px] font-medium outline-none focus:border-blue-600 transition-all appearance-none cursor-pointer"
      {...props}
    >
      {children}
    </select>
    <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-colors" />
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

export default function RelativeRegistration() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading } = useProperty(id ? Number(id) : undefined);
  const registerMut = useBatchRegisterResidents();
  const { data: systemRoot } = useSystemRoot();

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      gender: "",
      phone: "",
      type: "relative",
    }
  });

  const onSubmit = async (data: any) => {
    if (!id) return;
    try {
      await registerMut.mutateAsync({
        propertyId: Number(id),
        persons: [{ 
          ...data,
          gender: data.gender || 'male'
        }]
      });
      toast.success("Relative registration request submitted");
      navigate(`/la/dashboard/properties/${id}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit request");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400">Loading...</div>;
  if (!property) return <div className="p-20 text-center font-bold text-slate-400">Property not found.</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans text-app-dark">
      
      {/* ── Header ── */}
      <header className="bg-white border-b border-slate-200 px-4 py-1.5 sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate(-1)}
              className="w-7 h-7 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-blue-600 transition-all"
            >
              <ArrowLeft size={14} />
            </button>
            <div>
              <nav className="flex items-center gap-1.5 text-[8px] text-slate-400 uppercase tracking-widest font-black mb-0.5">
                <Link to="/la/dashboard/house-owners" className="hover:text-blue-600 transition-colors">Residents</Link>
                <span className="text-slate-300">/</span>
                <span className="text-slate-600">Temp Registration</span>
              </nav>
              <h1 className="text-[15px] font-black text-[#0d2137] tracking-tight leading-none uppercase">
                Resident / Relative
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="bg-[#0d2137] text-white px-3 py-1.5 text-[8px] font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">
              Sync
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 pt-1 pb-8">
        <div className="max-w-4xl mb-4">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-tight">
            Municipal Resident Registry: Temporary Occupancy
          </p>
        </div>

        <div className="grid grid-cols-12 gap-10 items-start">
          
          {/* FORM COLUMN */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            
            {/* 1. Personal Information */}
            <FormSection title="Personal Identity" icon={UserPlus}>
               <div className="flex gap-8">
                <div className="w-28 h-36 bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-3 group hover:border-blue-300 transition-all cursor-pointer">
                  <Camera size={18} className="text-slate-300 group-hover:text-blue-600 mb-1" />
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Photo</p>
                </div>
                <div className="flex-1 grid grid-cols-1 gap-4">
                  <div className="grid grid-cols-3 gap-4">
                    <InputGroup label="First" required error={errors.first_name?.message}>
                      <Input placeholder="First" {...register("first_name", { required: "Required" })} />
                    </InputGroup>
                    <InputGroup label="Father" required error={errors.middle_name?.message}>
                      <Input placeholder="Father" {...register("middle_name", { required: "Required" })} />
                    </InputGroup>
                    <InputGroup label="Grandfather" required error={errors.last_name?.message}>
                      <Input placeholder="Grandfather" {...register("last_name", { required: "Required" })} />
                    </InputGroup>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <InputGroup label="Gender" required error={errors.gender?.message}>
                      <Select className="py-2.5 text-[12px]" {...register("gender", { required: "Required" })}>
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </Select>
                    </InputGroup>
                    <InputGroup label="Phone" required error={errors.phone?.message}>
                      <Input placeholder="+251..." className="py-2.5 text-[12px]" {...register("phone", { required: "Required" })} />
                    </InputGroup>
                  </div>
                </div>
              </div>
            </FormSection>

            {/* 2. Stay Details */}
            <FormSection title="Stay Logistics" icon={Clock}>
              <div className="grid grid-cols-1 gap-4">
                <InputGroup label="Stay Purpose" required>
                  <textarea 
                    placeholder="Reason for residency..."
                    className="w-full px-4 py-2 bg-white border border-slate-200 text-[12px] font-medium outline-none focus:border-blue-600 transition-all min-h-[60px] resize-none"
                  />
                </InputGroup>
                
                <div className="grid grid-cols-2 gap-6">
                  <InputGroup label="Start" required>
                    <Input type="date" className="py-2.5 text-[12px]" />
                  </InputGroup>
                  <InputGroup label="Duration" required>
                    <Select className="py-2.5 text-[12px]">
                      <option value="">Select</option>
                      <option value="short">Short Term</option>
                      <option value="long">Long Term</option>
                    </Select>
                  </InputGroup>
                </div>
              </div>
            </FormSection>

            {/* 3. Identity Verification */}
            <FormSection title="Identity Documents" icon={ShieldCheck}>
              <div className="grid grid-cols-2 gap-8">
                <InputGroup label="National ID Number (if applicable)">
                  <Input placeholder="ID-xxxx-xxxx" />
                </InputGroup>
                <InputGroup label="Family Confirmation Letter" required>
                  <div className="border border-slate-200 p-4 flex items-center justify-between bg-slate-50 group hover:border-blue-200 cursor-pointer transition-colors">
                    <span className="text-[13px] text-slate-400 font-medium italic">Upload document...</span>
                    <FileText size={18} className="text-slate-300 group-hover:text-blue-600" />
                  </div>
                </InputGroup>
              </div>
            </FormSection>

            <div className="flex items-center justify-end gap-5 pt-6">
              <button onClick={() => navigate(-1)} className="text-[14px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
                Cancel
              </button>
              <button 
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending}
                className="bg-[#0d2137] text-white px-10 py-5 text-[14px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl disabled:opacity-50"
              >
                {registerMut.isPending ? "Submitting..." : "Register Relative"}
              </button>
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="col-span-12 lg:col-span-4 space-y-8 sticky top-32">
            
            {/* Active Property */}
            <div className="bg-[#0d2137] text-white p-10 shadow-2xl space-y-8">
               <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/40 border-b border-white/5 pb-5">Registry Context</h4>
               <div className="space-y-6">
                  <div>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-1.5">Property Location</p>
                    <p className="text-[18px] font-black font-mono leading-none">{property.full_code}</p>
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 p-5 border border-white/5">
                     <div className="w-10 h-10 rounded-sm bg-blue-600 flex items-center justify-center shrink-0">
                        <MapPin size={20} />
                     </div>
                      <div>
                         <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-0.5">Assigned Woreda / Sub-city</p>
                         <p className="text-[14px] font-black uppercase">{systemRoot?.name || 'Gelan Sub-city'}</p>
                      </div>
                  </div>
               </div>
            </div>

            {/* Registration Actions */}
            <div className="bg-white border border-slate-200 p-10 shadow-sm space-y-8 text-center">
               <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                  <FileCheck size={28} />
               </div>
               <div className="space-y-3">
                  <h5 className="text-[16px] font-black text-[#0d2137] uppercase tracking-tight">Save Registration</h5>
                  <p className="text-[13px] text-slate-500 font-medium leading-relaxed">
                    Once submitted, this temporary occupancy will be marked as **Pending Review** until field verification.
                  </p>
               </div>
               <div className="space-y-4">
                  <button 
                    onClick={handleSubmit(onSubmit)}
                    disabled={registerMut.isPending}
                    className="w-full bg-blue-600 text-white py-5 text-[14px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/10 disabled:opacity-50"
                  >
                    {registerMut.isPending ? "Submitting..." : "Submit to Registry"}
                  </button>
                  <button className="w-full border border-slate-200 bg-white py-5 text-[14px] font-black uppercase tracking-widest text-slate-700 hover:bg-slate-50 transition-all">
                    Save as Draft
                  </button>
               </div>
            </div>

            {/* Warning */}
            <div className="bg-red-50 border border-red-100 p-6 flex gap-4">
               <AlertTriangle size={24} className="text-red-500 shrink-0" />
               <p className="text-[12px] text-red-900/70 font-bold leading-relaxed">
                 Misreporting residents or failing to register occupants may lead to fines according to the **Revised Housing Proclamation**.
               </p>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
