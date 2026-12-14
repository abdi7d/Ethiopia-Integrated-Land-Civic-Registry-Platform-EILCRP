import { motion } from 'framer-motion';
import { FileText, Calendar, ArrowRight } from 'lucide-react';

const PressReleases = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="max-w-3xl mb-16">
          <h1 className="text-5xl font-display font-black text-[#003049] mb-6">Press Releases</h1>
          <p className="text-slate-500 text-lg">Stay updated with the latest Press Releases from the Galan Subcity Government.</p>
        </div>
        <div className="space-y-6">
          {[1, 2, 3, 4].map(i => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-between group cursor-pointer">
               <div className="flex items-center gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                     <FileText size={24} />
                  </div>
                  <div>
                     <h3 className="text-xl font-bold text-[#003049] mb-1 group-hover:text-red-600 transition-colors">Press Release Publication #{i}</h3>
                     <p className="text-xs text-slate-400 font-medium flex items-center gap-2"><Calendar size={12} /> Oct {15-i}, 2026</p>
                  </div>
               </div>
               <ArrowRight size={20} className="text-slate-300 group-hover:text-red-600 group-hover:translate-x-2 transition-all"/>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PressReleases;
