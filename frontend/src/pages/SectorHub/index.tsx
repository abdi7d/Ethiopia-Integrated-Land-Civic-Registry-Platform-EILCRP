import { useState } from 'react';
import { motion } from 'framer-motion';
import { sectors, mockServices } from '../../services/mockData';
import { 
  Search, 
  ArrowRight, 
  Filter,
  Target,
  Building2,
  Users2,
  GraduationCap,
  Stethoscope,
  Wallet,
  HeartPulse,
  Store,
  ShieldCheck,
  Scale,
  Gavel,
  Cpu,
  ShieldAlert,
  Swords,
  BarChart3,
  HardHat,
  Home,
  Droplets,
  Languages,
  Bus,
  Leaf,
  UserPlus,
  Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';

const iconMap: Record<string, any> = {
  Target,
  Building2,
  Users2,
  GraduationCap,
  Stethoscope,
  Wallet,
  HeartPulse,
  Store,
  ShieldCheck,
  Scale,
  Gavel,
  Cpu,
  ShieldAlert,
  Swords,
  BarChart3,
  HardHat,
  Home,
  Droplets,
  Languages,
  Bus,
  Leaf,
  UserPlus,
  Activity
};

const SectorHub = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSectors = sectors.filter(sector => 
    sector.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sector.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="pt-32 pb-20 bg-slate-50 min-h-screen">
      <div className="container-custom">
        <div className="max-w-3xl mb-16">
          <h1 className="text-5xl md:text-6xl mb-6 font-display font-black text-brand-navy uppercase tracking-tight">Subcity Sectors Hub</h1>
          <p className="text-slate-500 text-xl font-medium">
            Explore the different departments and sectors driving Galan Subcity forward. Find specialized services, information, and updates.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-12">
          <div className="relative flex-grow">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Search sectors or services..."
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border border-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-navy/5 shadow-sm transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-white border border-slate-100 font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
            <Filter size={20} />
            Filter
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredSectors.map((sector, idx) => {
            const Icon = iconMap[sector.icon as keyof typeof iconMap] || Activity;
            
            // Resolve service names from IDs
            const serviceNames = (sector.services || [])
              .map(id => mockServices.find(s => s.id === id)?.title)
              .filter(Boolean);

            return (
              <motion.div
                key={sector.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="group relative h-[400px] rounded-[2.5rem] overflow-hidden shadow-lg hover:shadow-2xl transition-all"
              >
                <img 
                  src={sector.image} 
                  alt={sector.name} 
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 grayscale group-hover:grayscale-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/40 to-transparent group-hover:via-brand-navy/60 transition-colors"></div>
                
                <div className="absolute inset-0 p-8 flex flex-col justify-end text-white">
                  <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-6 group-hover:bg-brand-gold transition-colors duration-500">
                    <Icon size={28} />
                  </div>
                  <h3 className="text-2xl font-black mb-1 font-display uppercase tracking-tight">{sector.name}</h3>
                  <div className="w-12 h-1 bg-brand-gold mb-3 transition-all duration-500 group-hover:w-20"></div>
                  <p className="text-slate-300 text-sm mb-6 line-clamp-2 opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-500">
                    {sector.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mb-6 opacity-0 group-hover:opacity-100 transition-all delay-100">
                    {serviceNames.slice(0, 2).map((name, i) => (
                      <span key={i} className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-black tracking-widest uppercase border border-white/10 backdrop-blur-sm">
                        {name}
                      </span>
                    ))}
                  </div>

                  <Link 
                    to={`/sectors/${sector.id}`}
                    className="inline-flex items-center gap-2 font-black text-brand-gold group-hover:text-brand-gold-light transition-colors uppercase tracking-widest text-[10px]"
                  >
                    Explore Sector
                    <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SectorHub;
