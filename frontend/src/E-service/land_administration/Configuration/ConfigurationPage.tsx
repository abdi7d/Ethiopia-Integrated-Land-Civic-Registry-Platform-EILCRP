import * as React from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Layers,
  Compass,
  Route,
  Home,
  ChevronLeft,
} from "lucide-react";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import FolderTabs from "@/components/common/FolderTabs";
import TypeManager from "@/components/common/TypeManager";
import BoundaryTypePage from "@/E-service/land_administration/PropertyRegistration/BoundaryTypes/BoundaryTypePage";
import RoadTypeManager from "@/E-service/land_administration/PropertyRegistration/Roads/RoadTypeManager";
import PropertyTypeManager from "@/E-service/land_administration/PropertyRegistration/Properties/PropertyTypeManager";

import { useTrilingual } from "@/store/useLanguageStore";

export type ConfigurationTabId = "level-rules" | "boundary-types" | "road-types" | "property-types";

interface TabConfig {
  id: ConfigurationTabId;
  label: string;
  description: string;
  icon: React.ElementType;
}

export interface ConfigurationPageProps {
  defaultTab?: ConfigurationTabId;
}

export default function ConfigurationPage({ defaultTab = "level-rules" }: ConfigurationPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTrilingual();

  const configTabs: TabConfig[] = React.useMemo(() => [
    {
      id: "level-rules",
      label: t("Level Rules & Hierarchy", "የደረጃ ደንቦች እና ተዋረድ", "Seera Sadarkaa fi Wal-dhaansa"),
      description: t(
        "Define administrative levels, code prefixes, sequence rules & allowed parents",
        "የአስተዳደር ደረጃዎችን፣ የኮድ ቅድመ-ቅጥያዎችን እና የወላጅ ደንቦችን ያዋቅሩ",
        "Sadarkaa bulchiinsaa, koodii fi seera wal-dhaansaa qindeessaa"
      ),
      icon: Layers,
    },
    {
      id: "boundary-types",
      label: t("Boundary Types", "የድንበር ዓይነቶች", "Gosa Daangaa"),
      description: t(
        "Manage landmark demarcation feature types & legal verification statuses",
        "የድንበር መለያ ዓይነቶችን እና ህጋዊ የማረጋገጫ ሁኔታዎችን ያስተዳድሩ",
        "Gosoota mallattoo daangaa fi haala mirkaneessaa bulchaa"
      ),
      icon: Compass,
    },
    {
      id: "road-types",
      label: t("Road Types", "የመንገድ ዓይነቶች", "Gosa Daandii"),
      description: t(
        "Configure road functional classifications, hierarchies & code prefixes",
        "የመንገድ ምደባዎችን፣ ተዋረዶችን እና የኮድ ቅድመ-ቅጥያዎችን ያዋቅሩ",
        "Ramaddii daandii fi koodii daandiiwwanii qindeessaa"
      ),
      icon: Route,
    },
    {
      id: "property-types",
      label: t("Property Types", "የይዞታ ዓይነቶች", "Gosa Qabeenyaa"),
      description: t(
        "Manage land use categories, dynamic specifications & unit rules",
        "የመሬት አጠቃቀም ምድቦችን፣ ተለዋዋጭ መመዘኛዎችን እና የክፍል ደንቦችን ያስተዳድሩ",
        "Ramaddii qabeenyaa, ulaagaalee fi seera kutaalee bulchaa"
      ),
      icon: Home,
    },
  ], [t]);

  const currentTabParam = searchParams.get("tab") as ConfigurationTabId | null;
  const activeTab: ConfigurationTabId = (
    currentTabParam && configTabs.some((t) => t.id === currentTabParam)
      ? currentTabParam
      : defaultTab
  );

  const handleTabChange = (tabId: ConfigurationTabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const activeTabObj = configTabs.find((t) => t.id === activeTab) || configTabs[0];

  const breadcrumbs: BreadcrumbItem[] = React.useMemo(() => [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash" },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "cfg" },
    { label: activeTabObj.label, isLast: true },
  ], [activeTabObj, t]);

  return (
    <div className="w-full max-w-full space-y-4 pb-10 text-[12px] text-app-dark">
      {/* ── 1. Top Breadcrumb & Emerald Green Back Button ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/la/dashboard")}
            className="flex items-center gap-1 px-3 py-1 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <ChevronLeft size={13} /> {t("Back", "ተመለስ", "Deebi'i")}
          </button>
          <Breadcrumb items={breadcrumbs} />
        </div>
      </div>

      {/* ── 2. Thin Dark Navy Hero Banner with Dotted Matrix World Map ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-3.5 overflow-hidden">
        {/* Technical Grid Pattern */}
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Dotted Vector World Map Watermark SVG */}
        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[180px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cfg-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="cfg-world-map-mask">
              <g fill="#ffffff">
                <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
                <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
                <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
                <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
                <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
                <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
              </g>
            </mask>
          </defs>
          <rect width="1000" height="400" fill="url(#cfg-hex-dots)" mask="url(#cfg-world-map-mask)" />
          <g className="text-app-accent" fill="currentColor" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
          </g>
        </svg>

        <div className="relative z-10">
          <h1 className="text-[18px] font-black uppercase tracking-wider text-white">
            {t("System Configuration & Governance Rules", "የስርዓት ውቅር እና የአስተዳደር ደንቦች", "Qindaa'ina Sirnaa fi Seera Bulchiinsaa")}
          </h1>
          <p className="text-[11.5px] text-app-light mt-0.5">
            {t(
              "Manage administrative hierarchy rules, boundary markers, road classifications & property types",
              "የአስተዳደር ተዋረድ ደንቦችን፣ የድንበር መለያዎችን፣ የመንገድ ምደባዎችን እና የይዞታ ዓይነቶችን ያስተዳድሩ",
              "Seera wal-dhaansa bulchiinsaa, mallattoolee daangaa, ramaddii daandii fi gosa qabeenyaa bulchaa"
            )}
          </p>
        </div>
      </div>

      {/* ── 3. Exact Trapezoid Folder Tab Bar (Directly Under Hero Banner) ── */}
      <FolderTabs<ConfigurationTabId>
        tabs={configTabs}
        activeTab={activeTab}
        onChange={handleTabChange}
      />

      {/* ── Tab Content Container (High Density, Clean Sizing) ── */}
      <div className="w-full max-w-full bg-white pt-1">
        {activeTab === "level-rules" && (
          <TypeManager isOpen={true} onClose={() => {}} isStandalone={true} />
        )}

        {activeTab === "boundary-types" && (
          <BoundaryTypePage hideHeader={true} />
        )}

        {activeTab === "road-types" && (
          <RoadTypeManager hideHeader={true} />
        )}

        {activeTab === "property-types" && (
          <PropertyTypeManager hideHeader={true} />
        )}
      </div>
    </div>
  );
}
