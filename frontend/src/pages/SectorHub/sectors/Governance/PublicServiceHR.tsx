import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Users, UserCheck, Award, Briefcase, GraduationCap, ShieldCheck } from 'lucide-react';

const config: SectorConfig = {
  name: 'Public Service & HR',
  id: 'public-service-hr',
  tagline: 'Empowering Our Workforce',
  description: 'Developing the human capital of Galan Subcity and ensuring excellence in public service through training, recruitment, and employee support.',
  heroImage: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-emerald-950',
  secondaryColor: 'text-emerald-400',
  icon: Users,
  stats: [
    { label: 'Public Employees', value: '12k', desc: 'Across all sectors' },
    { label: 'Training Progs', value: '85', desc: 'Annual sessions' },
    { label: 'Satisfaction', value: '88%', desc: 'Employee rating' },
    { label: 'Digital HR', value: '100%', desc: 'System coverage' }
  ],
  pillars: [
    { title: 'Talent Acquisition', desc: 'Merit-based recruitment of the best professionals for Galan.', icon: UserCheck },
    { title: 'Capacity Building', desc: 'Continuous professional development and skill training.', icon: GraduationCap },
    { title: 'Service Standards', desc: 'Defining and monitoring excellence in public interactions.', icon: Award }
  ],
  ctaText: 'View Job Openings'
};

const PublicServiceHRPage = () => <ModularSectorPage config={config} />;

export default PublicServiceHRPage;
