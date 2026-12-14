import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Target, TrendingUp, Zap, Users, ShieldCheck, Rocket } from 'lucide-react';

const config: SectorConfig = {
  name: 'Self-Sufficiency Sector',
  id: 'self-sufficiency',
  tagline: 'Autonomous Development',
  description: 'Empowering Galan Subcity to achieve financial and operational independence through sustainable local projects and innovative self-sustaining models.',
  heroImage: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-teal-950',
  secondaryColor: 'text-teal-400',
  icon: Target,
  stats: [
    { label: 'Independency', value: '94%', desc: 'Current rating' },
    { label: 'Active Projects', value: '12', desc: 'Sustained local' },
    { label: 'Beneficiaries', value: '250k+', desc: 'Citizens reached' },
    { label: 'Rev. Growth', value: '15%', desc: 'Local internal' }
  ],
  pillars: [
    { title: 'Local Investment', desc: 'Prioritizing subcity-based projects for economic autonomy.', icon: Rocket },
    { title: 'Operational Efficiency', desc: 'Optimizing internal processes to reduce external reliance.', icon: Zap },
    { title: 'Sustainable Growth', desc: 'Long-term planning for permanent self-sustaining ecosystems.', icon: TrendingUp }
  ],
  ctaText: 'Explore Projects'
};

const SelfSufficiencyPage = () => <ModularSectorPage config={config} />;

export default SelfSufficiencyPage;
