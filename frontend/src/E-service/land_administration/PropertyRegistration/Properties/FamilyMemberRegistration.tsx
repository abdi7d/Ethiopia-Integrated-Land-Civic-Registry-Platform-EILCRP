import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  ArrowLeft, Search, Bell, History, RotateCcw, 
  UserPlus, ShieldCheck, HelpCircle, 
  Camera, ChevronDown, Save, FileText, X
} from "lucide-react";
import { motion } from "framer-motion";
import { useProperty } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

// ─── Sub-components ──────────────────────────────────────────────────────────

const FormSection = ({ number, title, children }: any) => (
  <div className="bg-white border border-slate-200 shadow-sm p-4 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-6 h-6 rounded-full bg-[#0d2137] flex items-center justify-center text-white text-[10px] font-black shrink-0">
        {number}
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

export default function FamilyMemberRegistration() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading } = useProperty(id ? Number(id) : undefined);
  const registerMut = useBatchRegisterResidents();

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      gender: "",
      date_of_birth: "",
      type: "family_member",
      phone: "",
    }
  });

  const onSubmit = async (data: any) => {
    if (!id) return;
    try {
      await registerMut.mutateAsync({
        propertyId: Number(id),
        persons: [{ ...data }]
      });
      toast.success("Family registration request submitted");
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
          <div className="flex items-center gap-3 flex-1">
            <button 
              onClick={() => navigate(-1)}
              className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <ArrowLeft size={14} />
            </button>
            <div className="min-w-0">
              <nav className="flex items-center gap-1.5 text-[8px] text-slate-400 uppercase tracking-widest font-black mb-0.5">
                <Link to="/la/dashboard/house-owners" className="hover:text-blue-600 transition-colors">Residents</Link>
                <span className="text-slate-300">/</span>
                <span className="text-slate-600">Family</span>
              </nav>
              <h1 className="text-[15px] font-black text-[#0d2137] tracking-tight leading-none uppercase">
                Add Member
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
             <div className="relative group min-w-[200px]">
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 outline-none text-[10px] font-medium transition-all"
              />
            </div>
            <button className="bg-[#0d2137] text-white px-3 py-1.5 text-[8px] font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">
              Sync
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 pt-1 pb-8">
        <div className="max-w-4xl mb-4">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-tight">
            Municipal Occupancy Registry: Family Mapping System
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6 items-start">
          
          {/* FORM COLUMN */}
          <div className="col-span-8 space-y-6">
            
            {/* 1. Personal Information */}
            <FormSection number="1" title="Personal Identity">
              <div className="flex gap-8">
                <div className="w-32 flex flex-col gap-2">
                  <div className="w-32 h-36 bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-3 group hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer">
                    <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-400 group-hover:text-blue-600 mb-1">
                      <Camera size={14} />
                    </div>
                    <p className="text-[9px] font-black text-slate-400 group-hover:text-blue-600 uppercase tracking-tighter">Upload</p>
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-[10px] font-black text-[#0d2137] uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Portrait Specs</h4>
                  <ul className="space-y-1 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                    <li>• White background</li>
                    <li>• Front facing</li>
                    <li>• Max 2MB</li>
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <InputGroup label="First Name" required error={errors.first_name?.message}>
                  <Input placeholder="Legal name" className="py-2.5 text-[12px]" {...register("first_name", { required: "Required" })} />
                </InputGroup>
                <InputGroup label="Father's Name" required error={errors.middle_name?.message}>
                  <Input placeholder="Father's name" className="py-2.5 text-[12px]" {...register("middle_name", { required: "Required" })} />
                </InputGroup>
                <InputGroup label="Grandfather's Name" required error={errors.last_name?.message}>
                  <Input placeholder="Grandfather's name" className="py-2.5 text-[12px]" {...register("last_name", { required: "Required" })} />
                </InputGroup>
                <div className="grid grid-cols-2 gap-3">
                  <InputGroup label="Gender" required error={errors.gender?.message}>
                    <Select className="py-2.5 text-[12px]" {...register("gender", { required: "Required" })}>
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </Select>
                  </InputGroup>
                  <InputGroup label="DOB" required error={errors.date_of_birth?.message}>
                    <Input type="date" className="py-2.5 text-[12px]" {...register("date_of_birth", { required: "Required" })} />
                  </InputGroup>
                </div>
              </div>
            </FormSection>

            {/* 2. Family Relationship */}
            <FormSection number="2" title="Registry Link">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <InputGroup label="Relationship" required error={errors.type?.message}>
                  <Select className="py-2.5 text-[12px]" {...register("type", { required: "Required" })}>
                    <option value="family_member">Select link</option>
                    <option value="spouse">Spouse</option>
                    <option value="child">Child (Son/Daughter)</option>
                  </Select>
                </InputGroup>
                <InputGroup label="Head of Household">
                  <div className="relative group">
                    <Input value="Abebe Kebede" disabled className="bg-slate-50 text-slate-400 border-slate-200 py-2.5 text-[12px] font-bold" />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
                      <ShieldCheck size={12} />
                    </div>
                  </div>
                </InputGroup>
              </div>
            </FormSection>

            {/* 3. Address History */}
            <FormSection number="3" title="Residency Log">
              <div className="space-y-4">
                <InputGroup label="Prior Address">
                  <textarea 
                    placeholder="Previous location details..."
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 text-[12px] font-medium placeholder:text-slate-300 outline-none focus:border-blue-600 transition-all min-h-[80px] resize-none"
                  />
                </InputGroup>
              </div>
            </FormSection>

            {/* Action buttons at bottom */}
            <div className="flex items-center justify-end gap-4 pt-10">
              <button onClick={() => navigate(-1)} className="px-8 py-4 text-[13px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
                Cancel Registration
              </button>
              <button 
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending}
                className="px-12 py-4 bg-[#0d2137] text-white text-[13px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-50"
              >
                {registerMut.isPending ? "Submitting..." : "Save & Continue"}
              </button>
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="col-span-4 space-y-8 sticky top-32">
            
            {/* Active Context */}
            <div className="bg-[#0d2137] text-white p-8 space-y-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <UserPlus size={100} />
              </div>
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white/50 border-b border-white/10 pb-4">Active Context</h4>
              
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Property Code</p>
                  <p className="text-[18px] font-black tracking-tight font-mono">{property.full_code}</p>
                </div>
                <div className="flex items-center gap-4 bg-white/5 p-4 border border-white/10">
                  <div className="w-10 h-10 rounded-sm bg-blue-600 flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest leading-none mb-1">Primary Owner</p>
                    <p className="text-[14px] font-black truncate leading-tight">Abebe Kebede Tessema</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Card */}
            <div className="bg-white border border-slate-200 p-8 space-y-6 shadow-sm">
              <h4 className="text-[12px] font-black text-[#0d2137] uppercase tracking-widest">Submission Actions</h4>
              <div className="space-y-3">
                <button 
                  onClick={handleSubmit(onSubmit)}
                  disabled={registerMut.isPending}
                  className="w-full flex items-center justify-center gap-3 bg-blue-600 text-white py-4 text-[13px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/10 disabled:opacity-50"
                >
                  <Save size={18} /> {registerMut.isPending ? "Saving..." : "Save Family Member"}
                </button>
                <button className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 text-slate-700 py-4 text-[13px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all">
                  Save as Draft
                </button>
              </div>
              <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                By clicking 'Save', you confirm that the provided information is verified against the physical national identity document of the applicant.
              </p>
            </div>

            {/* Help Card */}
            <div className="bg-orange-50 border border-orange-100 p-6 flex gap-4">
              <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                <HelpCircle size={16} />
              </div>
              <div className="space-y-2">
                <h5 className="text-[13px] font-black text-orange-800">Verification Required</h5>
                <p className="text-[11px] text-orange-700/80 font-medium leading-relaxed">
                  The registry will attempt to auto-verify this entry against the **National Vital Events Registration Agency (VERA)** database.
                </p>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
