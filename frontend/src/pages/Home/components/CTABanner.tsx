import { motion } from 'framer-motion';
import { Download, Handshake } from 'lucide-react';

const CTABanner = () => {
   return (
      <section className="py-8 md:py-10 bg-slate-50 overflow-hidden w-full">
         <div className="container-custom">
            <motion.div
               initial={{ opacity: 0, y: 30 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true }}
               className="bg-[#0d1f3c] rounded-[3rem] p-8 lg:p-12 relative overflow-hidden"
            >
               <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
                  <div className="max-w-2xl text-center lg:text-left">
                     {/* <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full mb-6 font-black text-[10px] uppercase tracking-widest text-red-100 border border-white/20">
                   <Handshake size={16} /> Partner with us
                </div> */}
                     <h2 className="text-3xl md:text-5xl font-display font-black text-white mb-4 leading-tight tracking-tight">Shape the Future of <span className="text-brand-gold">Galan.</span></h2>
                     <p className="text-slate-300 text-base md:text-lg font-medium leading-relaxed">
                        Looking for investment opportunities? Download our master plan and connect with our business development team today.
                     </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0 mt-6 lg:mt-0">
                     <button className="btn bg-white text-[#0d1f3c] font-display font-black px-6 py-3.5 text-base rounded-xl shadow-2xl hover:bg-slate-50 transition-colors">
                        Global Portal
                     </button>
                     <button className="btn bg-white/10 text-white border-white/20 font-display font-black px-6 py-3.5 text-base rounded-xl hover:bg-white/20 transition-all flex items-center justify-center gap-2">
                        <Download size={18} /> Master Plan
                     </button>
                  </div>
               </div>

               {/* Decorative Elements */}
               <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-brand-navy/30 rounded-full blur-[80px] -mr-[300px] -mt-[300px] pointer-events-none opacity-50"></div>
               <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-brand-gold/10 rounded-full blur-[100px] -ml-[200px] -mb-[200px] pointer-events-none opacity-40"></div>
            </motion.div>
         </div>
      </section>
   );
};

export default CTABanner;
