import { motion } from 'framer-motion';
import { Calendar, User, ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const woredas = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `Woreda ${i + 1}`,
  mayor: `Mayor of Woreda ${i + 1}`,
  date: 'Oct 25, 2026',
  excerpt: `Overview of services and community updates for Woreda ${i + 1}.`,
  category: 'Local Government'
}));

const WoredaListing = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h1 className="text-5xl font-black text-[#003049] mb-6">Our Woredas</h1>
          <p className="text-slate-500 text-lg">Explore the local government units and services within Galan Subcity.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
          {/* Main Feed */}
          <div className="lg:col-span-3 space-y-12">
            {woredas.map((woreda) => (
              <motion.article 
                key={woreda.id}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="group flex flex-col md:flex-row gap-8 bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all"
              >
                <div className="md:w-64 h-64 rounded-[2.5rem] overflow-hidden shrink-0">
                  <img src={`https://images.unsplash.com/photo-1519337265831-281ec6cc8514?auto=format&fit=crop&q=80&w=400&u=${woreda.id}`} alt={woreda.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
                <div className="flex flex-col justify-center">
                  <div className="flex items-center gap-4 mb-4">
                    <span className="px-3 py-1 bg-primary-50 text-primary-600 text-[10px] font-black uppercase tracking-widest rounded-lg">{woreda.category}</span>
                    <span className="text-slate-400 text-xs font-bold flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Calendar size={14} /> {woreda.date}
                    </span>
                  </div>
                  <h3 className="text-2xl font-black text-[#003049] mb-4 group-hover:text-primary-600 transition-colors uppercase italic tracking-tight">{woreda.name}</h3>
                  <p className="text-slate-500 mb-6 line-clamp-2">{woreda.excerpt}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                          <User size={16} />
                       </div>
                       <span className="text-xs font-bold text-slate-600">{woreda.mayor}</span>
                    </div>
                    <Link to={`/woredas/${woreda.id}`} className="flex items-center gap-2 text-primary-600 font-bold group-hover:gap-4 transition-all">
                      View Details <ArrowRight size={18} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Sidebar */}
          <aside className="space-y-8">
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
               <div className="relative mb-8">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" placeholder="Search woredas..." className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border-none text-sm focus:ring-2 focus:ring-primary-100" />
               </div>
               <h4 className="font-bold text-[#003049] mb-6 uppercase tracking-widest text-xs">Categories</h4>
               <div className="space-y-2">
                  {['Local Government', 'Services', 'Community', 'Development'].map(cat => (
                    <button key={cat} className="w-full flex justify-between items-center px-4 py-3 rounded-xl hover:bg-slate-50 transition-colors group">
                       <span className="text-sm font-medium text-slate-600 group-hover:text-primary-600">{cat}</span>
                       <span className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400">5</span>
                    </button>
                  ))}
               </div>
            </div>

            <div className="p-8 bg-slate-900 rounded-[2.5rem] text-white">
               <h4 className="font-bold mb-4 uppercase tracking-widest text-xs opacity-50">Popular Tags</h4>
               <div className="flex flex-wrap gap-2">
                  {['WoredaLife', 'Subcity', 'Governance', 'Services'].map(tag => (
                    <span key={tag} className="px-3 py-1 bg-white/10 rounded-lg text-[10px] font-bold hover:bg-primary-600 transition-colors cursor-pointer border border-white/5">#{tag}</span>
                  ))}
               </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default WoredaListing;
