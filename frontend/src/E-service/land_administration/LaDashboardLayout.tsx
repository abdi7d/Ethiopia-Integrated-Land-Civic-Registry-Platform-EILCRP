import { Outlet } from "react-router-dom";
import { useSidebarStore } from "@/store/useSidebarStore";
import { useSystemRoot } from "../../hooks/useSystemSettings";
import LaSidebar from "./LaSidebar";
import LaHeader from "./LaHeader";
import HelpWidget from "./HelpWidget";

const LaDashboardLayout = () => {
  const { isCollapsed } = useSidebarStore();
  const { data: systemRoot } = useSystemRoot();

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <LaSidebar />

      {/* Main column — shifts right on desktop to clear the fixed sidebar */}
      <div
        className={`
          flex flex-col flex-1 min-w-0 h-screen overflow-hidden bg-white
          transition-all duration-[220ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]
          ${isCollapsed ? "md:ml-[60px]" : "md:ml-[195px]"}
        `}
      >
        {/* Sticky top header */}
        <LaHeader />

        {/* Scrollable body with bottom-anchored footer */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden admin-scrollbar-hide bg-white flex flex-col justify-between">
          {/* Zoomed 75% compact content container */}
          <div className="w-full max-w-full py-2.5 px-6 sm:px-8 lg:px-8 flex-1 bg-white" style={{ zoom: "0.85" }}>
            <Outlet />
          </div>

          {/* Footer firmly anchored at the bottom of the viewport */}
          <footer className="shrink-0 py-2 px-6 sm:px-8 lg:px-8 border-t border-slate-200 bg-white text-app-dark z-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-app-muted font-medium">
              <p>
                © {new Date().getFullYear()} {systemRoot ? (systemRoot.full_path || systemRoot.name) : "Federal Democratic Republic of Ethiopia — Land Administration & Cadastre Authority"}. All rights reserved.
              </p>
              <p>National Cadastral Portal v2.1.0</p>
            </div>
          </footer>
        </div>
      </div>

      {/* Floating help widget */}
      {/* <HelpWidget /> */}
    </div>
  );
};

export default LaDashboardLayout;
