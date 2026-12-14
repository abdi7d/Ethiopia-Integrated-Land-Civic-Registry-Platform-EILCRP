import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu, X, User, ChevronDown, ArrowRight, LayoutGrid, Search,
  Phone, Globe, ChevronRight, LayoutDashboard, LogOut, Settings,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../utils/cn';
import { NAVY } from '../styles/theme';
import { sectors } from '../services/mockData';
import { LanguageFlag } from './icons/FlagIcons';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from './ui/navigation-menu';
import { usePublicAuthStore } from '../store/usePublicAuthStore';
import { useGetMe, usePublicLogoutMutation } from '../hooks/public/usePublicAuth';

// ─── Nav item type ────────────────────────────────────────────────────────────
interface NavItem {
  name: string;
  path?: string;
  mega?: boolean;
  dropdown?: { name: string; path: string; section?: string }[];
}

const Navbar = () => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen]                 = useState(false);
  const [isScrolled, setIsScrolled]         = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen]     = useState(false);
  const [isAuthOpen, setIsAuthOpen]         = useState(false);
  const [userMenuOpen, setUserMenuOpen]     = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const location = useLocation();
  const navRef   = useRef<HTMLDivElement>(null);

  // ── Auth state ────────────────────────────────────────────────────────────
  const { isAuthenticated } = usePublicAuthStore();
  const { data: meData }    = useGetMe();
  const logoutMutation      = usePublicLogoutMutation();

  const userName    = meData?.user?.name ?? '';
  const firstLetter = userName.charAt(0).toUpperCase();
  const firstName   = userName.split(' ')[0];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'am', name: 'አማርኛ' },
    { code: 'or', name: 'Oromoo' },
    { code: 'ti', name: 'ትግርኛ' },
    { code: 'so', name: 'Soomaali' },
    { code: 'ar', name: 'العربية' },
    { code: 'fr', name: 'Français' },
  ];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 10);
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
        setLangMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  // Close mobile nav on route change
  useEffect(() => { setIsOpen(false); setMobileExpanded(null); }, [location.pathname]);

  const navItems: NavItem[] = [
    { name: t('common.home'), path: '/' },
    { name: t('common.about'), path: '/about' },
    {
      name: 'Districts',
      dropdown: [
        { name: 'Aanaa Galaan', path: '/district/aanaa-galaan' },
        { name: 'Aanaa Andoodee', path: '/district/aanaa-andoodee' },
        { name: 'Aanaa Siidaa Awaash', path: '/district/aanaa-siidaa-awaash' },
      ],
    },
    // "Administrative Sectors" shortened to "Sectors" in the nav label
    { name: 'Sectors', mega: true, path: '/sectors' },
    { name: t('common.administration'), path: '/administration/leadership' },
    {
      name: t('common.services'),
      dropdown: [
        { name: t('common.eServices'), path: '/e-services' },
        { name: 'divider', path: '' },
        { name: 'Tourism & Culture', path: '/tourism', section: 'Tourism' },
        { name: 'divider', path: '' },
        { name: 'Investment Opportunities', path: '/investor/opportunities', section: 'Investor' },
        { name: 'Business Registration', path: '/investor/registration', section: 'Investor' },
        { name: 'Land & Development', path: '/investor/land', section: 'Investor' },
        { name: 'Partnerships', path: '/investor/partnerships', section: 'Investor' },
      ],
    },
    { name: t('common.contact'), path: '/contact' },
  ];

  const changeLanguage = (code: string) => { i18n.changeLanguage(code); setLangMenuOpen(false); };
  const toggleDropdown = (name: string) =>
    setActiveDropdown(activeDropdown === name ? null : name);

  const isActive = (item: NavItem) => {
    if (item.path && item.path !== '/') return location.pathname.startsWith(item.path);
    if (item.path === '/') return location.pathname === '/';
    return false;
  };

  const renderDropdownItems = (items: { name: string; path: string; section?: string }[]) =>
    items.map((sub, idx) => {
      if (sub.name === 'divider') return <hr key={idx} className="my-1 border-slate-100" />;
      if (sub.section) {
        const prevSection = idx > 0 ? items[idx - 1]?.section : null;
        const isNewSection = sub.section !== prevSection;
        return (
          <div key={`${sub.name}-${idx}`}>
            {isNewSection && (
              <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {sub.section}
              </p>
            )}
            <Link
              to={sub.path}
              onClick={() => setActiveDropdown(null)}
              className="flex items-center px-4 py-2 text-[13px] text-slate-600 hover:bg-slate-50 hover:text-[#1a3a6e] transition-colors rounded-md mx-1"
            >
              {sub.name}
            </Link>
          </div>
        );
      }
      return (
        <Link
          key={`${sub.name}-${idx}`}
          to={sub.path}
          onClick={() => setActiveDropdown(null)}
          className="flex items-center px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 hover:text-[#1a3a6e] transition-colors rounded-md mx-1 font-medium"
        >
          {sub.name}
        </Link>
      );
    });

  // Total navbar height: 36px (top bar) + 60px (main bar) = 96px
  const NAVBAR_HEIGHT = 96;

  return (
    <nav
      ref={navRef}
      role="navigation"
      aria-label="Main navigation"
      className="fixed top-0 left-0 right-0 z-50"
    >
      {/* ══════════════════════════════════════════════════════════════════
          TOP UTILITY BAR — 36px, deep navy
          Purpose: Official identity, quick links, language, login
      ══════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:block" style={{ background: '#0d1f3c' }}>
        <div className="max-w-7xl mx-auto px-6 xl:px-8 h-9 flex items-center justify-between">

          {/* Left — verified government label */}
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-[11px] text-slate-400 font-medium tracking-wide select-none">
              Official Portal of Galan City Government
            </span>
          </div>

          {/* Right — quick links · language · login */}
          <div className="flex items-center gap-0">

            {/* Quick links */}
            <div className="flex items-center gap-5 pr-5 border-r border-white/[0.08]">
              {[
                // { label: 'About Us',       href: '/about' },
                { label: 'News & Updates', href: '/news/latest' },
                { label: 'Help Center', href: '/contact' },
              ].map((l) => (
                <Link
                  key={l.label}
                  to={l.href}
                  className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors duration-150 font-medium"
                >
                  {l.label}
                </Link>
              ))}
            </div>


            {/* Auth — Login/Register or User profile dropdown */}
            <div className="pl-5 relative">
              {isAuthenticated ? (
                <>
                  {/* Logged-in: subtle avatar + name on dark navy bar */}
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-3 py-1 rounded text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-white/[0.07] transition-colors duration-150"
                  >
                    {/* Monogram avatar */}
                    <div className="w-5 h-5 rounded-full bg-white/[0.12] border border-white/20 text-white flex items-center justify-center text-[10px] font-black shrink-0 tracking-tight">
                      {firstLetter || <User size={9} />}
                    </div>
                    {firstName ? (
                      <span className="max-w-[110px] truncate tracking-wide">{firstName}</span>
                    ) : (
                      <span className="w-16 h-2.5 rounded animate-pulse inline-block" style={{ background: 'rgba(255,255,255,0.15)' }} />
                    )}
                    <ChevronDown
                      size={9}
                      className={cn('text-slate-500 transition-transform duration-200 shrink-0', userMenuOpen && 'rotate-180 text-slate-300')}
                    />
                  </button>

                  {/* User dropdown — clean white government theme */}
                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute right-0 top-full mt-2 w-56 overflow-hidden z-[70]"
                        style={{
                          background: '#fff',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                        }}
                      >
                        {/* Identity header */}
                        <div className="px-4 py-3.5" style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 flex items-center justify-center font-bold text-sm shrink-0 text-white"
                              style={{ background: '#0d1f3c' }}
                            >
                              {firstLetter || <User size={16} />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold truncate leading-tight" style={{ color: '#0d1f3c' }}>
                                {userName || '…'}
                              </p>
                              <p className="text-[10px] font-medium mt-0.5" style={{ color: '#64748b' }}>
                                Citizen Account
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Nav items */}
                        <div className="py-1">
                          <Link
                            to="/dashboard"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium transition-colors"
                            style={{ color: '#334155' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#f8fafc'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                          >
                            <LayoutDashboard size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            My Dashboard
                          </Link>
                          <Link
                            to="/dashboard/applications"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium transition-colors"
                            style={{ color: '#334155' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#f8fafc'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                          >
                            <Settings size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            My Applications
                          </Link>
                        </div>

                        <div className="py-1" style={{ borderTop: '1px solid #f1f5f9' }}>
                          <button
                            onClick={() => { setUserMenuOpen(false); logoutMutation.mutate(); }}
                            disabled={logoutMutation.isPending}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium transition-colors disabled:opacity-50"
                            style={{ color: '#ef4444' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fff5f5'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                          >
                            <LogOut size={14} style={{ flexShrink: 0 }} />
                            {logoutMutation.isPending ? 'Signing out…' : 'Sign Out'}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                /* Logged-out: golden button */
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-4 py-1 rounded text-[11px] font-bold text-white hover:opacity-90 transition-opacity duration-150 tracking-wide"
                  style={{ backgroundColor: '#c39849' }}
                >
                  <User size={11} strokeWidth={2.5} />
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MAIN NAV BAR — 60px, white
          Purpose: Brand identity, primary navigation, search
      ══════════════════════════════════════════════════════════════════ */}
      <div
        className={cn(
          'bg-white transition-shadow duration-200',
          isScrolled
            ? 'shadow-[0_1px_0_0_#e2e8f0,0_4px_16px_-4px_rgba(0,0,0,0.08)]'
            : 'border-b border-slate-200'
        )}
      >
        <div className="max-w-7xl mx-auto px-6 xl:px-8 h-[60px] flex items-center gap-0">

          {/* ── Brand / Logo ─────────────────────────────────────── */}
          <Link
            to="/"
            className="flex items-center gap-3 shrink-0 pr-6 mr-2 border-r border-slate-200"
          >
            <img
              src="/gelan_logo.png"
              alt="Gelan Subcity"
              className="h-9 w-9 object-contain"
            />
            <div className="leading-none">
              <div className="font-extrabold text-[13.5px] text-[#003049] tracking-tight whitespace-nowrap">
                GALAN SUBCITY
              </div>
              <div className="text-[9px] tracking-[0.2em] uppercase text-slate-400 font-medium mt-0.5">
                City Administration
              </div>
            </div>
          </Link>

          {/* ── Desktop navigation ───────────────────────────────── */}
          <div className="hidden xl:flex items-center flex-1 min-w-0 h-[60px] pl-2">

            {/* NavigationMenu for dropdown items */}
            <NavigationMenu>
              <NavigationMenuList className="gap-0 h-[60px]">
                {navItems.filter(item => !item.mega).map((item) => {
                  const active = isActive(item);

                  if (item.dropdown) {
                    return (
                      <NavigationMenuItem key={item.name} className="h-[60px] flex items-center">
                        <NavigationMenuTrigger
                          className={cn(
                            'h-[60px] px-4 text-[13px] font-medium transition-colors duration-150',
                            'bg-transparent rounded-none border-b-2 gap-1',
                            active
                              ? 'text-[#1a3a6e] border-[#1a3a6e] font-semibold'
                              : 'text-slate-600 border-transparent hover:text-[#1a3a6e] hover:border-[#1a3a6e]/40'
                          )}
                        >
                          {item.name}
                        </NavigationMenuTrigger>
                        <NavigationMenuContent>
                          <ul className="w-60 py-2">
                            {item.dropdown.map((sub, idx) => {
                              if (sub.name === 'divider') {
                                return <hr key={idx} className="my-1 mx-3 border-slate-100" />;
                              }
                              if (sub.section) {
                                const prevSection = idx > 0 ? item.dropdown![idx - 1]?.section : null;
                                const isNewSection = sub.section !== prevSection;
                                return (
                                  <li key={`${sub.name}-${idx}`}>
                                    {isNewSection && (
                                      <p className="px-4 pt-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                        {sub.section}
                                      </p>
                                    )}
                                    <Link
                                      to={sub.path}
                                      className="flex items-center justify-between px-4 py-2 text-[13px] text-slate-500 hover:text-[#1a3a6e] hover:bg-slate-50 transition-colors group"
                                    >
                                      {sub.name}
                                      <ChevronRight size={12} className="text-slate-300 group-hover:text-[#1a3a6e] transition-colors" />
                                    </Link>
                                  </li>
                                );
                              }
                              return (
                                <li key={`${sub.name}-${idx}`}>
                                  <Link
                                    to={sub.path}
                                    className="flex items-center justify-between px-4 py-2.5 text-[13px] font-medium text-slate-700 hover:text-[#1a3a6e] hover:bg-slate-50 transition-colors group"
                                  >
                                    {sub.name}
                                    <ChevronRight size={12} className="text-slate-300 group-hover:text-[#1a3a6e] transition-colors" />
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </NavigationMenuContent>
                      </NavigationMenuItem>
                    );
                  }

                  return (
                    <NavigationMenuItem key={item.name} className="h-[60px] flex items-center">
                      <Link
                        to={item.path || '#'}
                        className={cn(
                          'flex items-center h-[60px] px-4 text-[13px] font-medium transition-colors duration-150 border-b-2 whitespace-nowrap',
                          active
                            ? 'text-[#1a3a6e] border-[#1a3a6e] font-semibold'
                            : 'text-slate-600 border-transparent hover:text-[#1a3a6e] hover:border-[#1a3a6e]/40'
                        )}
                      >
                        {item.name}
                      </Link>
                    </NavigationMenuItem>
                  );
                })}
              </NavigationMenuList>
            </NavigationMenu>

            {/* Sectors mega-menu trigger — outside NavigationMenu */}
            {navItems.filter(item => item.mega).map((item) => {
              const open = activeDropdown === item.name;
              const active = isActive(item);
              return (
                <button
                  key={item.name}
                  onClick={() => toggleDropdown(item.name)}
                  className={cn(
                    'flex items-center gap-1 h-[60px] px-4 text-[13px] font-medium transition-colors duration-150 border-b-2 whitespace-nowrap shrink-0',
                    open || active
                      ? 'text-[#1a3a6e] border-[#1a3a6e] font-semibold'
                      : 'text-slate-600 border-transparent hover:text-[#1a3a6e] hover:border-[#1a3a6e]/40'
                  )}
                >
                  {item.name}
                  <ChevronDown
                    size={13}
                    className={cn(
                      'transition-transform duration-200 ml-0.5',
                      open ? 'rotate-180 text-[#1a3a6e]' : 'text-slate-400'
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* ── Sectors mega panel ────────────────────────────────── */}
          <AnimatePresence>
            {activeDropdown === 'Sectors' && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
                className="fixed left-0 right-0 bg-white border-b border-slate-200 z-[55]"
                style={{
                  top: NAVBAR_HEIGHT,
                  boxShadow: '0 8px 32px -8px rgba(0,0,0,0.12)',
                }}
              >
                <div className="max-w-7xl mx-auto px-6 xl:px-8 py-6">
                  {/* Panel header */}
                  <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-[#003049]">
                        Administrative Sectors Directory
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Browse all subcity departments and sector offices
                      </p>
                    </div>
                    <Link
                      to="/sectors"
                      onClick={() => setActiveDropdown(null)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#1a3a6e] border border-[#1a3a6e] px-3.5 py-1.5 rounded hover:bg-[#1a3a6e] hover:text-white transition-all duration-150 shrink-0"
                    >
                      View All Sectors <ArrowRight size={12} />
                    </Link>
                  </div>

                  {/* Sector grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-1 max-h-[45vh] overflow-y-auto custom-scrollbar pr-1">
                    {sectors.map((sector) => (
                      <Link
                        key={sector.id}
                        to={`/sectors/${sector.id}`}
                        onClick={() => setActiveDropdown(null)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-md hover:bg-slate-50 transition-colors group"
                      >
                        <div className="w-6 h-6 rounded bg-slate-100 text-slate-500 group-hover:bg-[#1a3a6e] group-hover:text-white flex items-center justify-center shrink-0 transition-all duration-150">
                          <LayoutGrid size={11} />
                        </div>
                        <span className="text-[12px] font-medium text-slate-600 group-hover:text-[#1a3a6e] line-clamp-1 transition-colors">
                          {sector.name}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Search ───────────────────────────────────────────── */}
          <div className="hidden xl:flex items-center shrink-0 ml-auto pl-4">
            <div className="flex items-center gap-2 border border-slate-200 hover:border-slate-300 focus-within:border-[#1a3a6e] focus-within:ring-2 focus-within:ring-[#1a3a6e]/10 transition-all rounded-md px-3 py-1.5 w-56 bg-slate-50 focus-within:bg-white">
              <Search size={13} className="text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search services..."
                className="bg-transparent text-[12.5px] text-slate-700 placeholder:text-slate-400 outline-none w-full"
              />
            </div>
          </div>

          {/* ── Mobile hamburger ──────────────────────────────────── */}
          <button
            className="xl:hidden ml-auto p-2 text-slate-600 hover:text-[#003049] hover:bg-slate-100 rounded-md transition-colors"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MOBILE FULL-SCREEN MENU — white, clean, government-grade
      ══════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="xl:hidden fixed inset-0 z-[60] flex flex-col bg-white overflow-hidden"
          >
            {/* ── Header ─────────────────────────────────────────── */}
            <div
              className="flex items-center justify-between px-5 h-14 shrink-0 border-b border-slate-200"
              style={{ backgroundColor: '#0d1f3c' }}
            >
              <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center gap-3">
                <img
                  src="/gelan_logo.png"
                  alt="Galan Subcity"
                  className="h-8 w-8 object-contain brightness-0 invert"
                />
                <div className="leading-none">
                  <div className="font-extrabold text-[14px] text-white tracking-tight">GALAN SUBCITY</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-white/50 font-medium mt-0.5">City Administration</div>
                </div>
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close menu"
                className="text-white/60 hover:text-white transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* ── Scrollable body ─────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto bg-white">

              {/* Search */}
              <div className="px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5 border border-slate-200 px-3.5 py-2.5 bg-slate-50 focus-within:bg-white focus-within:border-slate-400 transition-all">
                  <Search size={14} className="text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search services..."
                    className="bg-transparent text-[14px] text-slate-700 placeholder:text-slate-400 outline-none w-full"
                  />
                </div>
              </div>

              {/* Nav items */}
              <nav className="py-1">
                {navItems.map((item) => (
                  <div key={item.name}>
                    {item.dropdown || item.mega ? (
                      <>
                        <button
                          onClick={() => setMobileExpanded(mobileExpanded === item.name ? null : item.name)}
                          className={cn(
                            'w-full flex items-center justify-between px-5 py-3.5 text-[14px] font-semibold transition-colors border-l-2',
                            mobileExpanded === item.name
                              ? 'text-[#0d1f3c] border-[#0d1f3c] bg-slate-50'
                              : 'text-slate-700 border-transparent hover:bg-slate-50'
                          )}
                        >
                          {item.name}
                          <ChevronDown
                            size={15}
                            className={cn(
                              'transition-transform duration-200 text-slate-400',
                              mobileExpanded === item.name && 'rotate-180 text-[#0d1f3c]'
                            )}
                          />
                        </button>
                        <AnimatePresence>
                          {mobileExpanded === item.name && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18, ease: 'easeInOut' }}
                              className="overflow-hidden bg-slate-50 border-y border-slate-100"
                            >
                              <div className="pl-8 py-1">
                                {item.mega
                                  ? sectors.slice(0, 12).map((s) => (
                                    <Link
                                      key={s.id}
                                      to={`/sectors/${s.id}`}
                                      onClick={() => setIsOpen(false)}
                                      className="block px-3 py-2 text-[13px] text-slate-600 hover:text-[#c39849] hover:bg-amber-50 rounded-md transition-colors"
                                    >
                                      {s.name}
                                    </Link>
                                  ))
                                  : item.dropdown?.map((sub, idx) => {
                                    if (sub.name === 'divider') return <hr key={idx} className="my-1 border-slate-200 mx-4" />;
                                    if (sub.section) {
                                      const prevSection = idx > 0 ? item.dropdown![idx - 1]?.section : null;
                                      const isNewSection = sub.section !== prevSection;
                                      return (
                                        <div key={`${sub.name}-${idx}`}>
                                          {isNewSection && (
                                            <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                              {sub.section}
                                            </p>
                                          )}
                                          <Link
                                            to={sub.path}
                                            onClick={() => setIsOpen(false)}
                                            className="block px-4 py-2.5 text-[13px] text-slate-600 hover:text-[#0d1f3c] transition-colors"
                                          >
                                            {sub.name}
                                          </Link>
                                        </div>
                                      );
                                    }
                                    return (
                                      <Link
                                        key={`${sub.name}-${idx}`}
                                        to={sub.path}
                                        onClick={() => setIsOpen(false)}
                                        className="block px-4 py-2.5 text-[13px] text-slate-600 hover:text-[#0d1f3c] transition-colors"
                                      >
                                        {sub.name}
                                      </Link>
                                    );
                                  })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    ) : (
                      <Link
                        to={item.path || '#'}
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          'flex items-center px-5 py-3.5 text-[14px] font-semibold transition-colors border-l-2',
                          isActive(item)
                            ? 'text-[#0d1f3c] border-[#0d1f3c] bg-slate-50'
                            : 'text-slate-700 border-transparent hover:bg-slate-50'
                        )}
                      >
                        {item.name}
                      </Link>
                    )}
                  </div>
                ))}
              </nav>


              {/* Bottom actions */}
              <div className="px-5 pb-8 pt-2 border-t border-slate-100 space-y-3">
                {/* Auth CTA */}
                {isAuthenticated ? (
                  <div className="space-y-1">
                    {/* User info card */}
                    <div className="flex items-center gap-3 px-3 py-3 bg-slate-50 rounded-md border border-slate-100">
                      <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-black text-sm shrink-0">
                        {firstLetter || <User size={16} />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black text-[#003049] truncate">{userName || '…'}</p>
                        <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Verified Citizen</p>
                      </div>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setIsOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2.5 bg-[#0d1f3c] hover:bg-[#1a3a6e] text-white rounded-md font-semibold text-[13px] transition-colors"
                    >
                      <LayoutDashboard size={15} />
                      My Dashboard
                    </Link>
                    <button
                      onClick={() => { setIsOpen(false); logoutMutation.mutate(); }}
                      disabled={logoutMutation.isPending}
                      className="w-full flex items-center gap-2 px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md font-semibold text-[13px] transition-colors disabled:opacity-60"
                    >
                      <LogOut size={15} />
                      {logoutMutation.isPending ? 'Signing out…' : 'Sign Out'}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-full flex items-center justify-center gap-2 py-3 text-white text-[14px] font-bold transition-opacity hover:opacity-90"
                    style={{ backgroundColor: '#c39849' }}
                  >
                    <User size={15} strokeWidth={2.5} />
                    Login / Register
                  </button>
                )}

                <div className="flex items-center gap-3 px-4 py-3 border border-slate-200 bg-slate-50">
                  <Phone size={13} className="text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Support</p>
                    <a href="tel:+251111234567" className="text-[13px] text-slate-700 font-bold hover:text-[#0d1f3c] transition-colors">
                      +251 11 123 4567
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
