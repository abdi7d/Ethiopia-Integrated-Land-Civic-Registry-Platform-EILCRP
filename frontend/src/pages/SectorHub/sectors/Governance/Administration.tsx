import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Building2, Users, FileText, Shield, PieChart, Briefcase } from 'lucide-react';

const config: SectorConfig = {
  name: 'Waajjira Bulchiinsaa',
  id: 'administration',
  tagline: 'Core Governance & Leadership',
  description: 'The Administration Office ensures the smooth operation of Galan Subcity through strategic leadership, policy coordination, and efficient civil service delivery.',
  heroImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-slate-950',
  secondaryColor: 'text-primary-500',
  icon: Building2,
  stats: [
    { label: 'Civil Servants', value: '450+', desc: 'Dedicated staff members' },
    { label: 'Woredas', value: '10', desc: 'Administrative districts' },
    { label: 'Response Rate', value: '98%', desc: 'To citizen inquiries' },
    { label: 'Policies', value: '12', desc: 'Major reforms in 2026' }
  ],
  pillars: [
    { title: 'Public Service', desc: 'Implementing modern service delivery standards for all citizens.', icon: Users },
    { title: 'Policy & Reform', desc: 'Developing and updating subcity policies to meet evolving needs.', icon: FileText },
    { title: 'Inter-Agency', desc: 'Coordinating between different departments for holistic governance.', icon: Shield }
  ],
  ctaText: 'View Leadership Profiles'
};

const AdministrationPage = () => <ModularSectorPage config={config} />;

export default AdministrationPage;
