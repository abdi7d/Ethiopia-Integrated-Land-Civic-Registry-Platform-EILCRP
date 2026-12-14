import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Leaf, Sprout, Wind, Droplets, Sun, Recycle } from 'lucide-react';

const config: SectorConfig = {
  name: 'Agriculture & Environment',
  id: 'agriculture-environment',
  tagline: 'Sustainable & Green Galan',
  description: 'Nurturing our agricultural potential and protecting our environment to ensure a healthy, green, and food-secure future for the subcity.',
  heroImage: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-green-950',
  secondaryColor: 'text-green-400',
  icon: Leaf,
  stats: [
    { label: 'Supported Farmers', value: '2.4k', desc: 'In cooperatives' },
    { label: 'Trees Planted', value: '1M', desc: 'Green Legacy' },
    { label: 'Urban Parks', value: '8', desc: 'Newly developed' },
    { label: 'Sustainability', value: '94%', desc: 'Index score' }
  ],
  pillars: [
    { title: 'Agri-Development', desc: 'Providing seeds, tech, and training to local farmers.', icon: Sprout },
    { title: 'Eco-Protection', desc: 'Monitoring air/water quality and protecting green belts.', icon: Wind },
    { title: 'Waste Management', desc: 'Implementing recycling and sustainable disposal systems.', icon: Recycle }
  ],
  ctaText: 'View Green Initiatives'
};

const AgricultureEnvironmentPage = () => <ModularSectorPage config={config} />;

export default AgricultureEnvironmentPage;
