import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Droplets, Waves, Hammer, GlassWater, Activity, Filter } from 'lucide-react';

const config: SectorConfig = {
  name: 'Water & Minerals',
  id: 'water-minerals',
  tagline: 'Life & Resource Management',
  description: 'Ensuring every citizen has access to clean drinking water and managing the subcity’s mineral resources for sustainable economic development.',
  heroImage: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-blue-950',
  secondaryColor: 'text-blue-400',
  icon: Droplets,
  stats: [
    { label: 'Water Access', value: '98%', desc: 'Household coverage' },
    { label: 'Daily Supply', value: '45k', desc: 'Cubic meters' },
    { label: 'Quality Labs', value: '4', desc: 'Real-time testing' },
    { label: 'Mineral Sites', value: '12', desc: 'Sustainable mining' }
  ],
  pillars: [
    { title: 'Clean Water', desc: 'Maintaining purification plants and distribution networks.', icon: GlassWater },
    { title: 'Quality Control', desc: 'Continuous testing of water purity to international standards.', icon: Filter },
    { title: 'Resource Mining', desc: 'Ethical and sustainable management of local mineral assets.', icon: Hammer }
  ],
  ctaText: 'Report a Leak'
};

const WaterMineralsPage = () => <ModularSectorPage config={config} />;

export default WaterMineralsPage;
