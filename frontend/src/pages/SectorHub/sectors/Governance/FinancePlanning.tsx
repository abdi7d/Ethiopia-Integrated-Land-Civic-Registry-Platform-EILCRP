import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { BarChart3, PieChart, TrendingUp, FileText, Target, Zap } from 'lucide-react';

const config: SectorConfig = {
  name: 'Finance & Planning',
  id: 'finance-planning',
  tagline: 'Strategic Economic Growth',
  description: 'Managing the subcity’s financial resources and strategic development plans to ensure long-term prosperity and infrastructure growth.',
  heroImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-indigo-950',
  secondaryColor: 'text-indigo-400',
  icon: BarChart3,
  stats: [
    { label: 'Annual Budget', value: '4.5B', desc: 'ETB Managed' },
    { label: 'Growth Target', value: '7.5%', desc: 'Annual GDP' },
    { label: 'Dev. Projects', value: '250', desc: 'Currently active' },
    { label: 'Budget Audit', value: '100%', desc: 'Transparency score' }
  ],
  pillars: [
    { title: 'Strategic Planning', desc: 'Long-term urban and economic development frameworks.', icon: Target },
    { title: 'Budget Control', desc: 'Ensuring efficient allocation and tracking of public funds.', icon: PieChart },
    { title: 'Economic Analysis', desc: 'Monitoring market trends to drive subcity investment.', icon: TrendingUp }
  ],
  ctaText: 'View Strategic Plan'
};

const FinancePlanningPage = () => <ModularSectorPage config={config} />;

export default FinancePlanningPage;
