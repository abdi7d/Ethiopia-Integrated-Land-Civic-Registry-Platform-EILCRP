/**
 * PortalLayout — Sprint 6.8
 *
 * Fixed shell for all portal pages:
 *   - Left: collapsible sidebar (PropertyPortalSidebar)
 *   - Top: fixed navbar with property name, primary member, logout
 *   - Right/Center: scrollable content area (Outlet)
 *
 * All portal routes are wrapped in this layout via ProtectedPortalRoute.
 * The sidebar and topnav are always visible; only the content scrolls.
 */
import * as React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Home, GraduationCap, Briefcase, ShieldCheck, Activity,
  Leaf, Zap, Building2, Menu, LogOut, UserPlus, RefreshCw,
  LayoutDashboard, Users, Clock, QrCode, FileText,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';
import { usePortalDashboard } from '../../../hooks/usePortalDashboard';

// ─── Category icon ────────────────────────────────────────────────────────────
const catIcon = (code: string) => {
  const icons: Record<string, React.ElementType> = {
    residential: Home, educational: GraduationCap, commercial: Briefcase,
    government: ShieldCheck, healthcare: Activity, religious: Building2,
    industrial: Zap, agricultural: Leaf, infrastructure: Zap,
  };
  return icons[code] ?? Home;
};

const catAccent = (code: string): string => ({
  residential:    'text-emerald-400',
  educational:    'text-blue-400',
  commercial:     'text-amber-400',
  government:     'text-indigo-400',
  healthcare:     'text-red-400',
  religious:      'text-purple-400',
  industrial:     'text-orange-400',
  agricultural:   'text-lime-400',
  infrastructure: 'text-cyan-400',
}[code] ?? 'text-emerald-400');

