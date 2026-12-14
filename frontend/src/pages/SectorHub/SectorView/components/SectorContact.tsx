import React from 'react';
import { Phone, Mail, MapPin, Clock, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface ContactInfo {
  phone: string;
  email: string;
  address: string;
  hours: string;
}

interface SectorContactProps {
  contact: ContactInfo;
}

const SectorContact: React.FC<SectorContactProps> = ({ contact }) => {
  return (
    <section className="py-32 bg-brand-navy text-white overflow-hidden relative">
      {/* Decorative Structural Lines */}
      <div className="absolute inset-0 z-0 opacity-10" 
           style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '60px 60px' }}>
      </div>

      <div className="container-custom relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-start">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 mb-8">
              <div className="w-2 h-2 rounded-full bg-white/40"></div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Department Liaison</span>
            </div>
            <h2 className="text-5xl font-black mb-8 font-display leading-[0.9] uppercase">Get in <br /><span className="text-brand-navy-light opacity-20">Touch</span></h2>
            <p className="text-slate-400 text-lg mb-12 max-w-xl leading-relaxed">
              Our department staff is committed to transparency and citizen engagement. Contact us for specialized assistance regarding sector policies or digital services.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-12 gap-x-8">
              {[
                { icon: Phone, label: 'Call Us', value: contact.phone },
                { icon: Mail, label: 'Email Us', value: contact.email },
                { icon: MapPin, label: 'Visit Office', value: contact.address },
                { icon: Clock, label: 'Working Hours', value: contact.hours },
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col gap-4 group">
                  <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white group-hover:bg-brand-navy-light transition-all">
                    <item.icon size={18} strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">{item.label}</p>
                    <p className="font-bold text-lg text-white/80 group-hover:text-white transition-colors">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute -top-4 -right-4 w-24 h-24 border-t-2 border-r-2 border-white/10"></div>
            <div className="absolute -bottom-4 -left-4 w-24 h-24 border-b-2 border-l-2 border-white/10"></div>
            <div className="relative aspect-square md:aspect-[4/5] rounded-sm overflow-hidden border border-white/10 shadow-2xl bg-white/5 p-2">
               {/* Map Placeholder with Structural Feel */}
               <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center relative group">
                  <div className="absolute inset-0 opacity-20 grayscale">
                    <img src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&q=80&w=1000" alt="Map pattern" className="w-full h-full object-cover" />
                  </div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center mb-6 border border-white/20">
                      <MapPin size={32} className="text-brand-navy-light" />
                    </div>
                    <p className="text-white font-black tracking-widest uppercase text-xs mb-8">View on Interactive Map</p>
                    <button className="px-6 py-3 bg-white text-brand-navy font-black font-display uppercase tracking-widest text-[10px] flex items-center gap-2 hover:bg-brand-navy-light hover:text-white transition-all">
                      Open Directions
                      <ArrowRight size={14} />
                    </button>
                  </div>
               </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Decorative gradient */}
      <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-brand-navy-light/20 to-transparent pointer-events-none"></div>
    </section>
  );
};

export default SectorContact;

