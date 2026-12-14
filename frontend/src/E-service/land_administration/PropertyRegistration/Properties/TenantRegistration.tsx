import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Search, Bell, History, RotateCcw,
  UserPlus, ShieldCheck, HelpCircle,
  Camera, ChevronDown, Save, FileText, X,
  Upload, CheckCircle2, AlertCircle, Calendar,
  FileBadge, Fingerprint, Info
} from "lucide-react";
import { motion } from "framer-motion";
import { useProperty } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

// ─── Sub-components ──────────────────────────────────────────────────────────

const FormSection = ({ title, icon: Icon, children }: any) => (
  <div className="bg-white border border-slate-200 shadow-sm p-4 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-sm bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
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
    className="w-full px-3 py-1 bg-white border border-slate-200 text-[10px] font-medium placeholder:text-slate-300 outline-none focus:border-blue-600 transition-all"
    {...props}
  />
);

const Select = ({ children, ...props }: any) => (
  <div className="relative group">
    <select
      className="w-full px-3 py-1 bg-white border border-slate-200 text-[10px] font-medium outline-none focus:border-blue-600 transition-all appearance-none cursor-pointer"
      {...props}
    >
      {children}
    </select>
    <ChevronDown size={11} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-colors" />
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

export default function TenantRegistration() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading } = useProperty(id ? Number(id) : undefined);
  const registerMut = useBatchRegisterResidents();

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      phone: "",
      date_of_birth: "",
      type: "tenant",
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
      toast.success("Tenant registration request submitted");
      navigate(`/la/dashboard/properties/${id}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit request");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400 italic">LOADING...</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans text-app-dark">

      {/* ── Header ── */}
      <header className="bg-white border-b border-slate-200 px-4 py-1.5 sticky top-0 z-50 shadow-sm">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="w-7 h-7 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-[#0d2137] transition-all"
            >
              <ArrowLeft size={14} />
            </button>
            <div>
              <nav className="flex items-center gap-1.5 text-[8px] text-slate-400 uppercase tracking-widest font-black mb-0.5">
                <Link to="/la/dashboard/house-owners" className="hover:text-blue-600 transition-colors">Residents</Link>
                <span className="text-slate-300">/</span>
                <span className="text-slate-600">Tenant</span>
              </nav>
              <h1 className="text-[15px] font-black text-[#0d2137] tracking-tight leading-none uppercase">
                Registration
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-2 py-1 bg-slate-50 border border-slate-200 text-[8px] font-black text-slate-600 rounded-sm">
              SYNC
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 pt-1 pb-8">
        <div className="max-w-4xl mb-6">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
            Municipal Tenancy Registry: Contract Mapping
          </p>
        </div>

        <div className="grid grid-cols-12 gap-8 items-start">

          {/* FORM COLUMN */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

            {/* 1. Personal Information */}
            <FormSection title="Personal Identity" icon={UserPlus}>
              <div className="grid grid-cols-1 gap-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <InputGroup label="First Name" required error={errors.first_name?.message}>
                    <Input placeholder="First" {...register("first_name", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="Father" required error={errors.middle_name?.message}>
                    <Input placeholder="Father" {...register("middle_name", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="Grandfather" required error={errors.last_name?.message}>
                    <Input placeholder="Grandfather" {...register("last_name", { required: "Required" })} />
                  </InputGroup>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <InputGroup label="Phone" required error={errors.phone?.message}>
                    <Input placeholder="+251..." {...register("phone", { required: "Required" })} />
                  </InputGroup>
                  <InputGroup label="DOB" required error={errors.date_of_birth?.message}>
                    <Input type="date" {...register("date_of_birth", { required: "Required" })} />
                  </InputGroup>
                </div>
              </div>
            </FormSection>

            {/* 2. Rental Details */}
            <FormSection title="Agreement Details" icon={Calendar}>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Start" required>
                  <Input type="date" />
                </InputGroup>
                <InputGroup label="End" required>
                  <Input type="date" />
                </InputGroup>
              </div>

              <InputGroup label="Monthly (ETB)" required>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">ETB</div>
                  <input
                    type="number"
                    placeholder="0.00"
                    className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-200 text-[14px] font-black outline-none focus:border-[#0d2137] transition-all"
                  />
                </div>
              </InputGroup>

              <InputGroup label="Contract Document" required>
                <div className="border-2 border-dashed border-slate-200 p-6 bg-slate-50/30 text-center space-y-2 group hover:border-blue-300 transition-all cursor-pointer rounded-sm">
                  <div className="w-8 h-8 bg-white shadow-sm border border-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 group-hover:text-blue-600 transition-all">
                    <Upload size={14} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-700">Drop PDF or <span className="text-blue-600">Browse</span></p>
                    <p className="text-[9px] text-slate-400 font-medium">Max 10MB</p>
                  </div>
                </div>
              </InputGroup>
            </FormSection>

            {/* Bottom Actions for Mobile */}
            <div className="lg:hidden flex flex-col gap-3 pt-6">
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending}
                className="w-full bg-[#0d2137] text-white py-5 text-[14px] font-black uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {registerMut.isPending ? "Submitting..." : "Submit Registration"} <ArrowLeft size={18} className="rotate-180" />
              </button>
              <button className="w-full border border-slate-200 bg-white py-5 text-[14px] font-black uppercase tracking-widest text-slate-700">
                Save as Draft
              </button>
              <button onClick={() => navigate(-1)} className="text-[13px] font-black text-red-600 uppercase tracking-widest py-4">
                Cancel Registration
              </button>
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="col-span-12 lg:col-span-4 space-y-8 sticky top-32">

            {/* Verification Checklist */}
            <div className="bg-white border border-slate-200 p-10 shadow-sm space-y-8">
              <div className="flex items-center gap-3">
                <ShieldCheck size={24} className="text-[#0d2137]" />
                <h4 className="text-[16px] font-black text-[#0d2137] uppercase tracking-tight">Verification Required</h4>
              </div>
              <p className="text-[13px] text-slate-400 font-medium leading-relaxed">
                The following documents are mandatory for federal approval and tax registry synchronization.
              </p>

              <div className="space-y-4">
                {[
                  { icon: FileBadge, label: "Rental Contract", desc: "Signed by both owner and tenant with clear terms of stay." },
                  { icon: FileText, label: "Kebele Confirmation", desc: "Formal local administrative residency clearance document." },
                  { icon: Fingerprint, label: "Biometric ID Sync", desc: "Automated check against the national ID registry." },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 p-5 bg-slate-50 border border-slate-100 group hover:border-blue-100 transition-colors">
                    <div className="w-10 h-10 rounded-sm bg-white border border-slate-100 flex items-center justify-center text-slate-400 group-hover:text-blue-600 shrink-0">
                      <item.icon size={18} />
                    </div>
                    <div>
                      <p className="text-[13px] font-black text-[#0d2137] leading-tight mb-1">{item.label}</p>
                      <p className="text-[11px] text-slate-500 font-medium leading-snug">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-orange-50 p-5 flex gap-4">
                <Info size={18} className="text-orange-400 shrink-0" />
                <p className="text-[12px] text-orange-800/80 font-bold leading-relaxed">
                  Registration usually takes 2-4 business days for formal Kebele verification.
                </p>
              </div>
            </div>

            {/* Submission Actions */}
            <div className="space-y-4">
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending}
                className="w-full bg-[#0d2137] text-white py-5 text-[14px] font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl shadow-[#0d2137]/10 active:scale-95 transition-all disabled:opacity-50"
              >
                {registerMut.isPending ? "Submitting..." : "Submit Registration"} <ArrowLeft size={18} className="rotate-180" />
              </button>
              <button className="w-full border border-slate-200 bg-white py-5 text-[14px] font-black uppercase tracking-widest text-slate-700 hover:bg-slate-50 transition-colors">
                Save as Draft
              </button>
              <div className="text-center">
                <button onClick={() => navigate(-1)} className="text-[11px] font-black text-red-600 uppercase tracking-widest hover:underline py-2">
                  Cancel Registration
                </button>
              </div>
            </div>

            {/* Quick Reference */}
            <div className="pt-6 border-t border-slate-200">
              <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-5">Quick Reference</h5>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] text-slate-500 font-bold">Active Tenancies</p>
                  <p className="text-[16px] font-black text-[#0d2137]">12 Properties</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[12px] text-slate-500 font-bold">Pending Audits</p>
                  <p className="text-[16px] font-black text-red-600">2 Records</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
