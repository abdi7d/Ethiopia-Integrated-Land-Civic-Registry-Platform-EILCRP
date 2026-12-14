import { motion } from 'framer-motion';
import { Map, LayoutGrid, Construction, Download } from 'lucide-react';

const plots = [
  { id: 1, name: 'Plot 42 - Tech District', size: '15,000 m²', zoning: 'Commercial', status: 'Available' },
  { id: 2, name: 'Plot 108 - Industrial Park', size: '45,000 m²', zoning: 'Industrial', status: 'In Process' },
  { id: 3, name: 'Plot 12 - Lakeside Zone', size: '8,500 m²', zoning: 'Hospitality', status: 'Available' },
];

const LandDevelopment = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="flex flex-col lg:flex-row justify-between items-start mb-16 gap-12">
          <div className="max-w-2xl">
             <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-900 text-white flex items-center justify-center">
                   <Map size={24} />
                </div>
                <h1 className="text-5xl font-black text-[#003049] tracking-tight">Land & Development</h1>
             </div>
             <p className="text-slate-500 text-lg">
                Explore available plots for large-scale urban development. Our automated land management system ensures transparent allocation and rapid processing.
             </p>
          </div>
          <div className="flex bg-white rounded-3xl p-3 border border-slate-100 shadow-xl">
             <button className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-sm font-bold flex items-center gap-2">
                <LayoutGrid size={18} /> Interactive Map
             </button>
             <button className="px-6 py-3 text-slate-500 font-bold text-sm">Download Master Plan</button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-2 space-y-6">
              {plots.map((plot) => (
                <motion.div
                  key={plot.id}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group flex flex-col md:flex-row justify-between items-center gap-6"
                >
                  <div className="flex items-center gap-6">
                     <div className="w-20 h-20 rounded-[2rem] bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Construction size={32} />
                     </div>
                     <div>
                        <h3 className="text-xl font-black text-[#003049] mb-1 group-hover:text-primary-600 transition-colors uppercase italic">{plot.name}</h3>
                        <div className="flex gap-4 text-xs font-bold text-slate-400">
                           <span>Size: {plot.size}</span>
                           <span>Zoning: {plot.zoning}</span>
                        </div>
                     </div>
                  </div>
                  <div className="flex items-center gap-4 w-full md:w-auto">
                     <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${plot.status === 'Available' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                        {plot.status}
                     </span>
                     <button className="btn btn-secondary py-3 px-6 text-xs whitespace-nowrap">View Details</button>
                  </div>
                </motion.div>
              ))}
           </div>

           <aside className="space-y-8">
              <div className="p-8 bg-slate-900 rounded-[3rem] text-white overflow-hidden relative">
                 <h3 className="text-2xl font-black mb-6 relative z-10">Application Process</h3>
                 <div className="space-y-8 relative z-10">
                    {[
                      { step: '1', title: 'Submit RFP', sub: 'Project proposal & financial audit.' },
                      { step: '2', title: 'Technical Audit', sub: 'Site inspection & environmental review.' },
                      { step: '3', title: 'Allocation', sub: 'Title transfer & development start.' },
                    ].map(s => (
                       <div key={s.step} className="flex gap-4">
                          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center font-black text-xs shrink-0">{s.step}</div>
                          <div>
                             <p className="font-bold text-sm">{s.title}</p>
                             <p className="text-[10px] text-slate-400 uppercase tracking-widest">{s.sub}</p>
                          </div>
                       </div>
                    ))}
                 </div>
                 <Map size={240} className="absolute -bottom-20 -right-20 text-white/5 rotate-12" />
              </div>

              <div className="p-8 bg-white rounded-[3rem] border border-slate-100 shadow-lg">
                 <h3 className="text-xl font-bold mb-6">Master Documents</h3>
                 <div className="space-y-3">
                    {['Land Policy 2026.pdf', 'Building Code v4.pdf', 'Zoning Map 1:5000'].map(doc => (
                      <button key={doc} className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-slate-50 group">
                         <span className="text-xs font-bold text-slate-700">{doc}</span>
                         <Download size={16} className="text-slate-300 group-hover:text-primary-600" />
                      </button>
                    ))}
                 </div>
              </div>
           </aside>
        </div>

        <div className="mt-20 p-12 lg:p-16 rounded-[4rem] bg-indigo-600 text-white flex flex-col md:flex-row items-center justify-between gap-12 group">
           <div className="max-w-xl">
              <h3 className="text-3xl font-black mb-4">Request a Site Visit</h3>
              <p className="text-indigo-100 opacity-80 leading-relaxed italic">
                Our urbanization team can provide guided tours of available plots and answer technical questions on-site.
              </p>
           </div>
           <button className="btn bg-white text-indigo-600 font-black px-10 py-5 text-lg shadow-2xl group-hover:scale-105 transition-transform">
              Schedule Visit
           </button>
        </div>
      </div>
    </div>
  );
};

export default LandDevelopment;
