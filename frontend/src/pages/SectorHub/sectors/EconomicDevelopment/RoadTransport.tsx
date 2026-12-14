import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Bus, MapPin, Gauge, ShieldCheck, Navigation, Play } from 'lucide-react';

const config: SectorConfig = {
  name: 'Road & Transport',
  id: 'road-transport',
  tagline: 'Galan on the Move',
  description: 'Building modern road networks and efficient public transportation systems to connect people and businesses across the subcity.',
  heroImage: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-zinc-950',
  secondaryColor: 'text-primary-500',
  icon: Bus,
  stats: [
    { label: 'New Roads', value: '120km', desc: 'Asphalted in 2025' },
    { label: 'Public Transit', value: '85%', desc: 'Coverage area' },
    { label: 'Daily Riders', value: '35k', desc: 'Active users' },
    { label: 'Safety Index', value: '94%', desc: 'Rating achieved' }
  ],
  pillars: [
    { title: 'Public Transit', desc: 'Expanding bus routes and smart ticketing systems.', icon: Navigation },
    { title: 'Road Network', desc: 'Constructing and maintaining high-quality urban roads.', icon: Gauge },
    { title: 'Traffic Safety', desc: 'Implementing modern traffic signals and safety measures.', icon: ShieldCheck }
  ],
  ctaText: 'View Transit Map'
};

const RoadTransportPage = () => <ModularSectorPage config={config} />;

export default RoadTransportPage;
