import { motion } from 'framer-motion';
import { FileText, Search, Filter, Download, MoreVertical, Clock } from 'lucide-react';

const Applications = () => {
  const apps = [
    { id: 'APP-10293', name: 'Trade License Renewal', date: 'Oct 12, 2026', status: 'In Review', progress: 40 },
    { id: 'APP-10482', name: 'Building Permit (Site A)', date: 'Oct 08, 2026', status: 'Approved', progress: 100 },
    { id: 'APP-10551', name: 'Utility Connection', date: 'Sep 25, 2026', status: 'Completed', progress: 100 },
    { id: 'APP-10662', name: 'Zoning Verification', date: 'Sep 12, 2026', status: 'In Review', progress: 15 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-8">
         <div>
            <h1 className="text-3xl font-black text-[#003049] mb-2 uppercase italic tracking-tight">My Applications</h1>
            <p className="text-slate-500 font-medium">Track the real-time status of your government service requests.</p>
         </div>
         <div className="flex gap-4 w-full md:w-auto">
            <div className="relative flex-grow md:w-64">
               <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
               <input type="text" placeholder="Filter applications..." className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-100" />
            </div>
            <button className="btn btn-secondary px-6 py-3"><Filter size={18} /></button>
         </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {apps.map((app, idx) => (
          <motion.div
            key={app.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group"
          >
            <div className="flex flex-col lg:flex-row justify-between items-center gap-8">
               <div className="flex items-center gap-6 w-full lg:w-auto">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition-colors">
                     <FileText size={28} />
                  </div>
                  <div>
                     <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-bold text-[#003049]">{app.name}</h3>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${app.status === 'Approved' || app.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{app.status}</span>
                     </div>
                     <p className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        ID: {app.id} • <Clock size={12} /> Last update: {app.date}
                     </p>
                  </div>
               </div>

               <div className="flex-grow max-w-md w-full px-4">
                  <div className="flex justify-between items-end mb-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase">Application Progress</span>
                     <span className="text-sm font-black text-[#003049]">{app.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                     <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${app.progress}%` }}
                        className={`h-full rounded-full ${app.progress === 100 ? 'bg-emerald-500' : 'bg-primary-500'}`}
                     ></motion.div>
                  </div>
               </div>

               <div className="flex items-center gap-3 shrink-0">
                  <button className="p-3 bg-slate-50 rounded-xl text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-all">
                     <Download size={20} />
                  </button>
                  <button className="btn btn-secondary px-6">View Details</button>
                  <button className="p-2 text-slate-300 hover:text-slate-600">
                     <MoreVertical size={20} />
                  </button>
               </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Applications;
