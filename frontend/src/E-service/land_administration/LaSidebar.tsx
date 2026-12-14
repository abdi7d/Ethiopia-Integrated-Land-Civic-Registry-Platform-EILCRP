import * as React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSystemRoot } from "../../hooks/useSystemSettings";
import {
  LayoutDashboard,
  Users,
  User,
  UserPlus,
  Layers,
  X,
  LogOut,
  BarChart3,
  Settings,
  Building2,
  ClipboardList,
  UserCheck,
  MapPin,
  PieChart,
  FileStack,
  Blocks,
  ChevronLeft,
  ChevronRight,
  Route,
  Grid3x3,
  Home,
  QrCode,
  IdCard,
  FileSearch,
  Compass,
  SlidersHorizontal,
  Landmark,
  ShieldCheck,
  Network,
  Boxes,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSidebarStore } from "@/store/useSidebarStore";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/utils";
import { useTrilingual } from "@/store/useLanguageStore";
import { useEnterprisePermissions } from "@/hooks/useEnterprises";
import type { EnterprisePermissions } from "@/api/enterprises";

// ─── Nav item type ────────────────────────────────────────────────────────────

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: string | null;
  /** Step number shown in the House Registration group (1–4) */
  step?: number;
  /** Tooltip shown on hover in collapsed mode */
  tooltip?: string;
  permission?: keyof EnterprisePermissions;
}

interface NavGroup {
  label: string | null;
  items: NavItem[];
}

// ─── Sidebar component ────────────────────────────────────────────────────────

