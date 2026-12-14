import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Service {
  id: number | string;
  title: string;
  description: string;
  category: string;
}

interface SectorServicesProps {
  services: Service[];
}

const SectorServices: React.FC<SectorServicesProps> = ({ services }) => {
  return (
    <section className="py-24 bg-white border-t border-slate-50">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-8">
          <div className="max-w-2xl">
            <div className="w-12 h-1 bg-[#1a3a6e] mb-6"></div>
            <h2 className="text-4xl font-black text-[#0d1f3c] mb-6 font-display">Available Sector Services</h2>
            <p className="text-lg text-slate-500 leading-relaxed">
              Direct access to specialized digital government services. Streamlined processes designed for efficiency and transparency.
            </p>
          </div>
          <Link to="/e-services" className="group flex items-center gap-3 font-black font-display uppercase tracking-widest text-[10px] text-[#1a3a6e] hover:text-[#0d1f3c] transition-colors border-b-2 border-[#1a3a6e]/10 pb-2 hover:border-[#1a3a6e]">
            View All Portal Services
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, idx) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="group p-10 bg-slate-50 border border-transparent hover:border-slate-200 hover:bg-white transition-all duration-500 flex flex-col h-full"
            >
              <div className="w-12 h-12 rounded-xl bg-white text-[#1a3a6e] flex items-center justify-center mb-8 border border-slate-100 group-hover:bg-[#1a3a6e] group-hover:text-white transition-all duration-500 shadow-sm">
                <CheckCircle2 size={24} />
              </div>
              <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display group-hover:text-[#1a3a6e] transition-colors">
                {service.title}
              </h4>
              <p className="text-slate-500 text-sm leading-relaxed mb-8 flex-grow">
                {service.description}
              </p>
              <div className="pt-6 border-t border-slate-100">
                <Link 
                  to={`/e-services/${service.id}`}
                  className="inline-flex items-center gap-2 text-[#1a3a6e] font-black font-display uppercase tracking-widest text-[10px] hover:gap-4 transition-all"
                >
                  Start Application
                  <ArrowRight size={14} />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SectorServices;

