import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Users, Activity, Target } from 'lucide-react';

interface Stat {
  label: string;
  value: string;
  description: string;
}

interface SectorStatsProps {
  stats: Stat[];
}

const SectorStats: React.FC<SectorStatsProps> = ({ stats }) => {
  const icons = [BarChart3, Users, Activity, Target];

  return (
    <section className="relative -mt-16 z-20 pb-20">
      <div className="container-custom">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, i) => {
            const Icon = icons[i % icons.length];
            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="bg-white p-8 border border-slate-100 flex flex-col items-center text-center group hover:border-[#1a3a6e] transition-all shadow-sm hover:shadow-xl"
              >
                <Icon size={20} className="text-[#1a3a6e] mb-4 opacity-40 group-hover:opacity-100 transition-opacity" />
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-[0.2em] font-display mb-2">{stat.label}</p>
                <p className="text-3xl font-black text-[#0d1f3c] mb-2">{stat.value}</p>
                <div className="w-8 h-0.5 bg-[#1a3a6e]/10 group-hover:w-12 group-hover:bg-[#1a3a6e] transition-all duration-500 mb-4"></div>
                <p className="text-[11px] text-slate-400 leading-relaxed max-w-[120px] mx-auto opacity-0 group-hover:opacity-100 transition-all duration-500">
                  {stat.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SectorStats;

