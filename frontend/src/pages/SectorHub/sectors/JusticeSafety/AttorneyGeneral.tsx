import React from 'react';
import ModularSectorPage, { type SectorConfig } from '../../SectorView/layouts/ModularSectorPage';
import { Gavel, ShieldCheck, FileText, Scale, Users, MessageSquare } from 'lucide-react';

const config: SectorConfig = {
  name: 'Waajira Abbaa Alangaa',
  id: 'attorney-general',
  tagline: 'Guardian of the Rule of Law',
  description: 'The Attorney General Office provides expert legal advice to the government, conducts public prosecutions, and ensures justice is served through fair legal representation.',
  heroImage: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&q=80&w=2000',
  themeColor: 'bg-slate-900',
  secondaryColor: 'text-amber-500',
  icon: Gavel,
  stats: [
    { label: 'Legal Counsel', value: '45', desc: 'Expert staff' },
    { label: 'Prosecutions', value: '82%', desc: 'Success rate' },
    { label: 'Legal Opinions', value: '150', desc: 'Monthly average' },
    { label: 'Public Support', value: '24/7', desc: 'Citizen advisory' }
  ],
  pillars: [
    { title: 'Public Prosecution', desc: 'Fair and professional prosecution of criminal activities.', icon: ShieldCheck },
    { title: 'Legal Advisory', desc: 'Providing the subcity government with sound legal frameworks.', icon: FileText },
    { title: 'Citizen Rights', desc: 'Protecting and advocating for the legal rights of every resident.', icon: Scale }
  ],
  ctaText: 'Legal Help Desk'
};

const AttorneyGeneralPage = () => <ModularSectorPage config={config} />;

export default AttorneyGeneralPage;
