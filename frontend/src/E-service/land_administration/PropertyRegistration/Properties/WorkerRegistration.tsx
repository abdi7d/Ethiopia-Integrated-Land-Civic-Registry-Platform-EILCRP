import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  ArrowLeft, UserPlus, ShieldCheck, 
  ChevronDown, Save, FileText, X,
  Upload, CheckCircle2, AlertCircle, Calendar,
  Briefcase, Phone, Info, Users
} from "lucide-react";
import { useProperty } from "../../../../hooks/useProperties";
import { useBatchRegisterResidents } from "../../../../hooks/useResidents";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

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

export default function WorkerRegistration() {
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
      phone: "",
      type: "domestic_worker",
      date_of_birth: "",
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
      toast.success("Worker registration request submitted");
      navigate(`/la/dashboard/properties/${id}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit request");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400">Loading...</div>;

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
                <span className="text-slate-600">Worker Registration</span>
              </nav>
              <h1 className="text-[15px] font-black text-[#0d2137] tracking-tight leading-none uppercase">
                Staff / Worker
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="bg-[#0d2137] text-white px-3 py-1 text-[8px] font-black uppercase tracking-widest hover:bg-slate-800 transition-colors">
              Sync
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 pt-1 pb-8">
        <div className="max-w-4xl mb-6">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
            Municipal Resident Registry: Staff & Domestic Workers
          </p>
        </div>

        <div className="grid grid-cols-12 gap-10 items-start">
          
          {/* FORM COLUMN */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            
            {/* 1. Worker Information */}
            <FormSection title="Personal Identity" icon={UserPlus}>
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
                <InputGroup label="Gender" required error={errors.gender?.message}>
                  <Select {...register("gender", { required: "Required" })}>
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </Select>
                </InputGroup>
                <InputGroup label="Phone" required error={errors.phone?.message}>
                  <Input placeholder="+251..." {...register("phone", { required: "Required" })} />
                </InputGroup>
              </div>
            </FormSection>

            {/* 2. Employment Details */}
            <FormSection title="Employment Details" icon={Briefcase}>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Worker Role" required>
                  <Select {...register("type", { required: "Required" })}>
                    <option value="domestic_worker">Domestic Worker</option>
                    <option value="caretaker">Caretaker / Guard</option>
                    <option value="temporary">Other Staff</option>
                  </Select>
                </InputGroup>
                <InputGroup label="Start Date" required>
                  <Input type="date" {...register("date_of_birth")} /> {/* Reusing DOB field for simplicity in this demo or add new field */}
                </InputGroup>
              </div>
              
              <InputGroup label="Contract / ID Copy" required>
                <div className="border-2 border-dashed border-slate-200 p-8 text-center space-y-2 group hover:border-blue-300 transition-all cursor-pointer rounded-sm">
                  <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 group-hover:text-blue-600 transition-all">
                    <Upload size={18} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-700">Upload Worker ID or Contract</p>
                    <p className="text-[9px] text-slate-400 font-medium italic">Required for formal residency clearance</p>
                  </div>
                </div>
              </InputGroup>
            </FormSection>

            <div className="flex items-center justify-end gap-5 pt-6">
              <button onClick={() => navigate(-1)} className="text-[12px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
                Cancel
              </button>
              <button 
                onClick={handleSubmit(onSubmit)}
                disabled={registerMut.isPending}
                className="bg-[#0d2137] text-white px-10 py-4 text-[12px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl disabled:opacity-50"
              >
                {registerMut.isPending ? "Submitting..." : "Submit Registration"}
              </button>
            </div>
          </div>

          {/* SIDE PANEL */}
          <div className="col-span-12 lg:col-span-4 space-y-8 sticky top-32">
            
            {/* Context */}
            <div className="bg-white border border-slate-200 p-8 shadow-sm space-y-6">
               <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                  <Info size={18} className="text-blue-600" />
                  <h4 className="text-[14px] font-black text-[#0d2137] uppercase tracking-tight">Requirement Policy</h4>
               </div>
               <p className="text-[12px] text-slate-500 leading-relaxed font-medium">
                 All domestic workers and caretakers residing on-site must be registered with the municipal office within **72 hours** of arrival.
               </p>
               <div className="space-y-4">
                  <div className="flex items-start gap-3">
                     <div className="w-5 h-5 rounded-full bg-emerald-50 text-app-success flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 size={12} />
                     </div>
                     <p className="text-[11px] font-bold text-slate-600">Criminal record clearance verified</p>
                  </div>
                  <div className="flex items-start gap-3">
                     <div className="w-5 h-5 rounded-full bg-emerald-50 text-app-success flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 size={12} />
                     </div>
                     <p className="text-[11px] font-bold text-slate-600">Letter of guarantee from employer</p>
                  </div>
               </div>
            </div>

            <div className="bg-orange-50 border border-orange-100 p-6 flex gap-4 rounded-sm">
               <AlertCircle size={24} className="text-orange-500 shrink-0" />
               <p className="text-[11px] text-orange-900/70 font-bold leading-relaxed">
                 Failure to register on-site staff may result in administrative penalties for the property owner.
               </p>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