const LaSidebar = () => {
  const { isCollapsed, isMobileOpen, toggleCollapse, closeMobile } = useSidebarStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: systemRoot } = useSystemRoot();
  const { t } = useTrilingual();
  const { data: enterprisePermissions } = useEnterprisePermissions();

  // ─── Navigation structure (inside component to access t()) ─────────────────
  const navGroups: NavGroup[] = [
    {
      label: null,
      items: [
        { name: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), path: "/la/dashboard", icon: LayoutDashboard, exact: true },
      ],
    },
    {
      label: t("Jurisdiction Management", "የስልጣን ክልል አስተዳደር", "Bulchiinsa Daangaa"),
      items: [
        {
          name: t("Master Map 360", "ማስተር ካርታ 360", "Kaartaa Ol'aanaa 360"),
          path: "/la/dashboard/master-map",
          icon: Compass,
          tooltip: t("Cadastral GIS overview — boundaries, roads, blocks & properties", "የይዞታዎች፣ ወሰኖች፣ መንገዶች እና ብሎኮች የተሟላ ካርታ", "Kaartaa GIS daangaa, karaalee, biiqqaalee fi qabeenyaa"),
        },
        {
          name: t("Jurisdictions", "የስልጣን ክልሎች", "Aanaalee fi Daangawwan"),
          path: "/la/dashboard/jurisdictions",
          icon: MapPin,
          tooltip: t("Define & manage administrative areas and boundaries", "አስተዳደር አካባቢዎችን እና ወሰኖችን አስተዳድር", "Naannoo Bulchiinsaa fi Daangaa Murteessi"),
        },
        {
          name: t("Terminal Units", "ተርሚናል ክፍሎች", "Kutaalee Xumuraa"),
          path: "/la/dashboard/terminals",
          icon: Layers,
          tooltip: t("Operational terminal units (blocks, kebeles, wards) where properties are registered", "ይዞታዎች የሚመዘገቡባቸው ተርሚናል ክፍሎች (ብሎኮች፣ ቀበሌዎች)", "Kutaalee xumuraa daangaa qabeenyi itti galmaa'u"),
        },
        {
          name: t("Roads", "መንገዶች", "Karaalee"),
          path: "/la/dashboard/roads",
          icon: Route,
          tooltip: t("Register & manage road networks within jurisdictions", "በየደረጃው ያሉ የመንገድ አውታሮችን አስተዳድር", "Karaalee Sadarkaa Adda Addaa Galmeessi"),
        },
      ],
    },
    {
      label: t("Property Registry", "የይዞታ መዝገብ", "Galmee Qabeenyaa"),
      items: [
        {
          name: t("Properties", "ይዞታዎች", "Qabeenyaalee"),
          path: "/la/dashboard/properties",
          icon: Building2,
          tooltip: t("Register individual properties and generate QR tokens", "ይዞታዎችን አስመዝግብ እና የ QR ኮድ ፍጠር", "Qabeenyaalee Dhuunfaa Galmeessi"),
        },
      ],
    },

    {
      label: t("Residency & IDs", "መኖሪያ እና መታወቂያ", "Jireenyaa fi Eenyummaa"),
      items: [
        {
          name: t("Residents", "ነዋሪዎች", "Jiraattoota"),
          path: "/la/dashboard/residents",
          icon: Users,
          tooltip: t("View and manage all registered residents", "ሁሉም ተመዝጋቢ ነዋሪዎችን ይመልከቱ", "Jiraattoota Galmaa'an Hunda Ilaaluu"),
        },
        {
          name: t("Persons", "ሰዎች", "Namoota"),
          path: "/la/dashboard/persons",
          icon: User,
          tooltip: t("Search and view all person records", "ሁሉም የሰዎች መዛግብቶችን ፈልጉ", "Galmee Namoota Hunda Barbaaduu"),
        },
        {
          name: t("Households", "ቤተሰቦች", "Maatii"),
          path: "/la/dashboard/households",
          icon: Home,
          tooltip: t("Manage households within properties", "በይዞታዎች ውስጥ ቤተሰቦችን አስተዳድር", "Maatii Qabeenyaa Keessa Bulchi"),
        },
        {
          name: t("Digital IDs", "ዲጂታል መታወቂያ", "Eenyummaa Dijitaalaa"),
          path: "/la/dashboard/digital-ids",
          icon: IdCard,
          tooltip: t("Issue and manage digital resident identities", "ዲጂታል መታወቂያዎችን አሳትምና አስተዳድር", "Eenyummaa Dijitaalaa Baasi fi Bulchi"),
        },
      ],
    },

    {
      label: t("Verifications", "ማረጋገጫዎች", "Mirkaneessaa"),
      items: [
        {
          name: t("Property Verification", "የይዞታ ማረጋገጫ", "Mirkaneessa Qabeenyaa"),
          path: "/la/dashboard/verification",
          icon: ShieldCheck,
          tooltip: t("Crosscheck drafted properties against ID applications", "ከAዲሱ ይዞታ ጋር አዲሱን ምዝገባ ያረጋግጡ", "Qabeenyaa fi Galmee ID Wal-qixxeessuu"),
        },
        {
          name: t("Institutional Verification", "የተቋም ማረጋገጫ", "Mirkaneessa Dhaabbata"),
          path: "/la/dashboard/institutional-verification",
          icon: Landmark,
          tooltip: t("Direct verification for educational & public institutions", "ለትምህርቶች እና ህዝባዊ ተቋማት ቀጥታ ማረጋጋጫ", "Mirkaneessa Dhaabbata Barnootaa fi Hawaasaa"),
        },
        {
          name: t("Secondary Residents", "ሁለተኛ ነዋሪዎች", "Jiraattoota Lammaffaa"),
          path: "/la/dashboard/secondary-residents",
          icon: UserPlus,
          tooltip: t("Verify and approve secondary resident registrations", "የሁለተኛ ነዋሪ ምዝገባዎችን ያረጋግጡ", "Galmee Jiraattoota Lammaffaa Mirkaneessuu"),
        },
      ],
    },
    {
      label: t("Enterprises", "ኢንተርፕራይዞች", "Dhaabbilee"),
      items: [
        {
          name: t("Enterprise Dashboard", "የኢንተርፕራይዝ ዳሽቦርድ", "Daashboordii Dhaabbilee"),
          path: "/la/dashboard/enterprises",
          icon: LayoutDashboard,
          exact: true,
          permission: "view_dashboard",
        },
        {
          name: t("Enterprise Registry", "የኢንተርፕራይዝ መዝገብ", "Galmee Dhaabbilee"),
          path: "/la/dashboard/enterprises/registry",
          icon: Building2,
          exact: true,
          permission: "view_records",
        },
        {
          name: t("Verification", "ማረጋገጫ", "Mirkaneessa"),
          path: "/la/dashboard/enterprises/verification",
          icon: ShieldCheck,
          permission: "verify",
        },
        {
          name: t("Property Associations", "የንብረት ግንኙነቶች", "Walitti Hidhamiinsa Qabeenyaa"),
          path: "/la/dashboard/enterprises/properties",
          icon: Home,
          permission: "view_records",
        },
        {
          name: t("Organization", "ድርጅታዊ መዋቅር", "Caaseffama Dhaabbataa"),
          path: "/la/dashboard/enterprises/organization",
          icon: Network,
          permission: "view_units",
        },
        {
          name: t("Assets", "ንብረቶች", "Qabeenya"),
          path: "/la/dashboard/enterprises/assets",
          icon: Boxes,
          permission: "view_assets",
        },
        {
          name: t("Reports", "ሪፖርቶች", "Gabaasaalee"),
          path: "/la/dashboard/enterprises/reports",
          icon: BarChart3,
          permission: "view_reports",
        },
        {
          name: t("Activity", "እንቅስቃሴ", "Sochii"),
          path: "/la/dashboard/enterprises/activity",
          icon: ClipboardList,
          permission: "view_activity",
        },
      ],
    },
    {
      label: t("Government Registry", "የመንግስት መዝገብ", "Galmee Mootummaa"),
      items: [
        {
          name: t("City Dashboard", "የከተማ ዳሽቦርድ", "Gabaasa Magaalaa"),
          path: "/la/dashboard/city-dashboard",
          icon: Compass,
          tooltip: t("City-level overview — population, properties, memberships", "የከተማ ደረጃ ጠቅላይ ዕይታ", "Cuunfaa Sadarkaa Magaalaa"),
        },
        {
          name: t("Investigation Search", "የምርመራ ፍለጋ", "Barbaaduu Qorannaa"),
          path: "/la/dashboard/investigation",
          icon: FileSearch,
          tooltip: t("Global search — find any person, property, or digital ID", "ዓለምአቀፍ ፍለጋ — ሰው፣ ይዞታ ወይም መታወቂያ ፈልጉ", "Barbaaduu Addunyaa — Namaa, Qabeenyaa, ykn Eenyummaa"),
        },
        {
          name: t("Reports", "ሪፖርቶች", "Gabaasaalee"),
          path: "/la/dashboard/reports",
          icon: BarChart3,
          tooltip: t("Operational reports — properties, persons, memberships, digital IDs", "ሪፖርቶች — ይዞታዎች፣ ሰዎች፣ አባልነቶች", "Gabaasaalee Hojii — Qabeenyaa, Namoota"),
        },
        {
          name: t("Audit Log", "የኦዲት መዝገብ", "Galmee Hordoffii"),
          path: "/la/dashboard/audit-log",
          icon: ClipboardList,
          tooltip: t("System-wide activity trail — all approvals, changes, and access", "የስርዓት ሙሉ እንቅስቃሴ ምዝገባ", "Tarreeffama Hojii Sirna — Hayyama fi Jijjiirama"),
        },
      ],
    },
    {
      label: t("Configuration", "ውቅር", "Qindaa'ina"),
      items: [
        {
          name: t("Change Orders", "የለውጥ ትዕዛዞች", "Ajaja Jijjiiramaa"),
          path: "/la/dashboard/change-orders",
          icon: FileStack,
          tooltip: t("Temporal hierarchy change orders & administrative reorganization", "የአስተዳደር ወሰን እና ደረጃ የለውጥ ትዕዛዞች", "Ajaja jijjiirama bulchiinsaa fi daangaa"),
        },
        {
          name: t("System Configuration", "የስርዓት ውቅር", "Qindaa'ina Sirnaa"),
          path: "/la/dashboard/configuration",
          icon: SlidersHorizontal,
          tooltip: t("System governance — level rules, road types, property types & boundary types", "የስርዓት አስተዳደር — ደረጃ ህጎች፣ የመንገድ ዓይነቶች", "Bulchiinsa Sirna — Seerota, Gosa Karaa fi Qabeenyaa"),
        },
      ],
    },
    {
      label: t("System", "ስርዓት", "Sirna"),
      items: [
        { name: t("Users & Roles", "ተጠቃሚዎች እና ሚናዎች", "Fayyadamtoota fi Gaheelee"), path: "/la/dashboard/users",    icon: Users,    tooltip: t("Manage system administrator users and role permissions", "የስርዓት አስተዳዳሪዎችን እና ፈቃዶቻቸውን አስተዳድር", "Fayyadamtoota Sirna fi Hayyama Bulchi") },
        { name: t("Settings", "ቅንብሮች", "Qindaa'inoota"),      path: "/la/dashboard/settings", icon: Settings, tooltip: t("Manage system root hierarchy, naming, and global parameters", "የስርዓት ዋና ዕርከን እና ዓለምአቀፍ ቅንብሮችን አስተዳድር", "Sirna Matarroo fi Qindaa'ina Addunyaa Bulchi") },
      ],
    },
  ];

  const visibleNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.permission || enterprisePermissions?.[item.permission]),
    }))
    .filter((group) => group.items.length > 0);

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const navListRef = React.useRef<HTMLDivElement>(null);
    const activeItemRef = React.useRef<HTMLAnchorElement>(null);

    React.useLayoutEffect(() => {
      const container = navListRef.current;
      if (!container) return;
      const saved = sessionStorage.getItem("la_sidebar_scroll");
      if (saved) {
        container.scrollTop = Number(saved);
      }
    }, [location.pathname, location.search]);

    React.useEffect(() => {
      if (activeItemRef.current) {
        activeItemRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }, [location.pathname, location.search]);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      sessionStorage.setItem("la_sidebar_scroll", String(e.currentTarget.scrollTop));
    };

    return (
      <div
        className="flex flex-col h-full bg-app-dark text-app-light font-sans border-r border-app-muted/20"
        style={{ zoom: "0.90" }}
      >

      {/* ── Brand Header ── */}
      <div className={cn(
        "shrink-0 flex items-center border-b border-app-muted/20 transition-all duration-150",
        isCollapsed && !isMobile
          ? "justify-center h-[56px] px-0"
          : "justify-between h-[56px] px-4"
      )}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 w-8 h-8 flex items-center justify-center">
            <img
              src="/logo.png"
              alt="Country Portal"
              className="w-full h-full object-contain"
            />
          </div>

          <AnimatePresence>
            {(!isCollapsed || isMobile) && (
              <motion.div
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -4 }}
                transition={{ duration: 0.12 }}
                className="min-w-0 flex-1"
              >
                <h1 className="text-white font-black text-[13px] leading-none tracking-wide uppercase truncate" title={systemRoot?.name || "ETHIOPIA CADASTRE"}>
                  {systemRoot ? systemRoot.name : "ETHIOPIA CADASTRE"}
                </h1>
                <p className="text-app-accent text-[8.5px] font-bold tracking-widest uppercase mt-1">
                  NATIONAL PORTAL
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {isMobile && (
          <button
            onClick={closeMobile}
            className="text-[#94a3b8] hover:text-white p-1 transition-colors ml-auto"
          >
            <X size={16} />
          </button>
        )}

        {!isMobile && !isCollapsed && (
          <button
            onClick={toggleCollapse}
            className="text-[#94a3b8] hover:text-white p-1 transition-colors shrink-0"
            title="Collapse sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        )}
        {!isMobile && isCollapsed && (
          <button
            onClick={toggleCollapse}
            className="text-[#94a3b8] hover:text-white p-1 transition-colors"
            title="Expand sidebar"
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      {/* ── Navigation List ── */}
      <div ref={navListRef} onScroll={handleScroll} className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2.5 custom-scrollbar">
        {visibleNavGroups.map((group, gi) => (
          <div key={gi} className="mb-2">

            {/* Group Label */}
            {group.label && (!isCollapsed || isMobile) && (
              <div className="pt-4 pb-1.5 px-4">
                <p className="text-[9.5px] font-bold text-app-muted uppercase tracking-[0.18em]">
                  {group.label}
                </p>
              </div>
            )}
            {group.label && isCollapsed && !isMobile && (
              <div className="mx-3 my-2 h-px bg-white/10" />
            )}

            {/* Nav Items */}
            {group.items.map((item) => {
              const isConfigurePage = location.pathname.startsWith("/la/dashboard/configuration") ||
                location.pathname.startsWith("/la/dashboard/road-types") ||
                location.pathname.startsWith("/la/dashboard/boundary-types") ||
                location.pathname.startsWith("/la/dashboard/property-types") ||
                location.search.includes("configure_types=true");

              const isActive = item.path.includes("configuration")
                ? isConfigurePage
                : (!isConfigurePage && (
                    item.exact
                      ? location.pathname === item.path
                      : location.pathname === item.path ||
                        (item.path !== "/la/dashboard" && location.pathname.startsWith(item.path.split("?")[0]))
                  ));

              const tooltipText = item.tooltip ?? item.name;

              return (
                <NavLink
                  key={item.path}
                  ref={isActive ? activeItemRef : null}
                  to={item.path}
                  onClick={() => {
                    if (isMobile) closeMobile();
                    window.dispatchEvent(new CustomEvent("close-drawers"));
                  }}
                  title={isCollapsed && !isMobile ? tooltipText : undefined}
                  className={cn(
                    "group relative flex items-center transition-all duration-150 select-none",
                    isCollapsed && !isMobile
                      ? "justify-center h-10 w-full"
                      : "px-4 py-2.5 gap-3 w-full",
                    isActive
                      ? "bg-white/10 text-white font-bold border-l-[3.5px] border-app-accent"
                      : "text-slate-200 hover:bg-white/5 hover:text-white font-medium border-l-[3.5px] border-transparent"
                  )}
                >
                  <item.icon
                    size={16}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    className={cn(
                      "shrink-0 transition-colors",
                      isActive ? "text-white" : "text-app-muted group-hover:text-white"
                    )}
                  />

                  <AnimatePresence>
                    {(!isCollapsed || isMobile) && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className={cn(
                          "flex-1 whitespace-nowrap overflow-hidden text-[13px] tracking-normal leading-tight",
                          isActive ? "font-bold text-white" : "font-medium"
                        )}
                      >
                        {item.name}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {/* Step Badge */}
                  {(!isCollapsed || isMobile) && item.step !== undefined && (
                    <span
                      className={cn(
                        "ml-auto shrink-0 text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-xs transition-colors",
                        isActive
                          ? "bg-app-accent text-white"
                          : "text-slate-400 group-hover:text-white"
                      )}
                      aria-label={`Setup step ${item.step}`}
                    >
                      {item.step}
                    </span>
                  )}

                  {/* Notification Badge */}
                  {(!isCollapsed || isMobile) && item.badge && (
                    <span className="ml-auto shrink-0 bg-app-accent text-white text-[9.5px] font-bold px-1.5 py-0.2 rounded-xs leading-none">
                      {item.badge}
                    </span>
                  )}

                  {/* Collapsed Mode Tooltip */}
                  {isCollapsed && !isMobile && (
                    <div className="absolute left-full ml-2 px-3 py-1.5 bg-[#002235] border border-white/10 text-white text-[12px] font-medium shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-[60] pointer-events-none rounded-xs">
                      {item.step !== undefined ? (
                        <span>
                          <span className="text-app-accent font-bold mr-1.5">Step {item.step}</span>
                          {item.name}
                        </span>
                      ) : (
                        item.name
                      )}
                    </div>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? "60px" : "195px" }}
        transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
        className="hidden md:flex flex-col fixed inset-y-0 left-0 z-40 overflow-hidden"
        style={{ boxShadow: "2px 0 10px rgba(0,0,0,0.4)" }}
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Overlay & Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMobile}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.25 }}
              className="fixed inset-y-0 left-0 z-50 w-[180px] flex flex-col md:hidden"
              style={{ boxShadow: "4px 0 20px rgba(0,0,0,0.5)" }}
            >
              <SidebarContent isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default LaSidebar;
