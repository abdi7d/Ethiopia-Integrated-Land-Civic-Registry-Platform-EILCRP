import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, HeartPulse, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../../utils/cn';

const sectors = [
  { 
    id: 'health', 
    name: 'Public Health', 
    tag: 'Department 01',
    desc: 'State-of-the-art medical facilities and wellness programs.', 
    icon: HeartPulse,
    core: ['Disease Prevention', 'Medical Oversight', 'Health Inspections', 'Vaccination Programs'],
    services: ['Health Certificates', 'Pharmacy Licensing', 'Clinic Inspection'],
    highlighted: false
  },
  { 
    id: 'business', 
    name: 'Commerce & Trade', 
    tag: 'Department 02',
    desc: 'Empowering local businesses with digital tax and licensing tools.', 
    icon: Briefcase,
    core: ['Trade Regulation', 'Market Stabilization', 'SME Support', 'Revenue Collection'],
    services: ['Business Licenses', 'Investment Permits', 'Tax Clearance'],
    highlighted: true
  },
  { 
    id: 'safety', 
    name: 'Subcity Security', 
    tag: 'Department 03',
    desc: 'AI-driven emergency response and public safety initiatives.', 
    icon: ShieldCheck,
    core: ['Emergency Response', 'Fire Safety', 'Public Order', 'Traffic Management'],
    services: ['Emergency Contact 911', 'Fire Safety Audits', 'Community Policing'],
    highlighted: false
  },
];

const SectorHighlights = () => {
  return (
    <section className="py-6 md:py-8 bg-white relative overflow-hidden">
      <div className="container-custom relative z-10">
        <div className="mb-4 text-center">
          <h2 className="text-2xl md:text-3xl font-display font-black text-[#003049] mb-1 tracking-tight">
            Key Subcity <span className="text-brand-gold">Sectors</span>
          </h2>
          <p className="text-slate-500 text-base max-w-xl mx-auto">
            Deep dive into the specialized departments that keep Galan Subcity running safely and efficiently.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-0 lg:gap-6 items-stretch max-w-6xl mx-auto">
          {sectors.map((sector, i) => (
            <motion.div 
              key={sector.id} 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ 
                y: -12,
                transition: { duration: 0.3, ease: "easeOut" }
              }}
              whileTap={{ scale: 0.98 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ 
                type: "spring",
                stiffness: 100,
                damping: 20,
                delay: i * 0.1 
              }}
              className={cn(
                "relative p-4 lg:p-5 rounded-[2rem] flex flex-col transition-all duration-300 group",
                sector.highlighted 
                  ? "bg-[#0d1f3c] text-white shadow-2xl z-20" 
                  : "bg-slate-50 text-[#003049] z-10 hover:bg-white hover:shadow-xl"
              )}
            >
              {/* Tag Area */}
              <div className="mb-3">
                <span className={cn(
                  "text-lg font-bold font-display",
                  sector.highlighted ? "text-brand-gold" : "text-[#003049]"
                )}>
                  {sector.tag}
                </span>
              </div>

              {/* Title & Desc */}
              <h3 className="text-lg font-display font-black mb-1 tracking-tight">
                {sector.name}
              </h3>
              <p className={cn(
                "text-[11px] leading-relaxed mb-3",
                sector.highlighted ? "text-slate-300" : "text-slate-500"
              )}>
                {sector.desc}
              </p>

              <hr className={cn(
                "mb-3",
                sector.highlighted ? "border-white/10" : "border-slate-200"
              )} />

              {/* Lists */}
              <div className="space-y-4 flex-grow">
                <div>
                  <h4 className={cn(
                    "text-[9px] font-black uppercase tracking-widest mb-2",
                    sector.highlighted ? "text-slate-400" : "text-slate-400"
                  )}>
                    Core Responsibilities
                  </h4>
                  <ul className="space-y-1">
                    {sector.core.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[13px]">
                        <div className={cn(
                          "w-1 h-1 rounded-full mt-1.5 shrink-0",
                          sector.highlighted ? "bg-brand-gold" : "bg-brand-navy"
                        )} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className={cn(
                    "text-[9px] font-black uppercase tracking-widest mb-2",
                    sector.highlighted ? "text-slate-400" : "text-slate-400"
                  )}>
                    Key Services
                  </h4>
                  <ul className="space-y-1">
                    {sector.services.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[13px]">
                        <ArrowRight size={12} className={cn(
                          "mt-0.5 shrink-0",
                          sector.highlighted ? "text-brand-gold" : "text-brand-navy"
                        )} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Button */}
              <Link 
                to={`/sectors/${sector.id}`} 
                className={cn(
                  "mt-4 w-full py-2.5 rounded-xl font-display font-black text-xs text-center transition-all duration-300 flex items-center justify-center gap-2",
                  sector.highlighted 
                    ? "bg-white text-[#0d1f3c] hover:bg-slate-50 hover:gap-3" 
                    : "bg-[#0d1f3c] text-white hover:bg-slate-800 shadow-lg shadow-slate-200 hover:gap-3"
                )}
              >
                Explore Department <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-all" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SectorHighlights;
