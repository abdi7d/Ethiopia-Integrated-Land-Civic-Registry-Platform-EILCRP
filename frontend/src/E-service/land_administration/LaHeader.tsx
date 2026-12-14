import {
  Bell,
  Menu,
  ChevronDown,
  User,
  LogOut,
  Settings,
  ShieldCheck,
  KeyRound,
  Clock,
  Search,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSidebarStore } from "@/store/useSidebarStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LanguageModeSelector } from "@/components/common/LanguageModeSelector";

const getPageTitle = (pathname: string) => {
  if (pathname === "/la/dashboard") return "Dashboard";
  if (pathname.includes("service-categories")) return "Service Categories";
  if (pathname.match(/services\/\d+\/edit/)) return "Edit Service";
  if (pathname.match(/services\/\d+\/view/)) return "Service Details";
  if (pathname.includes("services/new")) return "New Service";
  if (pathname.includes("/services")) return "Services";
  if (pathname.includes("/documents")) return "Documents";
  if (pathname.includes("applications")) return "All Requests";
  if (pathname.includes("users")) return "Users & Roles";
  if (pathname.includes("reports")) return "Reports";
  if (pathname.includes("settings")) return "Settings";
  if (pathname.includes("departments")) return "Departments";
  if (pathname.includes("employees")) return "Employees";
  if (pathname.includes("statistics")) return "Statistics";
  if (pathname.includes("jurisdictions")) return "Jurisdictions Management";
  if (pathname.includes("roads")) return "Roads & Streets";
  if (pathname.includes("blocks")) return "Blocks Management";
  if (pathname.includes("properties")) return "Property Registry";
  if (pathname.includes("houses")) return "House Registration";
  return "Dashboard";
};

const LaHeader = () => {
  const navigate     = useNavigate();
  const location     = useLocation();
  const toggleMobile = useSidebarStore((s) => s.toggleMobile);
  const { logout }   = useAuthStore();

  const [profileOpen, setProfileOpen]   = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/la/login");
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <header
      className="sticky top-0 z-30 bg-white border-b border-[#e2e8f0] h-[40px] flex items-center px-6 sm:px-8 lg:px-10 gap-2"
      style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.04)" }}
    >
      {/* ── Left: hamburger ── */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
        {/* Mobile hamburger */}
        <button
          onClick={toggleMobile}
          className="md:hidden p-1.5 text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <Menu size={18} />
        </button>

        {/* Desktop hamburger */}
        <button
          onClick={() => useSidebarStore.getState().toggleCollapse()}
          className="hidden md:flex p-1.5 text-slate-400 hover:bg-slate-100 transition-colors"
        >
          <Menu size={17} />
        </button>
      </div>

      {/* ── Center: search (desktop only) ── */}
      <div className="hidden md:flex flex-1 justify-center px-4">
        <div
          className={`relative transition-all duration-200 ${
            searchFocused ? "w-[400px]" : "w-[300px]"
          }`}
        >
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search registry..."
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full pl-8 pr-4 py-1 text-[11px] bg-[#f8fafc] border border-[#e2e8f0] outline-none transition-all placeholder:text-slate-400 text-[#1e293b] focus:bg-white focus:border-app-dark rounded-none"
          />
        </div>
      </div>

      {/* ── Right: bell + profile (always visible) ── */}
      <div className="flex items-center gap-2 ml-auto">
        {/* Universal Language Mode Selector */}
        <LanguageModeSelector />

        {/* Notification bell — always visible */}
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 transition-colors">
          <Bell size={17} />
          <span className="absolute top-[5px] right-[5px] min-w-[15px] h-[15px] px-[3px] bg-app-accent flex items-center justify-center text-[8px] font-bold text-white rounded-full leading-none">
            12
          </span>
        </button>

        {/* Divider */}
        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* ── Profile ── */}
        <div className="relative" ref={profileRef}>

          {/* Trigger */}
          <button
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-2 px-1.5 py-1.5 hover:bg-slate-50 transition-colors"
          >
            {/* Avatar — always visible */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-app-dark flex items-center justify-center text-[11px] sm:text-[12px] font-bold text-white shrink-0 select-none">
              A
            </div>

            {/* Name + role — hidden on small screens */}
            <div className="hidden sm:flex flex-col items-start leading-none">
              <span className="text-[12px] font-semibold text-[#1e293b]">Admin User</span>
              <span className="text-[10px] text-slate-400 mt-0.5">System Administrator</span>
            </div>

            {/* Chevron — hidden on small screens */}
            <ChevronDown
              size={12}
              className={`text-slate-400 hidden sm:block transition-transform duration-200 ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* ── Dropdown ── */}
          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.13, ease: "easeOut" }}
                className="absolute right-0 top-[calc(100%+8px)] w-[230px] bg-white z-50 overflow-hidden rounded-none"
                style={{
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 12px 36px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)",
                }}
              >
                {/* Top accent */}
                <div className="h-[3px] bg-app-accent" />
                {/* Menu items */}
                <div className="py-1">
                  {[
                    { icon: User,     label: "View Profile",    path: "/la/dashboard/profile" },
                    { icon: Settings, label: "Account Settings", path: "/la/dashboard/settings" },
                    { icon: KeyRound, label: "Change Password",  path: "/la/dashboard/change-password" },
                  ].map((item) => (
                    <button
                      key={item.label}
                      onClick={() => { setProfileOpen(false); navigate(item.path); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium text-[#334155] hover:bg-[#f8fafc] hover:text-[#0d2137] transition-colors text-left group"
                    >
                      <item.icon
                        size={14}
                        className="text-slate-400 group-hover:text-[#0d2137] transition-colors shrink-0"
                      />
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Sign out */}
                <div className="border-t border-[#f1f5f9] px-3 py-3">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[12.5px] font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors text-left"
                    style={{ borderRadius: "6px" }}
                  >
                    <LogOut size={14} className="shrink-0" />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default LaHeader;