export default function PortalLayout() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const store     = usePortalAuthStore();
  const { refetch } = usePortalDashboard();

  const [collapsed,    setCollapsed]    = React.useState(false);
  const [mobileOpen,   setMobileOpen]   = React.useState(false);

  const category    = store.category     ?? 'residential';
  const categoryName= store.category_name ?? 'Property';
  const labels      = store.labels;
  const property    = store.property;
  const primary     = store.primary_member;
  const CatIcon     = catIcon(category);
  const accent      = catAccent(category);

  const dashRoute = `/la/property-portal/${category}`;

  const handleLogout = () => {
    store.clearAuth();
    navigate('/la/property-login');
  };

  // Navigation items — all category-aware labels
  const navItems = [
    {
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: dashRoute,
      exact: true,
    },
    {
      label: labels?.members_label ?? 'Members',
      icon: Users,
      path: '/la/property-portal/members',
      exact: false,
    },
    {
      label: 'Requests',
      icon: Clock,
      path: '/la/property-portal/members?tab=requests',
      exact: false,
      matchPath: '/la/property-portal/members',
    },
    {
      label: 'Digital IDs',
      icon: QrCode,
      path: '/la/property-portal/digital-ids',
      exact: false,
    },
  ];

  const isActive = (item: typeof navItems[0]) => {
    const checkPath = item.matchPath ?? item.path.split('?')[0];
    if (item.exact) return location.pathname === checkPath;
    return location.pathname.startsWith(checkPath);
  };

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex flex-col h-full bg-[#0d2137]">
      {/* Brand */}
      <div className={`shrink-0 flex items-center h-14 border-b border-[#1a3a5c] ${
        collapsed && !mobile ? 'justify-center px-2' : 'px-4 gap-3'
      }`}>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-white/10`}>
          <CatIcon size={18} className={accent} />
        </div>
        {(!collapsed || mobile) && (
          <div className="flex-1 min-w-0">
            <p className="text-white text-[11px] font-black uppercase tracking-wider truncate leading-tight">
              {categoryName} Portal
            </p>
            <p className="text-white/30 text-[9px] font-bold uppercase tracking-widest truncate mt-0.5">
              {property?.full_code ?? '—'}
            </p>
          </div>
        )}
        {mobile ? (
          <button onClick={() => setMobileOpen(false)} className="text-white/40 hover:text-white p-1">
            <X size={16} />
          </button>
        ) : (
          <button onClick={() => setCollapsed(c => !c)} className="text-white/40 hover:text-white p-1 shrink-0">
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {navItems.map(item => {
          const active = isActive(item);
          return (
            <button
              key={item.label}
              onClick={() => {
                navigate(item.path);
                if (mobile) setMobileOpen(false);
              }}
              title={collapsed && !mobile ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg transition-all text-left ${
                collapsed && !mobile ? 'justify-center px-0 w-10 mx-auto' : ''
              } ${
                active
                  ? 'bg-[#1a56db] text-white'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon size={15} className="shrink-0" strokeWidth={active ? 2.5 : 1.8} />
              {(!collapsed || mobile) && (
                <span className={`text-[11px] uppercase tracking-wide truncate ${active ? 'font-black' : 'font-bold'}`}>
                  {item.label}
                </span>
              )}
            </button>
          );
        })}

        {/* Register shortcut */}
        <div className="pt-3 mt-3 border-t border-white/5">
          <button
            onClick={() => { navigate('/la/property-portal/members/add'); if (mobile) setMobileOpen(false); }}
            title={collapsed && !mobile ? labels?.add_member_label ?? 'Register' : undefined}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg transition-all text-left bg-[#1a56db]/20 hover:bg-[#1a56db]/40 text-blue-300 ${
              collapsed && !mobile ? 'justify-center px-0 w-10 mx-auto' : ''
            }`}
          >
            <UserPlus size={15} className="shrink-0" />
            {(!collapsed || mobile) && (
              <span className="text-[11px] font-bold uppercase tracking-wide truncate">
                {labels?.add_member_label ?? 'Register'}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Footer: primary member + logout */}
      <div className={`shrink-0 border-t border-white/5 ${collapsed && !mobile ? 'py-3 flex justify-center' : 'px-3 py-3'}`}>
        {(!collapsed || mobile) ? (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 text-[11px] font-black text-white">
              {primary?.full_name?.charAt(0) ?? 'P'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-[11px] font-bold truncate leading-tight">{primary?.full_name ?? 'Primary Member'}</p>
              <p className="text-white/30 text-[9px] uppercase tracking-wider capitalize truncate">
                {primary?.membership_type?.replace(/_/g, ' ') ?? category}
              </p>
            </div>
            <button onClick={handleLogout} className="text-white/30 hover:text-red-400 p-1 shrink-0 transition-colors">
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button onClick={handleLogout} title="Logout"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/40 hover:text-red-400 hover:bg-red-900/20 transition-colors">
            <LogOut size={14} />
          </button>
        )}
      </div>
    </div>
  );

  const sidebarW = collapsed ? 60 : 200;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f0f4f8]">

      {/* ── Desktop sidebar (fixed) ──────────────────────────────────────── */}
      <aside
        className="hidden md:flex flex-col fixed inset-y-0 left-0 z-40 transition-all duration-200"
        style={{ width: sidebarW, boxShadow: '2px 0 12px rgba(0,0,0,0.3)' }}
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile sidebar overlay ───────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
              className="fixed inset-y-0 left-0 z-50 w-[200px] md:hidden"
              style={{ boxShadow: '4px 0 20px rgba(0,0,0,0.5)' }}
            >
              <SidebarContent mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main content area (shifts with sidebar) ─────────────────────── */}
      <div
        className="flex flex-col flex-1 min-h-screen overflow-hidden transition-all duration-200"
        style={{ marginLeft: sidebarW }}
      >
        {/* ── Fixed topnav ──────────────────────────────────────────────── */}
        <header className="bg-[#0d2137] text-white px-5 py-3 flex items-center justify-between shrink-0 sticky top-0 z-30"
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button onClick={() => setMobileOpen(true)} className="p-1.5 hover:bg-white/10 rounded-lg md:hidden">
              <Menu size={18} />
            </button>
            {/* Breadcrumb / page title */}
            <div>
              <p className="text-[13px] font-black uppercase tracking-widest text-white leading-none">
                {categoryName} Portal
              </p>
              <p className="text-[9px] text-white/30 font-bold uppercase tracking-wider mt-0.5">
                {property?.full_code} · {property?.type_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => refetch()} className="p-1.5 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors" title="Refresh">
              <RefreshCw size={14} />
            </button>
            <button
              onClick={() => navigate('/la/property-portal/members/add')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a56db] hover:bg-[#1648c0] rounded-lg text-[11px] font-black uppercase transition-colors"
            >
              <UserPlus size={13} /> {labels?.add_member_label ?? 'Register'}
            </button>
            <button onClick={handleLogout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-[11px] font-bold uppercase transition-colors">
              <LogOut size={13} /> Logout
            </button>
          </div>
        </header>

        {/* ── Scrollable content ────────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
