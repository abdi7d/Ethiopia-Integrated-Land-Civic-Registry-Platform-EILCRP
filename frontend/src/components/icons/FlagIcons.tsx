import React from 'react';

interface FlagProps {
  className?: string;
}

export const UKFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="30" fill="#012169"/>
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="4"/>
    <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
    <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
  </svg>
);

export const EthiopiaFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="10" fill="#009A44"/>
    <rect y="10" width="60" height="10" fill="#FEDD00"/>
    <rect y="20" width="60" height="10" fill="#EF3340"/>
    <circle cx="30" cy="15" r="6" fill="#0039A6"/>
    <path 
      d="M30,10.5 L31.5,14.5 L36,14.5 L32.5,17.2 L33.8,21.5 L30,18.8 L26.2,21.5 L27.5,17.2 L24,14.5 L28.5,14.5 Z" 
      fill="none" 
      stroke="#FEDD00" 
      strokeWidth="0.5"
    />
  </svg>
);

export const ChinaFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="30" fill="#EE1C25"/>
    <path d="M12,10 L13,13.5 L16.5,13.5 L13.5,15.5 L14.5,19 L12,17 L9.5,19 L10.5,15.5 L7.5,13.5 L11,13.5 Z" fill="#FFFF00"/>
  </svg>
);

export const FranceFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="20" height="30" fill="#002395"/>
    <rect x="20" width="20" height="30" fill="#FFFFFF"/>
    <rect x="40" width="20" height="30" fill="#ED2939"/>
  </svg>
);

export const SomaliaFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="30" fill="#4189DD"/>
    <path d="M30,8 L32,13 L37.5,13 L33,16.5 L35,21.5 L30,18.5 L25,21.5 L27,16.5 L22.5,13 L28,13 Z" fill="#FFFFFF"/>
  </svg>
);

export const SaudiFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="30" fill="#006C35"/>
    <path d="M15,20 L45,20" stroke="#FFFFFF" strokeWidth="2"/>
  </svg>
);

export const SpainFlag: React.FC<FlagProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
    <rect width="60" height="7.5" fill="#C60B1E"/>
    <rect y="7.5" width="60" height="15" fill="#FFC400"/>
    <rect y="22.5" width="60" height="7.5" fill="#C60B1E"/>
  </svg>
);

export const LanguageFlag = ({ code, className }: { code: string; className?: string }) => {
  switch (code) {
    case 'en':
      return <UKFlag className={className} />;
    case 'am':
    case 'or':
    case 'ti':
      return <EthiopiaFlag className={className} />;
    case 'zh':
      return <ChinaFlag className={className} />;
    case 'fr':
      return <FranceFlag className={className} />;
    case 'so':
      return <SomaliaFlag className={className} />;
    case 'ar':
      return <SaudiFlag className={className} />;
    case 'es':
      return <SpainFlag className={className} />;
    default:
      return null;
  }
};
