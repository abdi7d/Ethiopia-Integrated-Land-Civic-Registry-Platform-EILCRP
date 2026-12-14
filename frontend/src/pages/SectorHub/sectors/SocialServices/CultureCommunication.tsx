import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Languages, MessageCircle, Palmtree, Users, Radio, Globe } from 'lucide-react';

const config: SectorConfig = {
  name: 'Culture & Communication',
  id: 'culture-communication',
  tagline: 'The Voice of Galan',
  description: 'Celebrating our rich heritage, promoting local arts, and ensuring transparent communication between the government and its citizens.',
  heroImage: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-purple-950',
  secondaryColor: 'text-purple-400',
  icon: Languages,
  stats: [
    { label: 'Annual Events', value: '24', desc: 'Cultural festivals' },
    { label: 'Reach', value: '500k', desc: 'Communication' },
    { label: 'Heritage Sites', value: '12', desc: 'Protected' },
    { label: 'Newsletters', value: '50', desc: 'Published yearly' }
  ],
  pillars: [
    { title: 'Cultural Heritage', desc: 'Preserving the unique traditions and history of our subcity.', icon: Palmtree },
    { title: 'Public Info', desc: 'Ensuring citizens have access to timely and accurate news.', icon: Radio },
    { title: 'Community Media', desc: 'Supporting local content creators and storytelling.', icon: MessageCircle }
  ],
  ctaText: 'View Events Calendar'
};

const CultureCommunicationPage = () => <ModularSectorPage config={config} />;

export default CultureCommunicationPage;
