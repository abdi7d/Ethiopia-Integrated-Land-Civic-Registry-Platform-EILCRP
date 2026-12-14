import * as React from "react";
import { 
  Users, Search, Filter, ArrowRight, 
  MapPin, Phone, ShieldCheck, Mail
} from "lucide-react";
import { usePersons } from "../../../../hooks/useResidents";
import { useNavigate } from "react-router-dom";

export default function PersonsList() {
  const navigate = useNavigate();
  const { data, isLoading } = usePersons();

  if (isLoading) return <div className="p-20 text-center font-bold text-slate-400">Loading Persons...</div>;

  const persons = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-black text-[#0d2137] uppercase tracking-tight">Resident Registry</h1>
          <p className="text-[12px] text-slate-500 font-medium">Master database of all registered residents and owners</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search by name or ID..." 
                className="pl-9 pr-4 py-1.5 bg-white border border-slate-200 text-[12px] outline-none focus:border-blue-600 w-64"
              />
            </div>
            <button className="flex items-center gap-2 px-3 py-1.5 border border-slate-200 text-[12px] font-bold text-slate-600 hover:bg-white transition-colors">
              <Filter size={14} /> Filter
            </button>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{persons.length} Registered Residents</p>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Resident</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">National ID</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identity Status</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {persons.map((person: any) => (
              <tr key={person.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Users size={16} />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-[#0d2137] uppercase">
                        {person.first_name} {person.middle_name} {person.last_name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium">Joined {new Date(person.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                   <p className="text-[12px] font-bold text-slate-600 font-mono">{person.fayda_fin || 'UNASSIGNED'}</p>
                </td>
                <td className="px-6 py-4">
                   <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Phone size={10} /> {person.phone || 'No Phone'}
                      </div>
                   </div>
                </td>
                <td className="px-6 py-4">
                   <div className="flex items-center gap-2">
                      <ShieldCheck size={14} className="text-emerald-500" />
                      <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Verified</span>
                   </div>
                </td>
                <td className="px-6 py-4 text-right">
                   <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all">
                      <ArrowRight size={16} />
                   </button>
                </td>
              </tr>
            ))}
            {persons.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center text-slate-400 italic">No residents registered in the system.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
