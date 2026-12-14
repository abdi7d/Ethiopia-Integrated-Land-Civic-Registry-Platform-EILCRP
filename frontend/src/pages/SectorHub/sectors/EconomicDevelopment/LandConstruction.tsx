import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { HardHat, Ruler, Map, Home, Construction, ShieldCheck } from 'lucide-react';

const config: SectorConfig = {
  name: 'Land & Construction',
  id: 'land-construction',
  tagline: 'Building the Foundation',
  description: 'Managing urban development, land rights, and construction quality to ensure Galan grows into a modern, sustainable, and well-planned subcity.',
  heroImage: 'https://images.unsplash.com/photo-1503387762-592dea58ef23?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-amber-950',
  secondaryColor: 'text-amber-500',
  icon: HardHat,
  stats: [
    { label: 'Land Titles', value: '15k+', desc: 'Digitally registered' },
    { label: 'Permits', value: '1.2k', desc: 'Approved quarterly' },
    { label: 'Urban Area', value: '92%', desc: 'Fully surveyed' },
    { label: 'Inspections', value: '450', desc: 'Conducted monthly' }
  ],
  pillars: [
    { title: 'Smart Cadastre', desc: 'Digital land mapping and ownership management system.', icon: Map },
    { title: 'Safe Building', desc: 'Enforcing strict construction codes and safety inspections.', icon: Construction },
    { title: 'Urban Planning', desc: 'Designing the layout of our future neighborhoods and parks.', icon: Ruler }
  ],
  ctaText: 'Apply for Permit'
};

const LandConstructionPage = () => <ModularSectorPage config={config} />;

export default LandConstructionPage;
