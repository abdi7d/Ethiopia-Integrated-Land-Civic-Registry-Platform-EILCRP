import React from 'react';
import { Menu, LogOut, Home, GraduationCap, Briefcase, ShieldCheck, AlertCircle, Building2 } from 'lucide-react';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';

interface PropertyPortalNavbarProps {
  onMenuClick?: () => void;
  onLogout: () => void;
}

const CategoryIcon = ({ code }: { code: string }) => {
  const cls = 'text-app-accent';
  const size = 18;
  switch (code) {
    case 'educational':  return <GraduationCap size={size} className={cls} />;
    case 'commercial':   return <Briefcase size={size} className={cls} />;
    case 'government':   return <ShieldCheck size={size} className={cls} />;
    case 'healthcare':   return <AlertCircle size={size} className={cls} />;
    case 'condominium':  return <Building2 size={size} className={cls} />;
    default:             return <Home size={size} className={cls} />;
  }
};

export default function PropertyPortalNavbar({ onMenuClick, onLogout }: PropertyPortalNavbarProps) {
  const store         = usePortalAuthStore();
  const property      = store.property as any;
  const primaryMember = store.primary_member;
  
  const subtypeTitle = property?.property_type?.name || property?.type_name || store.category_name || 'Property';
  const categoryCode = store.category || 'residential';

  return (
    <nav className="bg-[#12131a] text-white px-6 py-3.5 shadow-md flex items-center justify-between shrink-0 border-b border-[#2b2d42]">
      <div className="flex items-center gap-4">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="p-2 hover:bg-white/10 rounded-none transition-colors md:hidden cursor-pointer"
            aria-label="Toggle menu"
          >
            <Menu size={20} />
          </button>
        )}

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#2b2d42] rounded-none flex items-center justify-center border border-app-muted/40">
            <CategoryIcon code={categoryCode} />
          </div>
          <div>
            <h1 className="text-[13px] font-black uppercase tracking-widest leading-none text-white">
              {subtypeTitle} Portal
            </h1>
            <p className="text-[9px] text-app-muted font-bold uppercase mt-0.5 tracking-wider font-mono">
              #{property?.full_code ?? '—'}
              {primaryMember && ` · ${primaryMember.full_name}`}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {primaryMember && (
          <span className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-[#2b2d42] border border-app-muted/30 rounded-none text-[10px] font-black uppercase tracking-wider text-emerald-400">
            {primaryMember.membership_type?.replace(/_/g, ' ')}
          </span>
        )}

        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white rounded-none text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs"
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </nav>
  );
}
