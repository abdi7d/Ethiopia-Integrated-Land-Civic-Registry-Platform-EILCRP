import { 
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
import { mockServices } from '../../../services/mockData';
import SectorHero from './components/SectorHero';
import SectorStats from './components/SectorStats';
import SectorServices from './components/SectorServices';
import SectorContact from './components/SectorContact';

const iconMap: Record<string, any> = {
  Target, Building2, Users2, GraduationCap, Stethoscope, Wallet, HeartPulse, Store, 
  ShieldCheck, Scale, Gavel, Cpu, ShieldAlert, Swords, BarChart3, HardHat, Home, 
  Droplets, Languages, Bus, Leaf, UserPlus, Activity
};

const GenericSectorPage = ({ sector }: { sector: any }) => {
  const SectorIcon = iconMap[sector.icon || 'Activity'] || Activity;
  const associatedServices = sector.services
    ? mockServices.filter(s => sector.services!.includes(s.id))
    : [];

  return (
    <div className="min-h-screen bg-white font-sans selection:bg-brand-navy-light selection:text-white">
      {/* 1. Hero Section */}
      <SectorHero
        name={sector.name}
        description={sector.description}
        image={sector.image || ''}
        icon={SectorIcon}
      />

      {/* 2. Stats Section (Conditional) */}
      {sector.stats && sector.stats.length > 0 && (
        <div className="bg-white">
          <SectorStats stats={sector.stats} />
        </div>
      )}

      {/* 3. Services Section */}
      <div className="relative">
        {/* Structural vertical line divider */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-100 -translate-x-1/2 hidden lg:block z-0"></div>
        <SectorServices services={associatedServices} />
      </div>

      {/* 4. Contact Section (Conditional) */}
      {sector.contact && (
        <div className="border-t border-slate-100">
          <SectorContact contact={sector.contact} />
        </div>
      )}

      {/* Footer Branding for Official Documents */}
      <div className="py-12 bg-brand-navy border-t border-white/10 text-center">
        <div className="container-custom">
          <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.5em]">
            Official Government Documentation &bull; Galan Subcity &bull; 2026
          </p>
        </div>
      </div>
    </div>
  );
};

export default GenericSectorPage;

