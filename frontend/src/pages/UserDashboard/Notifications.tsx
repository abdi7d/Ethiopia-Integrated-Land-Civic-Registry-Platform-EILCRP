import { motion } from 'framer-motion';
import { BellOff, CheckCircle2, AlertCircle, Info, Settings } from 'lucide-react';

const Notifications = () => {
  const notifs = [
    { title: 'Project Approval', desc: 'Your "Building Permit A" has been approved by the subcity planner.', type: 'success', time: '2h ago' },
    { title: 'Tax Deadline', desc: 'Property tax payment for Q4 is due by the end of this week.', type: 'warning', time: '5h ago' },
    { title: 'New Sector Service', desc: 'Digital Education Hub now offers online certificate verification.', type: 'info', time: '1d ago' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center mb-8">
        <div>
           <h1 className="text-3xl font-black text-[#003049] mb-2 uppercase italic tracking-tight">Alert Center</h1>
           <p className="text-slate-500 font-medium">Keep track of all activity related to your citizen profile.</p>
        </div>
        <button className="p-3 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-primary-600 transition-colors shadow-sm">
           <Settings size={20} />
        </button>
      </div>

      <div className="space-y-4">
        {notifs.map((n, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="group bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-between"
          >
             <div className="flex items-center gap-6">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                   n.type === 'success' ? 'bg-emerald-50 text-emerald-600' :
                   n.type === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                }`}>
                   {n.type === 'success' ? <CheckCircle2 size={28} /> : 
                    n.type === 'warning' ? <AlertCircle size={28} /> : <Info size={28} />}
                </div>
                <div>
                   <h3 className="text-lg font-bold text-[#003049] mb-1">{n.title}</h3>
                   <p className="text-sm text-slate-500 max-w-xl">{n.desc}</p>
                </div>
             </div>
             <div className="text-right flex flex-col items-end gap-2">
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{n.time}</span>
                <button className="text-[10px] font-black text-primary-600 uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity underline">Mark Read</button>
             </div>
          </motion.div>
        ))}

        <div className="bg-slate-50 p-12 rounded-[3rem] border border-dashed border-slate-200 text-center flex flex-col items-center">
           <BellOff size={48} className="text-slate-200 mb-4" />
           <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No more notifications</p>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
