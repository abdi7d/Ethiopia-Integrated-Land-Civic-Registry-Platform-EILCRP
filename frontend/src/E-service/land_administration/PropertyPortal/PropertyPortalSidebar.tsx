import * as React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSystemRoot } from "../../../hooks/useSystemSettings";
import {
  LayoutDashboard,
  UserPlus,
  FileStack,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Key,
} from "lucide-react";

// navItems block moved below variable definitions to avoid reference errors

import { motion, AnimatePresence } from "framer-motion";
import { useSidebarStore } from "@/store/useSidebarStore";
import { cn } from "@/lib/utils";

interface PropertyPortalSidebarProps {
  property: any;
}

export default function PropertyPortalSidebar({ property }: PropertyPortalSidebarProps) {
  const { isCollapsed, isMobileOpen, toggleCollapse, closeMobile } = useSidebarStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: systemRoot } = useSystemRoot();

  const handleLogout = () => {
    localStorage.removeItem("propertyToken");
    localStorage.removeItem("propertyData");
    navigate("/la/property-login");
  };

  const category = property?.property_type?.category?.code || "residential";
  const dashboardRoute = property?.property_type_definition?.dashboard_route || `/la/property-portal/${category}`;

  // Determine the dynamic label for the registration link
  let registerLabel = "Register Resident";
  if (category === "commercial" || category === "industrial") {
    registerLabel = "Register Lease/Tenant";
  } else if (category === "educational") {
    registerLabel = "Register Student/Staff";
  } else if (category === "institutional") {
    registerLabel = "Register Facility User";
  }

  // Define sidebar navigation items
  const navItems = [
    {
      name: "Overview",
      path: dashboardRoute,
      icon: LayoutDashboard,
      isActive: location.pathname === dashboardRoute && !location.search.includes("tab=vault"),
      onClick: () => {
        navigate(dashboardRoute);
      }
    },
    {
      name: "Secondary Residents",
      path: "/la/property-portal/residents",
      icon: UserPlus,
      isActive: location.pathname === "/la/property-portal/residents",
      onClick: () => {
        navigate("/la/property-portal/residents");
      }
    },
    {
      name: "Digital IDs",
      path: "/la/property-portal/digital-ids",
      icon: Key,
      isActive: location.pathname === "/la/property-portal/digital-ids",
      onClick: () => {
        navigate("/la/property-portal/digital-ids");
      }
    },
    {
      name: "Vault / Documents",
      path: `${dashboardRoute}?tab=vault`,
      icon: FileStack,
      isActive: location.pathname === dashboardRoute && location.search.includes("tab=vault"),
      onClick: () => {
        navigate(`${dashboardRoute}?tab=vault`);
      }
    }
  ];

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full bg-app-dark">
      {/* ── Brand header ── */}
      <div className={cn(
        "shrink-0 flex items-center border-b border-[#1a3a5c]",
        isCollapsed && !isMobile
          ? "justify-center h-[56px] px-0"
          : "gap-2 h-[56px] px-4"
      )}>
        <div className="shrink-0 w-7 h-7 flex items-center justify-center">
          <img
            src="/gelan_logo.png"
            alt="Municipal Authority"
            className="w-7 h-7 object-contain"
            style={{ filter: "brightness(0) invert(1) opacity(0.92)" }}
          />
        </div>

        <AnimatePresence>
          {(!isCollapsed || isMobile) && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="min-w-0 flex-1"
            >
              <p className="text-white font-black text-[10.5px] leading-tight tracking-tight uppercase truncate">
                {systemRoot ? (systemRoot.full_path || systemRoot.name) : "Municipal Authority"}
              </p>
              <p className="text-app-muted text-[9px] font-black tracking-[0.15em] uppercase mt-0.5">
                {(property?.property_type?.name || 'Property') + ' Portal'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {isMobile && (
          <button
            onClick={closeMobile}
            className="text-[#5a8ab0] hover:text-white p-1.5 transition-colors ml-auto"
          >
            <X size={16} />
          </button>
        )}

        {!isMobile && !isCollapsed && (
          <button
            onClick={toggleCollapse}
            className="text-[#5a8ab0] hover:text-white p-1.5 transition-colors shrink-0"
            title="Collapse sidebar"
          >
            <ChevronLeft size={15} />
          </button>
        )}
        {!isMobile && isCollapsed && (
          <button
            onClick={toggleCollapse}
            className="text-[#5a8ab0] hover:text-white transition-colors"
            title="Expand sidebar"
          >
            <ChevronRight size={15} />
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-4 custom-scrollbar">
        <div className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                item.onClick();
                if (isMobile) closeMobile();
              }}
              title={isCollapsed && !isMobile ? item.name : undefined}
              className={cn(
                "group relative flex items-center transition-colors duration-100 w-full text-left",
                isCollapsed && !isMobile
                  ? "justify-center h-8 w-8 mx-auto my-0.5 rounded-lg"
                  : "mx-1.5 my-0.5 px-3 py-1.5 gap-2.5 w-[calc(100%-12px)] rounded-lg",
                item.isActive
                  ? "bg-[#1a56db] text-white shadow-sm"
                  : "text-[#7aabcc] hover:bg-[#0f2d52] hover:text-white"
              )}
            >
              <item.icon
                size={14}
                strokeWidth={item.isActive ? 2.5 : 2}
                className="shrink-0"
              />

              <AnimatePresence>
                {(!isCollapsed || isMobile) && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className={cn(
                      "flex-1 whitespace-nowrap overflow-hidden text-[10px] uppercase tracking-wide",
                      item.isActive ? "font-black" : "font-bold"
                    )}
                  >
                    {item.name}
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Collapsed tooltip */}
              {isCollapsed && !isMobile && (
                <div className="absolute left-full ml-2.5 px-2.5 py-1.5 bg-[#0a1628] border border-[#1a3a5c] text-white text-[11px] font-medium shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-[60] pointer-events-none rounded">
                  {item.name}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── User footer ── */}
      <div className="shrink-0 border-t border-[#1a3a5c] bg-[#091b2c]">
        {(!isCollapsed || isMobile) ? (
          <div className="flex items-center gap-3 px-4 py-4">
            <div className="w-8 h-8 rounded-full bg-[#1a56db] flex items-center justify-center text-[12px] font-bold text-white shrink-0 select-none">
              {property?.full_code?.charAt(0) || "P"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-black text-white truncate leading-tight tracking-wider">
                {property?.full_code || "PROPERTY"}
              </p>
              <p className="text-[9px] text-[#4a7aaa] truncate mt-0.5 font-bold uppercase tracking-wider">
                {category}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="text-[#4a7aaa] hover:text-red-400 transition-colors p-1.5 shrink-0"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <div className="flex justify-center py-3.5">
            <button
              onClick={handleLogout}
              title="Sign out"
              className="w-8 h-8 rounded-full bg-[#1a56db] flex items-center justify-center text-[12px] font-bold text-white select-none hover:bg-red-600 transition-colors"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? "60px" : "200px" }}
        transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
        className="hidden md:flex flex-col fixed inset-y-0 left-0 z-40 bg-app-dark overflow-hidden"
        style={{ boxShadow: "2px 0 12px rgba(0,0,0,0.35)" }}
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile overlay + drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeMobile}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.28 }}
              className="fixed inset-y-0 left-0 z-50 w-[200px] bg-app-dark flex flex-col md:hidden"
              style={{ boxShadow: "4px 0 20px rgba(0,0,0,0.5)" }}
            >
              <SidebarContent isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
