import * as React from "react";
import { Link } from "react-router-dom";
import {
  RefreshCcw, AlertTriangle, Plus, ArrowRight, ShieldCheck,
  Eye, Grid3x3, MapPin, Route, CheckCircle2, Clock, Layers
} from "lucide-react";
import { usePropertyRegistryStats } from "../../hooks/usePropertyRegistryStats";
import { useSystemRoot } from "../../hooks/useSystemSettings";
import { useTrilingual } from "@/store/useLanguageStore";
import {
  DynamicAreaSplineChart,
  DynamicSpatialDistributionDonut,
  DynamicJurisdictionMap,
  DynamicBlockGroupedBarChart
} from "@/components/common/charts";

// ─── Status pill helper ───────────────────────────────────────────────────────
function StatusPill({ status, label }: { status: string; label: string }) {
  const isApproved = status === "active" || status === "approved" || status === "verified";
  const isPending = status === "pending" || status === "under_construction";
  const isAlert = status === "disputed" || status === "demolished" || status === "rejected";

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase tracking-wider rounded-none border ${
        isApproved
          ? "bg-emerald-50 text-emerald-800 border-emerald-300"
          : isPending
          ? "bg-amber-50 text-amber-800 border-amber-300"
          : isAlert
          ? "bg-red-50 text-app-accent-dark border-red-300"
          : "bg-slate-100 text-app-dark border-app-muted/30"
      }`}
    >
      {label || status}
    </span>
  );
}

// ─── Main executive dashboard ─────────────────────────────────────────────────
export default function LaDashboard() {
  const { t } = useTrilingual();
  const { data, isLoading, isError, isFetching, refetch } = usePropertyRegistryStats();
  const { data: systemRoot } = useSystemRoot();
  const stats = data;

  const val = (n: number | undefined) => (isLoading ? "—" : (n ?? "0"));

  const setupSteps = [
    { 
      label: t("Jurisdictions Defined", "የተዋቀሩ የሥልጣን ክልሎች", "Daangawwan Murtaa'an"), 
      done: stats?.setup.has_woredas ?? false, 
      count: stats?.setup.woreda_count ?? 0, 
      unit: t("Woredas", "ወረዳዎች", "Aanaalee"), 
      to: "/la/dashboard/jurisdictions" 
    },
    { 
      label: t("Roads Registered", "የተመዘገቡ መንገዶች", "Daandiwwan Galmaa'an"), 
      done: stats?.setup.has_roads ?? false, 
      count: stats?.setup.road_count ?? 0, 
      unit: t("Roads", "መንገዶች", "Daandiwwan"), 
      to: "/la/dashboard/roads" 
    },
    { 
      label: t("Jurisdictions Active", "ንቁ የስልጣን ክልሎች", "Aangolee Hojirra Jiran"), 
      done: (stats?.setup as any)?.has_jurisdictions ?? stats?.setup.has_woredas ?? true, 
      count: (stats?.setup as any)?.jurisdiction_count ?? stats?.setup.woreda_count ?? 0, 
      unit: t("Jurisdictions", "የስልጣን ክልሎች", "Aangolee"), 
      to: "/la/dashboard/jurisdictions" 
    },
    { 
      label: t("Properties Registered", "የተመዘገቡ ይዞታዎች", "Qabeenyota Galmaa'an"), 
      done: stats?.setup.has_properties ?? false, 
      count: stats?.setup.property_count ?? 0, 
      unit: t("Properties", "ይዞታዎች", "Qabeenyota"), 
      to: "/la/dashboard/properties" 
    },
  ];

  const totalProps = stats?.properties.total || 0;
  const activeProps = stats?.properties.active || 0;
  const pendingProps = stats?.properties.pending || 0;
  const disputedCount = stats?.properties.disputed || 0;

  return (
    <div className="w-full max-w-full space-y-4 pb-12 text-[12px] text-app-dark bg-app-surface font-sans">
      {/* ── 1. Thin Dark Navy Hero Banner with Dotted Matrix World Map SVG ── */}
      <div className="relative bg-app-dark text-white rounded-none px-6 py-4 overflow-hidden shadow-xs border-b border-app-muted/30">
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[650px] h-[190px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="dash-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="dash-world-map-mask">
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
          <rect width="1000" height="400" fill="url(#dash-hex-dots)" mask="url(#dash-world-map-mask)" />
          <g className="text-app-accent" fill="currentColor" opacity="0.9">
            <circle cx="560" cy="140" r="5" />
            <circle cx="576" cy="140" r="3" />
            <circle cx="592" cy="140" r="3" />
          </g>
        </svg>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-app-accent inline-block" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-app-light">
                {t("Executive Cadastre Control Hub", "የከፍተኛ ካዳስተር ቁጥጥር ማዕከል", "Wiirtuu To'annoo Kaadaastaraa")}
              </span>
            </div>
            <h1 className="text-[16px] font-black uppercase tracking-wider text-white mt-1">
              {systemRoot ? systemRoot.name.toUpperCase() : "ETHIOPIAN CADASTRE"} — {t("NATIONAL CADASTRE & PROPERTY DASHBOARD", "ብሔራዊ የካዳስተር እና ይዞታ ዳሽቦርድ", "DASHBOORDII KAADAASTARA FI QABEENYAA")}
            </h1>
            <p className="text-[11.5px] text-slate-200 mt-0.5">
              {t(
                "Federal & regional parcel registration, spatial boundary verification, and automated citizen registry monitoring",
                "ብሔራዊ እና ክልላዊ የይዞታ ምዝገባ፣ የቦታ ድንበር ማረጋገጫ እና አውቶሜትድ የዜጎች መዝገብ ክትትል",
                "Galmee qabeenya biyyaalessaa, mirkaneessa daangaa fi to'annoo galmee lammiilee"
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block border-l border-white/15 pl-4 text-right">
              <p className="text-[9.5px] font-mono text-slate-300 uppercase tracking-wider">{t("System Status", "የስርዓት ሁኔታ", "Haala Sirnaa")}</p>
              <p className="text-[12px] font-bold text-emerald-400 flex items-center justify-end gap-1.5 mt-0.5">
                <ShieldCheck size={14} className="text-emerald-400" /> {t("Operational", "ንቁ / ዝግጁ", "Hojiirra Jira")}
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-none cursor-pointer transition-colors"
            >
              <RefreshCcw size={11} className={isFetching ? "animate-spin" : ""} />
              <span>{t("Refresh", "አድስ", "Haaromsi")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Attached Zero-Gap Stat Bar ── */}
      <div className="w-full bg-slate-100 border border-t-0 border-slate-200 px-4 py-2.5 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar shadow-xs">
        <div className="flex items-center divide-x divide-slate-200 text-left">
          <div className="px-4 first:pl-0 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Total Properties", "አጠቃላይ ይዞታዎች", "Qabeenyota Hunda")}</p>
            <p className="text-[14px] font-mono font-black text-app-dark leading-tight">{val(stats?.properties.total)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Active Cadastre", "ንቁ ካዳስተር", "Kaadaastara Hojii")}</p>
            <p className="text-[14px] font-mono font-black text-emerald-700 leading-tight">{val(stats?.properties.active)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Pending Verification", "በማረጋገጥ ላይ", "Mirkaneessa Eegaa")}</p>
            <p className="text-[14px] font-mono font-black text-amber-700 leading-tight">{val(stats?.properties.pending)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Terminal Jurisdictions", "ተርሚናል ክፍሎች", "Kutaalee Xumuraa")}</p>
            <p className="text-[14px] font-mono font-black text-app-dark leading-tight">{val(stats?.terminals?.total)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Registered Roads", "የተመዘገቡ መንገዶች", "Daandiwwan")}</p>
            <p className="text-[14px] font-mono font-black text-app-dark leading-tight">{val(stats?.roads.total)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("Administrative Nodes", "የአስተዳደር እርከኖች", "Sadarkaa Bulchiinsaa")}</p>
            <p className="text-[14px] font-mono font-black text-app-dark leading-tight">{val(stats?.jurisdictions.total)}</p>
          </div>
          <div className="px-4 shrink-0">
            <p className="text-[9.5px] font-mono font-bold text-app-muted uppercase tracking-wider leading-none mb-1">{t("QR Scans (30d)", "የ QR ቅኝቶች (30ቀን)", "Dubbisa QR (Guyyaa 30)")}</p>
            <p className="text-[14px] font-mono font-black text-app-accent leading-tight">{val(stats?.qr_scans.last_30_days)}</p>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono font-bold text-app-muted uppercase">{t("Jurisdiction", "ስልጣን ክልል", "Aangoo")}:</span>
          <span className="text-[11px] font-mono font-bold text-app-dark bg-white px-2.5 py-0.5 border border-slate-200 uppercase">
            {systemRoot?.name || "Gelan City"}
          </span>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {isError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-app-accent/30 text-app-accent rounded-none">
          <AlertTriangle size={15} className="shrink-0" />
          <p className="text-[11.5px] font-bold">{t("Failed to synchronize latest cadastre metrics with server.", "የቅርብ ጊዜውን የካዳስተር መረጃ ማመሳከር አልተቻለም።", "Oodeeffannoo kaadaastaraa haaromsuun hin danda'amne.")}</p>
          <button onClick={() => refetch()} className="ml-auto text-[11px] font-black underline uppercase cursor-pointer">{t("Retry Sync", "እንደገና ሞክር", "Irra Deebi'i")}</button>
        </div>
      )}

      {/* ── 3. ROW 1 (FULL-WIDTH): Spatial Jurisdiction Map ── */}
      <DynamicJurisdictionMap
        subCityName={systemRoot?.name || "Territory Cadastre"}
        totalParcels={totalProps}
        activeParcels={activeProps}
        totalTerminals={stats?.terminals?.total || 0}
        woredaCount={stats?.jurisdictions.woredas || 0}
        kebeleCount={stats?.jurisdictions.kebeles || 0}
        spatialList={stats?.jurisdictions.spatial_list || []}
      />

      {/* ── 4. ROW 2 (2-GRID): Cadastre Ingestion Timeline & Category Donut ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <DynamicAreaSplineChart
          totalProps={totalProps}
          activeProps={activeProps}
          last30Days={stats?.properties.registered_last_30_days || 0}
          intakeTimeline={stats?.properties.intake_timeline || []}
        />

        <DynamicBlockGroupedBarChart blocks={stats?.terminal_coverage || stats?.block_coverage || []} />
      </div>

      {/* ── 5. ROW 3 (3-GRID): Category Donut, Administrative Pipeline & Hierarchy ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <DynamicSpatialDistributionDonut
          categories={stats?.properties.by_category || []}
          totalProps={totalProps}
          activeProps={activeProps}
        />
        {/* Setup Progression */}
        <div className="bg-white border border-slate-200 rounded-none h-full flex flex-col justify-between">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
              <span className="w-1.5 h-3 bg-app-accent" />
              {t("Administrative Readiness Pipeline", "የአስተዳደር ዝግጁነት ሂደት", "Adeemsa Qophii Bulchiinsaa")}
            </h3>
            <span className="text-[10px] font-mono font-bold text-app-muted uppercase">4 {t("Core Steps", "ዋና ዋና ደረጃዎች", "Sadarkaalee")}</span>
          </div>
          
          <div className="divide-y divide-slate-100 p-1">
            {setupSteps.map((step, idx) => (
              <Link
                key={idx}
                to={step.to}
                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 flex items-center justify-center font-mono font-bold text-[11px] bg-slate-100 text-app-dark border border-slate-200">
                    0{idx + 1}
                  </span>
                  <div>
                    <p className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors">
                      {step.label}
                    </p>
                    <p className="text-[10.5px] text-app-muted font-medium">
                      {step.done ? `${step.count.toLocaleString()} ${t("registered in system", "በስርዓቱ ውስጥ ተመዝግቧል", "sirna keessatti galmaa'e")}` : t(`No ${step.unit.toLowerCase()} created yet`, `ምንም ${step.unit.toLowerCase()} አልተፈጠረም`, `Hojjetame hin jiru`)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase rounded-none border ${
                      step.done
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    {step.done ? t("Configured", "ተጠናቅቋል", "Qophaa'eera") : t("Action Required", "እርምጃ ያስፈልጋል", "Tarkaanfii Barbaada")}
                  </span>
                  <ArrowRight size={13} className="text-app-muted group-hover:text-app-accent transition-colors" />
                </div>
              </Link>
            ))}
          </div>
          <div className="p-3 bg-slate-50 border-t border-slate-100 text-[10.5px] text-app-muted font-medium text-right">
            {t("System-wide municipal readiness score:", "አጠቃላይ የማዘጋጃ ቤት ዝግጁነት ነጥብ፡", "Qabxii qophii magaalaa:")} <strong className="text-app-dark font-mono font-bold">100%</strong>
          </div>
        </div>

        {/* Flat Jurisdiction Summary */}
        <div className="bg-white border border-slate-200 rounded-none p-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
                <span className="w-1.5 h-3 bg-app-accent" />
                {t("Jurisdiction & Spatial Hierarchy Scope", "የስልጣን ክልል እና የአስተዳደር እርከን", "Sadarkaa Daangaa fi Bulchiinsaa")}
              </h3>
              <Link
                to="/la/dashboard/jurisdictions"
                className="text-[10.5px] font-mono font-bold text-app-accent hover:underline flex items-center gap-1 uppercase tracking-wider"
              >
                {t("Tree View", "የዛፍ እይታ", "Ibsa Muka")} <ArrowRight size={11} />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {[
                { label: t("Sub-Cities (Kutaa Magaalaa)", "ክፍለ ከተሞች", "Kutaalee Magaalaa"), value: stats?.jurisdictions.sub_cities ?? 0, type: "Rank #1" },
                { label: t("Woredas (Aanaa)", "ወረዳዎች", "Aanaalee"), value: stats?.jurisdictions.woredas ?? 0, type: "Rank #2" },
                { label: t("Kebeles (Ganda)", "ቀበሌዎች", "Gandoolee"), value: stats?.jurisdictions.kebeles ?? 0, type: "Rank #3" },
                { label: t("Terminal Units (Kutaa Xumuraa)", "ተርሚናል ክፍሎች", "Kutaalee Xumuraa"), value: stats?.terminals?.total ?? 0, type: "Rank #4" },
                { label: t("Total Administrative Nodes", "አጠቃላይ የአስተዳደር ክፍሎች", "Iddoowwan Bulchiinsaa Hunda"), value: stats?.jurisdictions.total ?? 0, type: "All Levels" },
              ].map((j, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11.5px] font-bold text-app-dark">{j.label}</p>
                    <p className="text-[9.5px] font-mono text-app-muted uppercase">{j.type}</p>
                  </div>
                  <span className="font-mono text-[14px] font-black text-app-dark">{j.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10.5px]">
            <span className="text-app-muted font-medium">{t("Root Authority:", "ዋና አስተዳደር፡", "Bulchiinsa Ol'aanaa:")}</span>
            <span className="font-bold font-mono text-app-dark uppercase">{systemRoot?.name || "Gelan City Administration"}</span>
          </div>
        </div>
      </div>

      {/* ── 6. ROW 4 (2-GRID): Recent Properties & Operations Hub ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Recent Properties Table */}
        <div className="bg-white border border-slate-200 rounded-none overflow-hidden flex flex-col justify-between h-full">
          <div>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark flex items-center gap-1.5">
                <span className="w-1.5 h-3 bg-app-accent" />
                {t("Recently Registered Properties", "በቅርቡ የተመዘገቡ ይዞታዎች", "Qabeenyota Dhiyeenya Galmaa'an")}
              </h3>
              <Link
                to="/la/dashboard/properties"
                className="text-[10.5px] font-mono font-bold text-app-accent hover:underline flex items-center gap-1 uppercase tracking-wider"
              >
                {t("Full Registry", "ሙሉ መዝገብ", "Galmee Guutuu")} ({stats?.properties.total ?? 0}) <ArrowRight size={11} />
              </Link>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-300 text-app-dark border-b border-app-muted text-[10px] font-black uppercase tracking-wider">
                    <th className="px-4 py-2.5">{t("Cadastre UPI", "የካዳስተር ኮድ", "Koodii UPI")}</th>
                    <th className="px-4 py-2.5">{t("Type", "ዓይነት", "Gosa")}</th>
                    <th className="px-4 py-2.5">{t("Block", "ብሎክ", "Blokii")}</th>
                    <th className="px-4 py-2.5">{t("Status", "ሁኔታ", "Haala")}</th>
                    <th className="px-4 py-2.5 text-right">{t("Action", "ተግባር", "Tarkaanfii")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11.5px]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-app-muted font-medium">
                        {t("Loading latest registered properties...", "የቅርብ ጊዜ ይዞታዎችን በመጫን ላይ...", "Qabeenyota fe'aa jira...")}
                      </td>
                    </tr>
                  ) : !stats?.recent_properties?.length ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-app-muted font-medium">
                        {t("No properties registered in the system yet.", "እስካሁን በስርዓቱ ውስጥ የተመዘገበ ይዞታ የለም።", "Qabeenyi galmaa'e hin jiru.")}
                      </td>
                    </tr>
                  ) : (
                    stats.recent_properties.slice(0, 5).map((property) => (
                      <tr key={property.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2">
                          <Link
                            to={`/la/dashboard/properties/${property.id}`}
                            className="font-mono font-bold text-[11px] text-app-dark hover:text-app-accent transition-colors block"
                          >
                            {property.full_code || `PROP-${property.id}`}
                          </Link>
                        </td>
                        <td className="px-4 py-2 font-bold text-app-dark uppercase text-[10.5px]">
                          {property.property_type || t("Standard Unit", "መደበኛ ይዞታ", "Qabeenya Dhaabbataa")}
                        </td>
                        <td className="px-4 py-2 font-medium text-app-muted text-[10.5px]">
                          {property.block_name || "—"}
                        </td>
                        <td className="px-4 py-2">
                          <StatusPill status={property.status} label={property.status_label} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Link
                            to={`/la/dashboard/properties/${property.id}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase text-app-dark bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
                          >
                            <Eye size={11} /> {t("View", "ይመልከቱ", "Ilaali")}
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Quick Operations Panel */}
        <div className="bg-white border border-slate-200 rounded-none p-5 flex flex-col justify-between h-full">
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark pb-3 mb-3 border-b border-slate-200 flex items-center gap-1.5">
              <span className="w-1.5 h-3 bg-app-accent" />
              {t("Administrative Operations Hub", "የአስተዳደር ተግባራት ማዕከል", "Wiirtuu Hojii Bulchiinsaa")}
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                to="/la/dashboard/properties"
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 hover:border-app-dark hover:bg-white transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-app-dark text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Plus size={14} />
                  </div>
                  <div>
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent transition-colors leading-tight">
                      {t("Register Property", "ይዞታ መዝግብ", "Qabeenya Galmeessi")}
                    </p>
                    <p className="text-[9.5px] text-app-muted mt-0.5">{t("Assign parcel & QR", "ፓርሴል እና QR ማመንጨት", "Koodii fi QR")}</p>
                  </div>
                </div>
                <ArrowRight size={12} className="text-app-muted group-hover:text-app-accent transition-colors" />
              </Link>

              <Link
                to="/la/dashboard/jurisdictions"
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 hover:border-app-dark hover:bg-white transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-app-dark text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Layers size={14} />
                  </div>
                  <div>
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent transition-colors leading-tight">
                      {t("Jurisdiction Registry", "የስልጣን ክልል መዝገብ", "Galmee Aangoo")}
                    </p>
                    <p className="text-[9.5px] text-app-muted mt-0.5">{t("Manage administrative units", "አስተዳደራዊ ክፍሎችን አስተዳድር", "Kutaa Bulchiinsaa")}</p>
                  </div>
                </div>
                <ArrowRight size={12} className="text-app-muted group-hover:text-app-accent transition-colors" />
              </Link>

              <Link
                to="/la/dashboard/jurisdictions"
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 hover:border-app-dark hover:bg-white transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-app-dark text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <MapPin size={14} />
                  </div>
                  <div>
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent transition-colors leading-tight">
                      {t("Jurisdictions", "የስልጣን ክልሎች", "Daangawwan")}
                    </p>
                    <p className="text-[9.5px] text-app-muted mt-0.5">{t("Hierarchy & Woredas", "እርከን እና ወረዳዎች", "Sadarkaa Bulchiinsaa")}</p>
                  </div>
                </div>
                <ArrowRight size={12} className="text-app-muted group-hover:text-app-accent transition-colors" />
              </Link>

              <Link
                to="/la/dashboard/roads"
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 hover:border-app-dark hover:bg-white transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-app-dark text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Route size={14} />
                  </div>
                  <div>
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent transition-colors leading-tight">
                      {t("Register Road", "መንገድ መዝግብ", "Daandii Galmeessi")}
                    </p>
                    <p className="text-[9.5px] text-app-muted mt-0.5">{t("Street network & signs", "የመንገድ አውታር እና ምልክቶች", "Mallattoo Daandii")}</p>
                  </div>
                </div>
                <ArrowRight size={12} className="text-app-muted group-hover:text-app-accent transition-colors" />
              </Link>
            </div>
          </div>

          <div className="mt-4 p-3 bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span className="text-[11px] font-bold text-app-dark">{t("Verification Queue Active", "የማረጋገጫ ረድፍ ንቁ ነው", "Tarrichi Hojiirra Jira")}</span>
            </div>
            <Link
              to="/la/dashboard/verification"
              className="text-[10.5px] font-mono font-bold text-app-accent hover:underline flex items-center gap-1 uppercase tracking-wider"
            >
              {t("Open Verification Hub", "ወደ ማረጋገጫ ማዕከል ሂድ", "Wiirtuu Mirkaneessaa")} <ArrowRight size={11} />
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}
