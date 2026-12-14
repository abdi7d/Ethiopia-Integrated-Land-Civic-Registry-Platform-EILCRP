import { motion } from 'framer-motion';
import { Handshake, Users, Globe, ShieldCheck, Zap, Briefcase } from 'lucide-react';

const Partnerships = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="flex flex-col lg:flex-row justify-between items-center mb-20 gap-16">
          <div className="max-w-xl">
             <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-8 shadow-sm">
                <Handshake size={32} />
             </div>
             <h1 className="text-5xl md:text-6xl font-black text-[#003049] mb-6 leading-tight">Public Private <br /> <span className="text-indigo-600 italic">Partnerships.</span></h1>
             <p className="text-slate-500 text-lg leading-relaxed mb-10 italic">
                "We believe that the future of Galan is a collaborative effort. Join us in co-creating the next generation of urban services."
             </p>
             <button className="btn btn-primary px-10 py-4 font-black">Become a Partner</button>
          </div>
          
          <div className="grid grid-cols-2 gap-6 w-full lg:w-auto">
             {[
               { icon: Globe, label: 'Global Tech Firms' },
               { icon: Users, label: 'Local Communities' },
               { icon: Briefcase, label: 'Financial Institutions' },
               { icon: Zap, label: 'Energy Providers' },
             ].map((item, i) => (
                <div key={i} className="p-8 bg-white rounded-[2.5rem] border border-slate-100 shadow-lg text-center flex flex-col items-center group hover:border-indigo-400 transition-all">
                   <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mb-4 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all transform group-hover:scale-110">
                      <item.icon size={28} />
                   </div>
                   <span className="font-bold text-slate-700 text-sm whitespace-nowrap">{item.label}</span>
                </div>
             ))}
          </div>
        </div>

        <section className="bg-slate-900 rounded-[4rem] p-12 lg:p-20 text-white relative overflow-hidden">
           <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div>
                 <h2 className="text-4xl font-black mb-8">Why Partner with Us?</h2>
                 <div className="space-y-8">
                    {[
                      { title: 'Regulatory Support', desc: 'Accelerated licensing and dedicated helpdesk for strategic partners.' },
                      { title: 'Data Integration', desc: 'Direct access to the subcity’s smart grid API for innovative solutions.' },
                      { title: 'Market Access', desc: 'Pre-qualified status for future subcity-wide service tenders.' },
                    ].map((benefit, idx) => (
                       <motion.div 
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          viewport={{ once: true }}
                          className="flex gap-6"
                       >
                          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                             <ShieldCheck size={20} className="text-primary-400" />
                          </div>
                          <div>
                             <h4 className="font-bold text-lg mb-1">{benefit.title}</h4>
                             <p className="text-slate-400 text-sm">{benefit.desc}</p>
                          </div>
                       </motion.div>
                    ))}
                 </div>
              </div>
              <div className="bg-white/5 backdrop-blur-xl p-10 rounded-[3rem] border border-white/10">
                 <h3 className="text-2xl font-black mb-8 italic">Submit a Proposal</h3>
                 <form className="space-y-6" onSubmit={e => e.preventDefault()}>
                    <input type="text" placeholder="Organization Name" className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-primary-400" />
                    <input type="email" placeholder="Contact Email" className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-primary-400" />
                    <textarea placeholder="Brief Concept" rows={4} className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-primary-400"></textarea>
                    <button className="w-full btn btn-primary py-4 font-black">Submit Intent</button>
                 </form>
              </div>
           </div>
           <Handshake size={300} className="absolute -bottom-20 -right-20 text-white/5 rotate-12" />
        </section>

        <div className="mt-20 text-center">
           <h2 className="text-3xl font-black text-[#003049] mb-4 uppercase italic tracking-tight">Our Current Partners</h2>
           <div className="flex flex-wrap justify-center gap-12 mt-12 opacity-40 grayscale group hover:grayscale-0 hover:opacity-100 transition-all duration-1000">
              {['GLOBAL TECH', 'AFRO BANK', 'SMART GRID CO', 'URBAN DEV LTD', 'INNO VENTURES'].map(partner => (
                <span key={partner} className="text-2xl font-black text-slate-400 hover:text-primary-600 transition-colors cursor-pointer">{partner}</span>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default Partnerships;
