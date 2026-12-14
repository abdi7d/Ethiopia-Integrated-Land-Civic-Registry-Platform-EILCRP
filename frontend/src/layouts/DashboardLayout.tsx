import { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, FileText, MessageCircleMore, Bell, CreditCard,
  FolderOpen, Settings, HelpCircle, LogOut, Search, Globe,
  Sun, Moon, ChevronDown, Plus, X, Menu, User, Home,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useGetMe, usePublicLogoutMutation } from '../hooks/public/usePublicAuth';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, SHADOWS } from '../styles/theme';

// ─── Tokens ───────────────────────────────────────────────────────────────────
const SB_BG    = '#0d1f3c';
const SB_LINE  = 'rgba(255,255,255,0.07)';
const SB_HOVER = 'rgba(255,255,255,0.05)';
const SB_GOLD  = COLORS.gold;
const SB_TEXT  = 'rgba(255,255,255,0.52)';
const SB_W     = 220;
const SB_W_COL = 56;

// ─── Page meta ────────────────────────────────────────────────────────────────
const PAGE_META: Record<string, { title: string; crumbs: string[] }> = {
  '/dashboard':               { title: 'Dashboard',       crumbs: ['Dashboard'] },
  '/dashboard/applications':  { title: 'My Applications', crumbs: ['Dashboard', 'My Applications'] },
  '/dashboard/messages':      { title: 'Messages',        crumbs: ['Dashboard', 'Messages'] },
  '/dashboard/notifications': { title: 'Notifications',   crumbs: ['Dashboard', 'Notifications'] },
  '/dashboard/payments':      { title: 'Payments',        crumbs: ['Dashboard', 'Payments'] },
  '/dashboard/documents':     { title: 'Documents',       crumbs: ['Dashboard', 'Documents'] },
  '/dashboard/settings':      { title: 'Settings',        crumbs: ['Dashboard', 'Settings'] },
  '/dashboard/help':          { title: 'Help & Support',  crumbs: ['Dashboard', 'Help & Support'] },
};
function getPageMeta(p: string) {
  if (PAGE_META[p]) return PAGE_META[p];
  if (/^\/dashboard\/applications\/\d+/.test(p))
    return { title: 'Application Detail', crumbs: ['Dashboard', 'My Applications', 'Detail'] };
  return { title: 'Dashboard', crumbs: ['Dashboard'] };
}

// ─── Nav config ───────────────────────────────────────────────────────────────
interface NavItem {
  label: string;
  icon: React.ElementType;
  path: string;
  exact?: boolean;
  disabled?: boolean;
}

