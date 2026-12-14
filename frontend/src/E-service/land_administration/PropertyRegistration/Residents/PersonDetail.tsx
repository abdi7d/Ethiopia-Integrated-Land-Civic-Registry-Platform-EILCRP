import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  ArrowLeft, User, ShieldCheck, 
  MapPin, Calendar, Phone, Mail,
  FileText, History, QrCode, ExternalLink,
  CheckCircle2, Clock, Building2, UserCheck
} from "lucide-react";
import { usePerson } from "../../../../hooks/useResidents"; // I need to add this hook
import { cn } from "@/lib/utils";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";


const DetailCard = ({ title, icon: Icon, children }: any) => (
  <div className="bg-white border border-slate-200 shadow-sm overflow-hidden">
    <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center gap-3">
       <div className="w-8 h-8 rounded-sm bg-white border border-slate-200 flex items-center justify-center text-slate-400">
          <Icon size={14} />
       </div>
       <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-widest">{title}</h3>
    </div>
    <div className="p-6">
      {children}
    </div>
  </div>
);

const InfoItem = ({ label, value, icon: Icon }: any) => (
  <div className="flex items-start gap-3">
    {Icon && <Icon size={14} className="text-slate-300 mt-0.5" />}
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">{label}</p>
      <p className="text-[13px] font-bold text-[#0d2137] uppercase tracking-tight">{value || 'N/A'}</p>
    </div>
  </div>
);

