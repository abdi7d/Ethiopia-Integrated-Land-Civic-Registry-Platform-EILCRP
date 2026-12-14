import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Store, ShoppingBag, TrendingUp, ShieldCheck, Globe, Users } from 'lucide-react';

const config: SectorConfig = {
  name: 'Waajjira Daldalaa',
  id: 'trade',
  tagline: 'Fostering Business Excellence',
  description: 'Building a vibrant economy by supporting local businesses, regulating fair trade practices, and attracting regional investments to Galan.',
  heroImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-orange-950',
  secondaryColor: 'text-orange-500',
  icon: Store,
  stats: [
    { label: 'Active Licenses', value: '8.4k', desc: 'Registered businesses' },
    { label: 'Annual Growth', value: '12%', desc: 'In new registrations' },
    { label: 'Public Markets', value: '15', desc: 'Managed by office' },
    { label: 'Inquiry Vol.', value: '2k+', desc: 'Support requests' }
  ],
  pillars: [
    { title: 'Market Regulation', desc: 'Ensuring fair prices and quality standards across the subcity.', icon: ShieldCheck },
    { title: 'Investment', desc: 'Creating an attractive environment for new business ventures.', icon: TrendingUp },
    { title: 'Small Business', desc: 'Dedicated support and simplified licensing for entrepreneurs.', icon: ShoppingBag }
  ],
  ctaText: 'Apply for License'
};

const TradePage = () => <ModularSectorPage config={config} />;

export default TradePage;