const NAV_MAIN: NavItem[] = [
  { label: 'Dashboard',       icon: LayoutDashboard, path: '/dashboard',               exact: true  },
  { label: 'My Applications', icon: FileText,         path: '/dashboard/applications',  exact: false },
  { label: 'Messages',        icon: MessageCircleMore,    path: '/dashboard/messages',      disabled: true },
  { label: 'Notifications',   icon: Bell,             path: '/dashboard/notifications', disabled: true },
  { label: 'Payments',        icon: CreditCard,       path: '/dashboard/payments',      disabled: true },
  { label: 'Documents',       icon: FolderOpen,       path: '/dashboard/documents',     disabled: true },
];
const NAV_PREF: NavItem[] = [
  { label: 'Settings',       icon: Settings,   path: '/dashboard/settings', disabled: true },
  { label: 'Help & Support', icon: HelpCircle, path: '/dashboard/help',     disabled: true },
];

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ collapsed, onClose }: { collapsed: boolean; onClose?: () => void }) {
  const location       = useLocation();
  const logoutMutation = usePublicLogoutMutation();

  const isActive = (item: NavItem) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  function NavRow({ item }: { item: NavItem }) {
    const active   = isActive(item);
    const disabled = !!item.disabled;

    const inner = (
      <>
        <item.icon
          size={16}
          strokeWidth={active ? 2.2 : 1.8}
          style={{ flexShrink: 0, color: active ? SB_GOLD : SB_TEXT }}
        />
        {!collapsed && (
          <span style={{
            fontSize: 13,
            fontWeight: active ? 600 : 400,
            color: active ? SB_GOLD : SB_TEXT,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}>
            {item.label}
          </span>
        )}
        {/* Tooltip when collapsed */}
        {collapsed && (
          <span className="sb-tip" style={{
            position: 'absolute', left: '100%', top: '50%', transform: 'translateY(-50%)',
            marginLeft: 8, background: '#0a1628', color: '#e2e8f0',
            fontSize: 11.5, fontWeight: 500, padding: '5px 10px',
            whiteSpace: 'nowrap', pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.08)',
            opacity: 0, transition: 'opacity 0.12s', zIndex: 100,
          }}>
            {item.label}
          </span>
        )}
      </>
    );

    // Sharp rectangle — no borderRadius
    const rowStyle: React.CSSProperties = {
      display: 'flex',
      alignItems: 'center',
      gap: collapsed ? 0 : 10,
      padding: collapsed ? '10px 0' : '9px 14px',
      justifyContent: collapsed ? 'center' : 'flex-start',
      borderRadius: 0,
      background: active ? 'rgba(195,152,73,0.10)' : 'transparent',
      borderLeft: `3px solid ${active ? SB_GOLD : 'transparent'}`,
      opacity: disabled && !active ? 0.35 : 1,
      cursor: disabled ? 'default' : 'pointer',
      textDecoration: 'none',
      color: active ? SB_GOLD : SB_TEXT,
      position: 'relative',
      transition: 'background 0.1s',
      width: '100%',
    };

    if (disabled) {
      return <div style={rowStyle} className="sb-row">{inner}</div>;
    }
    return (
      <Link
        to={item.path}
        onClick={onClose}
        style={rowStyle}
        className="sb-row"
        onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = SB_HOVER; }}
        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: SB_BG, userSelect: 'none', overflowX: 'hidden',
    }}>

      {/* ── Brand ── */}
      <div style={{
        display: 'flex', alignItems: 'center', height: 60, flexShrink: 0,
        padding: collapsed ? '0 0' : '0 16px', gap: 10,
        borderBottom: `1px solid ${SB_LINE}`,
        justifyContent: collapsed ? 'center' : 'flex-start',
      }}>
        <img
          src="/gelan_logo.png"
          alt="Gelan Sub-City"
          style={{ width: 30, height: 30, objectFit: 'contain', flexShrink: 0, filter: 'brightness(0) invert(1)', opacity: 0.88 }}
        />
        {!collapsed && (
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 12.5, lineHeight: 1.2, letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
              CITIZEN PORTAL
            </div>
            <div style={{ color: SB_GOLD, fontWeight: 600, fontSize: 8.5, letterSpacing: '0.18em', marginTop: 2, whiteSpace: 'nowrap', textTransform: 'uppercase' }}>
              OFFICIAL E-SERVICES
            </div>
          </div>
        )}
        {onClose && (
          <button onClick={onClose} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', cursor: 'pointer', color: SB_TEXT, padding: '4px 8px', display: 'flex' }}>
            <X size={15} />
          </button>
        )}
      </div>

      {/* ── Nav ── */}
      <nav style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingTop: 8, paddingBottom: 8, display: 'flex', flexDirection: 'column' }}>
        {NAV_MAIN.map(item => <NavRow key={item.path} item={item} />)}
        <div style={{ margin: '8px 0', borderTop: `1px solid ${SB_LINE}` }} />
        {NAV_PREF.map(item => <NavRow key={item.path} item={item} />)}
        <div style={{ margin: '8px 0', borderTop: `1px solid ${SB_LINE}` }} />
        {/* Back to main website */}
        <Link
          to="/"
          onClick={onClose}
          style={{
            display: 'flex', alignItems: 'center',
            gap: collapsed ? 0 : 10,
            padding: collapsed ? '10px 0' : '9px 14px',
            justifyContent: collapsed ? 'center' : 'flex-start',
            borderRadius: 0,
            background: 'transparent',
            borderLeft: '3px solid transparent',
            textDecoration: 'none',
            color: SB_TEXT,
            position: 'relative',
            transition: 'background 0.1s',
            width: '100%',
            opacity: 0.65,
          }}
          className="sb-row"
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = SB_HOVER;
            (e.currentTarget as HTMLElement).style.opacity = '1';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.opacity = '0.65';
          }}
        >
          <Home size={15} strokeWidth={1.8} style={{ flexShrink: 0, color: SB_TEXT }} />
          {!collapsed && (
            <span style={{ fontSize: 13, fontWeight: 400, color: SB_TEXT, whiteSpace: 'nowrap', overflow: 'hidden' }}>
              Main Website
            </span>
          )}
          {collapsed && (
            <span className="sb-tip" style={{
              position: 'absolute', left: '100%', top: '50%', transform: 'translateY(-50%)',
              marginLeft: 8, background: '#0a1628', color: '#e2e8f0',
              fontSize: 11.5, fontWeight: 500, padding: '5px 10px',
              whiteSpace: 'nowrap', pointerEvents: 'none',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              border: '1px solid rgba(255,255,255,0.08)',
              opacity: 0, transition: 'opacity 0.12s', zIndex: 100,
            }}>
              Main Website
            </span>
          )}
        </Link>
      </nav>

      {/* ── Bottom ── */}
      <div style={{ flexShrink: 0, borderTop: `1px solid ${SB_LINE}`, padding: collapsed ? '10px 8px' : '10px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Apply CTA — sharp */}
        <Link
          to="/e-services"
          onClick={onClose}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 8, padding: collapsed ? '9px 0' : '9px 14px',
            background: SB_GOLD, color: SB_BG, borderRadius: 0,
            fontWeight: 700, fontSize: 12.5, textDecoration: 'none', transition: 'opacity 0.12s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
        >
          <Plus size={14} strokeWidth={2.5} style={{ flexShrink: 0 }} />
          {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>Apply New Service</span>}
        </Link>

        {/* Sign out */}
        <button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 8, padding: collapsed ? '9px 0' : '9px 14px',
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: '#f87171', borderRadius: 0, fontWeight: 500, fontSize: 12.5, width: '100%', transition: 'background 0.1s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(248,113,113,0.08)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
        >
          <LogOut size={15} style={{ flexShrink: 0 }} />
          {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>{logoutMutation.isPending ? 'Signing out…' : 'Sign Out'}</span>}
        </button>
      </div>
    </div>
  );
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────
function Breadcrumb({ crumbs }: { crumbs: string[] }) {
  if (crumbs.length <= 1) return null;
  return (
    <nav className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-4">
      <Home size={11} className="shrink-0" />
      {crumbs.map((c, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span>/</span>}
          <span className={i === crumbs.length - 1 ? 'text-slate-600 font-medium' : ''}>{c}</span>
        </span>
      ))}
    </nav>
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────
export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: meData } = useGetMe();
  const logoutMutation   = usePublicLogoutMutation();

  const [collapsed,   setCollapsed]   = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [isDesktop,   setIsDesktop]   = useState(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true);
  const [isDark,      setIsDark]      = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const user          = meData?.user;
  const displayName   = user?.name ?? '';
  const firstName     = displayName.split(' ')[0] || '…';
  const firstLetter   = displayName.charAt(0).toUpperCase() || '?';
  const lastLoginText = user?.last_login_at
    ? `Last login: ${formatDistanceToNow(new Date(user.last_login_at), { addSuffix: true })}`
    : 'First login';

  const { title, crumbs } = getPageMeta(location.pathname);
  const sbWidth    = collapsed ? SB_W_COL : SB_W;
  const mainMargin = isDesktop ? sbWidth : 0;

  return (
    <>
      <style>{`.sb-row:hover .sb-tip { opacity: 1 !important; }`}</style>

      <div className="flex h-screen overflow-hidden bg-white">

        {/* ── Desktop sidebar ── */}
        <motion.aside
          initial={false}
          animate={{ width: sbWidth }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="hidden md:block"
          style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 40, overflowX: 'hidden', overflowY: 'hidden', boxShadow: '2px 0 16px rgba(0,0,0,0.18)' }}
        >
          <Sidebar collapsed={collapsed} />
        </motion.aside>

        {/* ── Mobile drawer ── */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-black/50 z-40 md:hidden"
              />
              <motion.aside
                initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
                className="md:hidden"
                style={{ position: 'fixed', top: 0, left: 0, bottom: 0, width: SB_W, zIndex: 50, overflowX: 'hidden' }}
              >
                <Sidebar collapsed={false} onClose={() => setMobileOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* ── Main ── */}
        <motion.div
          className="flex flex-col flex-1 overflow-hidden"
          initial={false}
          animate={{ marginLeft: mainMargin }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          style={{ minWidth: 0 }}
        >
          {/* ── Navbar — sharp, no rounded ── */}
          <header
            className="h-[60px] bg-white flex items-center px-3 sm:px-5 gap-2 shrink-0 sticky top-0 z-30"
            style={{ borderBottom: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm }}
          >
            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 hover:bg-slate-100 transition-colors"
              style={{ color: COLORS.slate500 }}
            >
              <Menu size={18} />
            </button>

            {/* Mobile: Back to website — shown next to hamburger */}
            <Link
              to="/"
              className="md:hidden p-2 hover:bg-slate-100 transition-colors"
              style={{ color: COLORS.slate500 }}
              title="Main Website"
            >
              <Home size={17} />
            </Link>

            {/* Desktop sidebar toggle — Menu icon, no rounded */}
            <button
              onClick={() => setCollapsed(c => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:flex items-center justify-center w-8 h-8 hover:bg-slate-100 transition-colors shrink-0"
              style={{ color: COLORS.slate500 }}
            >
              <Menu size={17} />
            </button>

            {/* Divider */}
            <div className="hidden md:block w-px h-5 mx-1" style={{ background: COLORS.slate200 }} />

            {/* Page title */}
            <span className="hidden md:block text-[14px] font-semibold truncate" style={{ color: COLORS.navy }}>
              {title}
            </span>

            {/* Back to website — navbar link */}
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-slate-100 ml-1"
              style={{ color: COLORS.slate500 }}
              title="Back to main website"
            >
              <Home size={13} />
              <span className="hidden lg:inline">Main Website</span>
            </Link>

            {/* Search — sharp */}
            <div
              className="hidden sm:flex flex-1 max-w-[300px] items-center gap-2 px-3 py-2 ml-2"
              style={{ background: COLORS.slate50, border: `1px solid ${COLORS.slate200}` }}
            >
              <Search size={13} style={{ color: COLORS.slate400 }} className="shrink-0" />
              <input
                type="text"
                placeholder="Search applications or services..."
                className="bg-transparent text-[12.5px] outline-none w-full placeholder:text-slate-400"
                style={{ color: COLORS.slate700 }}
              />
            </div>

            <div className="flex items-center gap-0.5 ml-auto">
              <button className="p-2 hover:bg-slate-100 transition-colors" style={{ color: COLORS.slate500 }} title="Language">
                <Globe size={16} />
              </button>
              <button onClick={() => setIsDark(d => !d)} className="p-2 hover:bg-slate-100 transition-colors" style={{ color: COLORS.slate500 }}>
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button className="p-2 hover:bg-slate-100 transition-colors" style={{ color: COLORS.slate500 }}>
                <Bell size={16} />
              </button>

              <div className="w-px h-5 mx-1.5" style={{ background: COLORS.slate200 }} />

              {/* Profile — no rounded */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(o => !o)}
                  className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 transition-colors"
                >
                  <div
                    className="w-8 h-8 flex items-center justify-center text-[12px] font-bold text-white shrink-0"
                    style={{ background: COLORS.navy }}
                  >
                    {user ? firstLetter : <User size={14} />}
                  </div>
                  <div className="hidden sm:flex flex-col items-start leading-none">
                    {user ? (
                      <>
                        <span className="text-[12px] font-semibold" style={{ color: COLORS.slate800 }}>
                          Welcome back, {firstName}
                        </span>
                        <span className="text-[10px] mt-0.5" style={{ color: COLORS.slate400 }}>{lastLoginText}</span>
                      </>
                    ) : (
                      <div className="space-y-1">
                        <div className="h-2.5 w-24 rounded animate-pulse" style={{ background: COLORS.slate200 }} />
                        <div className="h-2 w-16 rounded animate-pulse" style={{ background: COLORS.slate100 }} />
                      </div>
                    )}
                  </div>
                  <ChevronDown
                    size={11}
                    className={cn('hidden sm:block transition-transform duration-150', profileOpen && 'rotate-180')}
                    style={{ color: COLORS.slate400 }}
                  />
                </button>

                {/* Dropdown — sharp, white */}
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 top-[calc(100%+4px)] w-[230px] bg-white z-50 overflow-hidden"
                      style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.lg }}
                    >
                      {/* User info header */}
                      <div className="px-4 py-4" style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 flex items-center justify-center text-[14px] font-bold text-white shrink-0"
                            style={{ background: COLORS.navy }}
                          >
                            {firstLetter}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold truncate" style={{ color: COLORS.slate800 }}>
                              {displayName}
                            </p>
                            <p className="text-[11px] truncate mt-0.5" style={{ color: COLORS.slate400 }}>
                              {user?.email}
                            </p>
                          </div>
                        </div>
                      </div>
                      {/* Menu items */}
                      <div className="py-1">
                        <button
                          onClick={() => { setProfileOpen(false); navigate('/dashboard/settings'); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-left transition-colors"
                          style={{ color: COLORS.slate700, background: 'transparent' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = COLORS.slate50; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                        >
                          <Settings size={14} style={{ color: COLORS.slate400 }} />
                          Account Settings
                        </button>
                      </div>
                      {/* Sign out */}
                      <div className="py-1" style={{ borderTop: `1px solid ${COLORS.slate100}` }}>
                        <button
                          onClick={() => { setProfileOpen(false); logoutMutation.mutate(); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-left transition-colors"
                          style={{ color: '#ef4444', background: 'transparent' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fff5f5'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                        >
                          <LogOut size={14} />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {/* ── Page content ── */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
              >
                <Breadcrumb crumbs={crumbs} />
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </motion.div>
      </div>
    </>
  );
}
