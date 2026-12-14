import { motion } from 'framer-motion';
import { TrendingUp, PieChart, Landmark, ArrowRight, ShieldCheck, Globe, Zap } from 'lucide-react';

const opportunities = [
  { id: 1, title: 'Smart Energy Grid', sector: 'Utility', roi: '15-18%', cap: '$45M+', tag: 'Public-Private' },
  { id: 2, title: 'Tech Hub Phase II', sector: 'Technology', roi: '22%', cap: '$120M', tag: 'Direct Investment' },
  { id: 3, title: 'Eco-Resort Development', sector: 'Tourism', roi: '12%', cap: '$25M', tag: 'Partnership' },
  { id: 4, title: 'Digital Logistics Center', sector: 'Infrastructure', roi: '14%', cap: '$60M', tag: 'Strategic' },
];

const Opportunities = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="bg-slate-900 rounded-[3.5rem] p-12 lg:p-20 text-white mb-20 relative overflow-hidden">
           <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                 <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight">Invest in the <span className="text-primary-400 font-serif italic">Future.</span></h1>
                 <p className="text-slate-400 text-xl max-w-xl leading-relaxed mb-10">
                    Galan Subcity offers a fertile ground for investors looking to participate in one of Africa's most ambitious smart subcity projects. 
                 </p>
                 <div className="flex flex-wrap gap-4">
                    <button className="btn btn-primary px-8">Submit Proposal</button>
                    <button className="btn bg-white/10 text-white border-white/20 px-8">Download Prospectus</button>
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                 {[
                   { label: 'Avg ROI', val: '18%', icon: TrendingUp },
                   { label: 'Tax Relief', val: '5-10 yrs', icon: ShieldCheck },
                   { label: 'Growth Plan', val: '2030', icon: Globe },
                   { label: 'Incentives', val: 'Ready', icon: Zap },
                 ].map((stat, i) => (
                   <div key={i} className="p-8 bg-white/5 backdrop-blur-md rounded-[2rem] border border-white/10 hover:bg-white/10 transition-all group">
                      <stat.icon className="text-primary-400 mb-4 group-hover:scale-110 transition-transform" size={32} />
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                      <p className="text-3xl font-black">{stat.val}</p>
                   </div>
                 ))}
              </div>
           </div>
           <PieChart size={400} className="absolute -bottom-20 -right-20 text-white/5 -rotate-12" />
        </div>

        <div className="mb-12">
           <h2 className="text-4xl font-black text-[#003049] mb-4">Strategic Opportunities</h2>
           <p className="text-slate-500">High-impact projects currently open for international and domestic investors.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {opportunities.map((opp, idx) => (
            <motion.div
              key={opp.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-8">
                 <div>
                    <span className="text-[10px] font-black text-primary-600 uppercase tracking-widest block mb-1">{opp.tag}</span>
                    <h3 className="text-2xl font-black text-[#003049] group-hover:text-primary-600 transition-colors uppercase italic">{opp.title}</h3>
                 </div>
                 <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition-colors duration-500">
                    <Landmark size={28} />
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-6 mb-8 pt-8 border-t border-slate-50">
                 <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Sector</p>
                    <p className="font-black text-[#003049]">{opp.sector}</p>
                 </div>
                 <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Target ROI</p>
                    <p className="font-black text-emerald-600">{opp.roi}</p>
                 </div>
                 <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Capital REQ</p>
                    <p className="font-black text-[#003049]">{opp.cap}</p>
                 </div>
              </div>

              <button className="w-full py-4 bg-slate-50 rounded-2xl hover:bg-slate-900 hover:text-white transition-all font-bold flex items-center justify-center gap-2 group/btn uppercase tracking-widest text-xs">
                 Request Details
                 <ArrowRight size={18} className="group-hover/btn:translate-x-2 transition-transform" />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Opportunities;
