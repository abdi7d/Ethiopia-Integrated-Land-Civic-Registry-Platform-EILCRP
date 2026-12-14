import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  FileCheck,
  FileUser,
  Zap,
  Waves,
  Map,
  Contact,
  ArrowRight,
} from 'lucide-react';
import { cn } from '../../../utils/cn';

const services = [
  { name: 'Business License', icon: FileCheck, desc: 'Register or renew your trade permit and business documentation.' },
  { name: 'Birth Certificate', icon: FileUser, desc: 'Apply for vital records and official identity documents.' },
  { name: 'Utility Payment', icon: Zap, desc: 'Pay your electricity and service bills through our secure gateway.' },
  { name: 'Water Service', icon: Waves, desc: 'Manage your water connections and report infrastructure issues.' },
  { name: 'Land Registration', icon: Map, desc: 'Official property registration and title deed management services.' },
  { name: 'Identity Card', icon: Contact, desc: 'Digital ID issuance and personal information verification.' },
];

const QuickServices = () => {
  const { t } = useTranslation();

  return (
    <section className="py-14 bg-slate-50/50 relative overflow-hidden">
      <div className="w-full px-6 md:px-16 lg:px-24">
        <div className="text-center mb-6">
          <h2 className="text-2xl md:text-3xl font-display font-black text-[#003049] mb-2 tracking-tight">
            {t('common.quickAccess')}
          </h2>
          <p className="text-slate-500 text-sm md:text-base max-w-3xl mx-auto">
            Access the most common subcity services directly from your home. Fast, secure, and available 24/7.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 mx-auto max-w-5xl mt-6">
          {services.map((service, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1, type: "spring", stiffness: 100 }}
              className="group relative bg-white p-5 pt-8 rounded-3xl shadow-[0_5px_30px_rgba(0,0,0,0.03)] hover:shadow-[0_15px_50px_rgba(0,0,0,0.08)] transition-all duration-500 flex flex-col items-center text-center border border-slate-100/80"
            >
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-14 h-14 bg-white rounded-b-xl shadow-[0_10px_20px_rgba(0,0,0,0.04)] flex items-center justify-center border-x border-b border-slate-50 group-hover:-top-8 transition-all duration-500">
                <div className="w-10 h-10 rounded-lg bg-brand-navy/5 flex items-center justify-center text-brand-navy group-hover:scale-110 group-hover:bg-brand-navy group-hover:text-white transition-all duration-500">
                  <service.icon size={20} strokeWidth={1.5} />
                </div>
              </div>

              {/* Content */}
              <h3 className="text-lg font-display font-black text-[#003049] mb-2 tracking-tight mt-1">
                {service.name}
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-4 px-2 opacity-80 group-hover:opacity-100 transition-opacity">
                {service.desc}
              </p>

              {/* Circular Arrow Button */}
              <Link
                to="/e-services"
                className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-brand-navy group-hover:text-white transition-all duration-500 shadow-inner group-hover:shadow-lg group-hover:scale-110 active:scale-95"
              >
                <ArrowRight size={18} />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA Banner */}
        {/* <div className="mt-8 p-1 rounded-[2rem] bg-gradient-to-r from-red-500 to-rose-600 shadow-xl shadow-red-500/10">
          <div className="p-4 md:p-6 rounded-[1.9rem] bg-white/5 backdrop-blur-sm flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center lg:text-left text-white">
              <h3 className="text-xl md:text-2xl font-display font-black tracking-tight">Ready to digitize your workflow?</h3>
              <p className="text-red-50 text-sm opacity-90">Join thousands of citizens using our digital platforms.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="px-5 py-2.5 bg-white text-red-700 rounded-lg font-display font-black text-xs hover:bg-red-50 transition-all active:scale-95 shadow-lg">
                Create Citizen Account
              </button>
              <button className="px-5 py-2.5 bg-red-400/20 text-white rounded-lg font-display font-black text-xs hover:bg-red-400/30 transition-all border border-white/20 active:scale-95">
                Service Status Tracking
              </button>
            </div>
          </div>
        </div> */}
      </div>
    </section>
  );
};

export default QuickServices;
