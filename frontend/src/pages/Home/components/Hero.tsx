import { useState, useEffect } from 'react';
import { motion, animate } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Play, Zap, Heart } from 'lucide-react';

// --- CountUp Component ---
const Counter = ({ value, duration = 2.5 }: { value: string; duration?: number }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const numericValue = parseInt(value.replace(/[^0-9]/g, ''));
  const suffix = value.replace(/[0-9]/g, '');

  useEffect(() => {
    const controls = animate(0, numericValue, {
      duration,
      onUpdate: (val) => setDisplayValue(Math.floor(val)),
      ease: "easeOut"
    });
    return () => controls.stop();
  }, [numericValue, duration]);

  return <span>{displayValue.toLocaleString()}{suffix}</span>;
};

const stats = [
  { label: 'POPULATION', value: '111769', delay: 0.1 },
  { label: 'KEBELES', value: '19', delay: 0.3 },
  { label: 'TOTAL HOUSEHOLDS', value: '29000', delay: 0.5 },
  { label: 'EMPLOYEE', value: '1037', delay: 0.7 },
];

/**
 * Hero Section - Main entry point for the homepage
 * Features a single-line title with right-to-left animation and compact design.
 */
const Hero = () => {
  const { t } = useTranslation();

  // Animation variants for staggered entry
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const titleVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: {
      opacity: 1,
      x: [50, -50],
      transition: {
        opacity: { duration: 1 },
        x: {
          repeat: Infinity,
          repeatType: "mirror" as const,
          duration: 12,
          ease: "easeInOut" as const
        }
      }
    }
  };

  return (
    <section className="relative flex flex-col justify-center overflow-hidden pt-22 pb-10 min-h-[64vh] bg-slate-900">
      {/* --- Background Layer --- */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&q=80&w=2000"
          alt="Galan Cityscape"
          className="w-full h-full object-cover opacity-80"
        />
        {/* Deep navy overlay with horizontal gradient for text legibility */}
        <div className="absolute inset-0 bg-slate-950/70 bg-gradient-to-r from-slate-950 via-slate-950/40 to-transparent"></div>
      </div>

      {/* --- Content Layer --- */}
      <div className="container-custom relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            {/* Welcome Badge
            <motion.div
              variants={itemVariants}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a3a6e]/20 border border-[#1a3a6e]/30 text-[#60a5fa] text-sm font-bold mb-8 backdrop-blur-md"
            >
              <Zap size={16} className="text-secondary-400" />
              <span>{t('common.welcome')}</span>
            </motion.div> */}

            {/* Main Title - Single Line on Desktop */}
            <motion.h1
              variants={titleVariants}
              className="text-4xl md:text-6xl lg:text-7xl font-display font-black text-white leading-tight mb-8 tracking-tight md:whitespace-nowrap"
            >
              {t('hero.title').split(',')[0]}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-gold to-brand-gold-light ml-4">
                {t('hero.title').split(',')[1]}
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={itemVariants}
              className="text-lg md:text-xl text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed font-medium"
            >
              {t('hero.subtitle')}
            </motion.p>

            {/* Action Buttons */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap justify-center gap-4"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-brand-gold hover:bg-brand-gold-dark text-white font-bold text-base px-6 py-3 rounded-xl shadow-2xl shadow-brand-gold/20 flex items-center gap-2 transition-colors"
              >
                {t('hero.cta_primary')}
                <ArrowRight size={18} />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group flex items-center gap-3 px-5 py-3 rounded-xl border-2 border-white/10 hover:border-white/20 transition-all bg-white/5 backdrop-blur-sm"
              >
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white group-hover:bg-brand-gold transition-all">
                  <Play size={16} fill="currentColor" />
                </div>
                <span className="text-base font-bold text-white">{t('hero.cta_secondary')}</span>
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Aesthetic Light Effects */}
      <div className="absolute top-1/4 -right-1/4 w-[800px] h-[800px] bg-brand-gold/10 rounded-full blur-[160px]"></div>
      <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] bg-brand-navy/30 rounded-full blur-[140px]"></div>

      {/* --- Stats Section --- */}
      <div className="w-full px-6 md:px-16 lg:px-24 relative z-10 max-w-[1600px] mx-auto mt-16 pt-10 border-t border-white/10">
        <div className="relative">
          {/* Curved Dotted Line (SVG) */}
          <svg className="absolute top-1/2 left-0 w-full h-12 -translate-y-1/2 lg:block overflow-visible" viewBox="0 0 1200 100" fill="none">
            <motion.path
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 2, ease: "easeInOut" }}
              d="M0,50 C150,0 300,100 450,50 C600,0 750,100 900,50 C1050,0 1200,50"
              stroke="white"
              strokeWidth="1"
              strokeDasharray="4 4"
              className="opacity-10"
            />
          </svg>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4">
            {stats.map((stat, idx) => (
              <div key={idx} className="relative flex flex-col items-center">
                {/* Stat Content */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: stat.delay, type: "spring" }}
                  className="text-center z-10"
                >
                  <h3 className="text-3xl md:text-5xl font-display font-black text-white mb-2 tracking-tighter">
                    <Counter value={stat.value} />
                  </h3>

                  {/* Gold Accent Line */}
                  <div className="w-8 h-1 bg-brand-gold mx-auto mb-3 rounded-full opacity-50"></div>

                  <p className="text-slate-300 text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] mb-3">
                    {stat.label}
                  </p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
