import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Swords, Shield, Target, Users, Activity, Zap } from 'lucide-react';

const config: SectorConfig = {
  name: 'Waajjira Milishaa',
  id: 'militia',
  tagline: 'Resilient Civil Defense',
  description: 'Training and organizing volunteer militia forces for civil defense, emergency support, and community-level protection.',
  heroImage: 'https://images.unsplash.com/photo-1590247813693-5541d1c609fd?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-stone-950',
  secondaryColor: 'text-amber-600',
  icon: Swords,
  stats: [
    { label: 'Volunteers', value: '1.2k', desc: 'Active reserves' },
    { label: 'Exercises', value: '12', desc: 'Annual drills' },
    { label: 'Readiness', value: 'High', desc: 'Current state' },
    { label: 'Woredas', value: 'All', desc: 'Active presence' }
  ],
  pillars: [
    { title: 'Training Excellence', desc: 'Rigorous physical and strategic preparation for all volunteers.', icon: Target },
    { title: 'Emergency Aid', desc: 'Supporting first responders during natural disasters or crises.', icon: Zap },
    { title: 'Community Defense', desc: 'Local-level protection in partnership with the police.', icon: Shield }
  ],
  ctaText: 'Join the Militia'
};

const MilitiaPage = () => <ModularSectorPage config={config} />;

export default MilitiaPage;
