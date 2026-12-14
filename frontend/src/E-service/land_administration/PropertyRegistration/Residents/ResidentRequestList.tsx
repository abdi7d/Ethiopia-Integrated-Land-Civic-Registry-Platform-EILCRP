import * as React from "react";
import { useNavigate } from "react-router-dom";
import { 
  FileText, Search, Filter, ChevronRight, 
  Clock, CheckCircle2, XCircle, AlertCircle,
  ArrowRight
} from "lucide-react";
import { useResidentRequests, useApproveResidentRequest } from "../../../../hooks/useResidents";
import toast from "react-hot-toast";

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    submitted: "bg-blue-50 text-blue-600 border-blue-100",
    under_review: "bg-amber-50 text-amber-600 border-amber-100",
    approved: "bg-emerald-50 text-emerald-600 border-emerald-100",
    rejected: "bg-red-50 text-red-600 border-red-100",
    draft: "bg-slate-50 text-slate-600 border-slate-100",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${styles[status] || styles.draft}`}>
      {status.replace('_', ' ')}
    </span>
  );
};

export default function ResidentRequestList() {
  const navigate = useNavigate();
  const { data, isLoading } = useResidentRequests();
  const approveMut = useApproveResidentRequest();

  const handleApprove = async (id: number) => {
    try {
      await approveMut.mutateAsync(id);
      toast.success("Request approved and resources generated");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Approval failed");
    }
  };

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400">Loading Requests...</div>;

  const requests = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-black text-[#0d2137] uppercase tracking-tight">Resident Requests</h1>
          <p className="text-[12px] text-slate-500 font-medium">Review and approve new residency registrations</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search requests..." 
                className="pl-9 pr-4 py-1.5 bg-white border border-slate-200 text-[12px] outline-none focus:border-blue-600 w-64"
              />
            </div>
            <button className="flex items-center gap-2 px-3 py-1.5 border border-slate-200 text-[12px] font-bold text-slate-600 hover:bg-white transition-colors">
              <Filter size={14} /> Filter
            </button>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{requests.length} Total Requests</p>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Request Details</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Property</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Applicant</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {requests.map((req: any) => (
              <tr key={req.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                      <FileText size={16} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-[#0d2137] uppercase tracking-tight">
                        {req.request_type.replace('add_', 'Register ')}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium">#{req.id} • {new Date(req.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-[12px] font-bold text-slate-600 font-mono">{req.property?.full_code ?? 'N/A'}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-[12px] font-bold text-[#0d2137]">{req.request_data?.first_name} {req.request_data?.middle_name}</p>
                  <p className="text-[11px] text-slate-400 font-medium">{req.request_data?.phone || 'No Phone'}</p>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={req.status} />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {req.status === 'submitted' && (
                      <button 
                        onClick={() => handleApprove(req.id)}
                        disabled={approveMut.isPending}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                        title="Quick Approve"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                    )}
                    <button 
                      onClick={() => navigate(`/la/dashboard/resident-requests/${req.id}`)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <AlertCircle size={32} className="text-slate-200" />
                    <p className="text-[13px] font-bold text-slate-400 uppercase tracking-widest">No pending requests found</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
