import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, FileText, CheckCircle2, XCircle, 
  User, Home, Calendar, Phone, ShieldCheck, 
  MapPin, Clock, Download
} from "lucide-react";
import { useResidentRequest, useApproveResidentRequest } from "../../../../hooks/useResidents";
import toast from "react-hot-toast";

export default function ResidentRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: request, isLoading } = useResidentRequest(id ? Number(id) : undefined);
  const approveMut = useApproveResidentRequest();

  const handleApprove = async () => {
    if (!id) return;
    try {
      await approveMut.mutateAsync(Number(id));
      toast.success("Request approved successfully");
      navigate('/la/dashboard/resident-requests');
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Approval failed");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400 italic">LOADING...</div>;
  if (!request) return <div className="p-20 text-center text-slate-500">Request not found.</div>;

  const data = request.request_data;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-8 h-8 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-[#0d2137] transition-all"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Request #{request.id}</p>
            <h1 className="text-[20px] font-black text-[#0d2137] uppercase tracking-tight">
              {request.request_type.replace('add_', 'Registration: ')}
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {request.status === 'submitted' && (
            <>
              <button className="px-6 py-2.5 border border-red-200 text-red-600 text-[12px] font-black uppercase tracking-widest hover:bg-red-50 transition-all">
                Reject
              </button>
              <button 
                onClick={handleApprove}
                disabled={approveMut.isPending}
                className="px-8 py-2.5 bg-emerald-600 text-white text-[12px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
              >
                {approveMut.isPending ? "Approving..." : "Approve & Issue ID"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-8 space-y-6">
          {/* Applicant Details */}
          <div className="bg-white border border-slate-200 shadow-sm p-8 space-y-8">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <User size={18} className="text-blue-600" />
              <h2 className="text-[14px] font-black text-[#0d2137] uppercase tracking-widest">Applicant Profile</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-x-12 gap-y-8">
              <DetailGroup label="Full Name" value={`${data.first_name} ${data.middle_name} ${data.last_name}`} />
              <DetailGroup label="National ID / Fayda" value={data.fayda_fin || 'N/A'} />
              <DetailGroup label="Phone Number" value={data.phone || 'N/A'} />
              <DetailGroup label="Gender" value={data.gender || 'N/A'} />
              <DetailGroup label="Date of Birth" value={data.date_of_birth || 'N/A'} />
              <DetailGroup label="Type" value={request.request_type.replace('add_', '')} />
            </div>
          </div>

          {/* Property Details */}
          <div className="bg-white border border-slate-200 shadow-sm p-8 space-y-8">
             <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <Home size={18} className="text-blue-600" />
              <h2 className="text-[14px] font-black text-[#0d2137] uppercase tracking-widest">Target Property</h2>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <DetailGroup label="Property Code" value={request.property?.full_code} />
              <DetailGroup label="Address" value={request.property?.jurisdiction_snapshot?.full_path_code_at_registration || 'N/A'} />
            </div>
          </div>
        </div>

        <div className="col-span-4 space-y-6">
          {/* Workflow Status */}
          <div className="bg-[#0d2137] text-white p-8 shadow-xl space-y-6">
             <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] border-b border-white/5 pb-4">Workflow Metadata</h3>
             <div className="space-y-4">
                <MetaItem icon={Clock} label="Submitted" value={new Date(request.created_at).toLocaleString()} />
                <MetaItem icon={ShieldCheck} label="Status" value={request.status.toUpperCase()} />
             </div>
          </div>

          {/* Documents */}
          <div className="bg-white border border-slate-200 p-8 shadow-sm space-y-6">
             <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-widest border-b border-slate-50 pb-4">Supporting Documents</h3>
             <div className="space-y-3">
                <div className="p-4 border border-slate-100 bg-slate-50 flex items-center justify-between group hover:border-blue-200 transition-all">
                   <div className="flex items-center gap-3">
                      <FileText size={16} className="text-slate-400 group-hover:text-blue-600" />
                      <span className="text-[11px] font-bold text-slate-600">ID Document Scan</span>
                   </div>
                   <button className="text-slate-400 hover:text-blue-600"><Download size={14} /></button>
                </div>
                <p className="text-[10px] text-slate-400 font-medium italic">No other documents uploaded</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailGroup({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{label}</p>
      <p className="text-[14px] font-bold text-[#0d2137] uppercase tracking-tight">{value}</p>
    </div>
  );
}

function MetaItem({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center text-white/40">
        <Icon size={14} />
      </div>
      <div>
        <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">{label}</p>
        <p className="text-[12px] font-bold text-white uppercase tracking-tight">{value}</p>
      </div>
    </div>
  );
}
