import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Announcements = () => {
  return (
    <section className="section-padding bg-white overflow-hidden w-full">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-4">
           <div>
              <h2 className="text-4xl font-display font-black text-[#003049] mb-4 tracking-tight">News & Updates</h2>
              <p className="text-slate-500">Bringing the best of Galan Subcity closer to you.</p>
           </div>
           <Link to="/" className="text-brand-navy font-bold flex items-center gap-2 group">
             View All <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
           </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
           {[1, 2, 3].map(i => (
              <motion.div key={i} whileHover={{ y: -10 }} className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden relative group">
                 <h3 className="text-xl font-display font-black mb-4">News & Updates Item {i}</h3>
                 <p className="text-sm text-slate-500 mb-6">Experience the future of urban living in Galan today.</p>
                 <div className="w-full h-40 bg-slate-200 rounded-2xl overflow-hidden mb-6 grayscale group-hover:grayscale-0 transition-all">
                    <img src={"https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&q=80&w=600&u="} className="w-full h-full object-cover" />
                 </div>
                 <button className="text-brand-navy font-display font-black text-xs uppercase tracking-widest">Learn More</button>
              </motion.div>
           ))}
        </div>
      </div>
    </section>
  );
};

export default Announcements;
