import React from 'react';
import { type LucideProps } from 'lucide-react';

export type LucideIcon = React.ComponentType<LucideProps>;

export interface SectorConfig {
  name: string;
  id: string;
  tagline: string;
  description: string;
  heroImage: string;
  themeColor: string;
  secondaryColor: string;
  icon: LucideIcon;
  stats: { label: string; value: string; desc?: string }[];
  pillars: { title: string; desc: string; icon: LucideIcon }[];
  ctaText?: string;
  accentGradient?: string;
}

export const __types = true;