export default function PersonDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // We'll use usePerson hook which we'll add next
  const { data: person, isLoading } = usePerson(id ? Number(id) : undefined);
  const { data: systemRoot } = useSystemRoot();

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400 italic">LOADING...</div>;
  if (!person) return <div className="p-20 text-center text-slate-500">Resident not found.</div>;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-[#0d2137] transition-all"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-2 mb-1">
               <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-black uppercase tracking-widest rounded-full">Active Resident</span>
               <span className="text-slate-300 text-[10px]">/</span>
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Master Registry</span>
            </div>
            <h1 className="text-[24px] font-black text-[#0d2137] uppercase tracking-tight leading-none">
              {person.first_name} {person.middle_name} {person.last_name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <button className="px-6 py-2.5 bg-[#0d2137] text-white text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg">
             Issue Certificate
           </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Profile Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
           <div className="bg-white border border-slate-200 p-8 shadow-sm flex flex-col items-center text-center">
              <div className="w-40 h-40 bg-slate-50 border border-slate-100 rounded-sm overflow-hidden mb-6 relative group">
                 {person.photo_path ? (
                    <img src={person.photo_path} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-200">
                       <User size={80} />
                    </div>
                 )}
                 <div className="absolute inset-0 bg-blue-600/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                    <p className="text-white text-[10px] font-black uppercase tracking-widest">Update Photo</p>
                 </div>
              </div>
              <h2 className="text-[18px] font-black text-[#0d2137] uppercase tracking-tight mb-1">{person.full_name}</h2>
              <p className="text-[12px] font-bold text-blue-600 font-mono tracking-tight mb-6">{person.fayda_fin || 'UNASSIGNED ID'}</p>
              
              <div className="w-full pt-6 border-t border-slate-50 space-y-4">
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verification</span>
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                       <ShieldCheck size={12} /> {person.verification_level}
                    </span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reg. Date</span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                       {new Date(person.created_at).toLocaleDateString()}
                    </span>
                 </div>
              </div>
           </div>

           {/* Digital ID Card Preview */}
           {person.digital_identity && (
              <div className="bg-[#0d2137] text-white p-6 shadow-2xl relative overflow-hidden group">
                 <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <QrCode size={120} />
                 </div>
                 <div className="flex items-center justify-between mb-8">
                    <img src="/gelan_logo.png" alt={systemRoot?.name || "Gelan"} className="w-6 h-6 brightness-0 invert opacity-60" />
                    <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em]">Resident Pass v2.0</span>
                 </div>
                 <div className="flex gap-4">
                    <div className="w-20 h-20 bg-white p-1 shrink-0">
                       <QrCode size={72} className="text-[#0d2137]" />
                    </div>
                    <div className="min-w-0">
                       <p className="text-[14px] font-black uppercase truncate">{person.first_name} {person.last_name}</p>
                       <p className="text-[10px] font-bold text-blue-400 font-mono mt-1">{person.digital_identity.resident_id_number}</p>
                       <div className="mt-4 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="text-[8px] font-black uppercase tracking-widest">Authorized</span>
                       </div>
                    </div>
                 </div>
              </div>
           )}
        </div>

        {/* Main Info */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
           <div className="grid grid-cols-2 gap-8">
              <DetailCard title="Personal Credentials" icon={UserCheck}>
                 <div className="space-y-6">
                    <InfoItem label="Legal First Name" value={person.first_name} />
                    <InfoItem label="Father's Name" value={person.middle_name} />
                    <InfoItem label="Grandfather's Name" value={person.last_name} />
                    <div className="grid grid-cols-2 gap-4">
                       <InfoItem label="Gender" value={person.gender} />
                       <InfoItem label="Date of Birth" value={person.date_of_birth} />
                    </div>
                 </div>
              </DetailCard>

              <DetailCard title="Contact & Connectivity" icon={Phone}>
                 <div className="space-y-6">
                    <InfoItem label="Mobile Number" value={person.phone} icon={Phone} />
                    <InfoItem label="Official Email" value={person.email || 'None Registered'} icon={Mail} />
                    <InfoItem label="Nationality" value={person.nationality || 'Ethiopian'} />
                 </div>
              </DetailCard>
           </div>

           {/* Residencies */}
           <DetailCard title="Residency & Property Links" icon={Building2}>
              <div className="space-y-4">
                 {person.residency_records?.map((record: any) => (
                    <div key={record.id} className="p-5 border border-slate-100 bg-slate-50/50 flex items-center justify-between group hover:border-blue-200 transition-all">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                             <MapPin size={18} />
                          </div>
                          <div>
                             <p className="text-[14px] font-black text-[#0d2137] tracking-tight">{record.property?.full_code}</p>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                {record.residency_type?.replace('_', ' ')} • Active since {new Date(record.started_at).toLocaleDateString()}
                             </p>
                          </div>
                       </div>
                       <button 
                          onClick={() => navigate(`/la/dashboard/properties/${record.property_id}`)}
                          className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                       >
                          <ExternalLink size={16} />
                       </button>
                    </div>
                 ))}
                 {(!person.residency_records || person.residency_records.length === 0) && (
                    <p className="text-center py-10 text-[13px] font-bold text-slate-400 uppercase tracking-widest italic border-2 border-dashed border-slate-50">
                       No active residency records found
                    </p>
                 )}
              </div>
           </DetailCard>

           {/* History */}
           <DetailCard title="Registry Event Log" icon={History}>
              <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                 <div className="flex gap-6 relative z-10">
                    <div className="w-6 h-6 rounded-full border-[3px] border-white shadow-md shrink-0 bg-emerald-500 flex items-center justify-center text-white">
                       <CheckCircle2 size={12} />
                    </div>
                    <div>
                       <p className="text-[14px] font-black text-[#0d2137] leading-none mb-1.5 tracking-tight uppercase">Identity Verified</p>
                       <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                          {new Date(person.created_at).toLocaleDateString()} <span className="mx-2 opacity-30 text-slate-300">|</span> System Autocheck
                       </p>
                    </div>
                 </div>
                 <div className="flex gap-6 relative z-10">
                    <div className="w-6 h-6 rounded-full border-[3px] border-white shadow-md shrink-0 bg-blue-500 flex items-center justify-center text-white">
                       <Clock size={12} />
                    </div>
                    <div>
                       <p className="text-[14px] font-black text-[#0d2137] leading-none mb-1.5 tracking-tight uppercase">Master Registry Entry Created</p>
                       <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                          {new Date(person.created_at).toLocaleDateString()} <span className="mx-2 opacity-30 text-slate-300">|</span> Admin Officer
                       </p>
                    </div>
                 </div>
              </div>
           </DetailCard>
        </div>
      </div>
    </div>
  );
}
