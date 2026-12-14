import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { ShieldAlert, Users, Map, Eye, Siren, Shield } from 'lucide-react';

const config: SectorConfig = {
  name: 'Security & Militia',
  id: 'security-militia',
  tagline: 'Defending Our Community',
  description: 'Coordinating community-based security and militia forces to maintain peace, order, and stability across all woredas of Galan.',
  heroImage: 'https://images.unsplash.com/photo-1504159506876-f8338247a14a?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-zinc-950',
  secondaryColor: 'text-rose-500',
  icon: ShieldAlert,
  stats: [
    { label: 'Active Forces', value: '2.5k', desc: 'Personnel' },
    { label: 'Stability Index', value: '99%', desc: 'Current rating' },
    { label: 'Comm. Groups', value: '45', desc: 'Watch groups' },
    { label: 'Emergency Units', value: '12', desc: 'Rapid response' }
  ],
  pillars: [
    { title: 'Community Policing', desc: 'Partnering with residents to identify and resolve local safety concerns.', icon: Users },
    { title: 'Rapid Response', desc: 'Ensuring quick deployment of forces during emergencies.', icon: Siren },
    { title: 'Security Mapping', desc: 'Analyzing safety trends to optimize force distribution.', icon: Map }
  ],
  ctaText: 'Security Alerts'
};

const SecurityMilitiaPage = () => <ModularSectorPage config={config} />;

export default SecurityMilitiaPage;
