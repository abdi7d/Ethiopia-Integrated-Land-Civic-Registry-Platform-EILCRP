import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Home, ShoppingCart, Key, Building, FileText, CheckCircle } from 'lucide-react';

const config: SectorConfig = {
  name: 'Procurement & Housing',
  id: 'procurement-housing',
  tagline: 'Resources & Living Spaces',
  description: 'Managing the subcity’s procurement processes for transparency and delivering high-quality social housing projects to our residents.',
  heroImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-teal-950',
  secondaryColor: 'text-teal-400',
  icon: Home,
  stats: [
    { label: 'Social Units', value: '2.5k', desc: 'Delivered in 2025' },
    { label: 'Proc. Contracts', value: '450', desc: 'Managed annually' },
    { label: 'Savings', value: '15%', desc: 'Through centralization' },
    { label: 'Transparency', value: '99%', desc: 'Compliance score' }
  ],
  pillars: [
    { title: 'Social Housing', desc: 'Developing affordable and high-quality living spaces for citizens.', icon: Building },
    { title: 'Smart Procurement', desc: 'Digitized and transparent bidding for all city resources.', icon: ShoppingCart },
    { title: 'Tenant Services', desc: 'Providing support and maintenance for public housing units.', icon: Key }
  ],
  ctaText: 'Housing Application'
};

const ProcurementHousingPage = () => <ModularSectorPage config={config} />;

export default ProcurementHousingPage;
