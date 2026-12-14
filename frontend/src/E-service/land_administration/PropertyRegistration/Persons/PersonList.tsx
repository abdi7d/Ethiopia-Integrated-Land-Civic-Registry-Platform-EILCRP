import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, User, Phone, ShieldCheck, MapPin, ChevronRight,
  Filter, Flag, Mail, Briefcase, Building2, Fingerprint,
  Home, Eye, IdCard, LayoutGrid, List, RefreshCw, Globe,
} from 'lucide-react';
import { usePersons } from '../../../../hooks/useResidents';
import { Breadcrumb } from '@/components/common/Breadcrumb';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import OdaaLoader from '@/components/common/OdaaLoader';
import { useTrilingual } from '@/store/useLanguageStore';

function WorldMapBackgroundSVG() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[700px] h-[220px] opacity-45 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="plist-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>
        </defs>
        <path
          d="M 150,80 Q 200,60 260,75 T 380,120 T 450,180 T 400,280 T 280,340 T 160,260 Z
             M 550,60 Q 650,40 750,80 T 880,140 T 920,240 T 820,320 T 680,300 T 580,200 Z"
          fill="url(#plist-hex-dots)"
        />
      </svg>
    </>
  );
}

// ── Robust Citizen Avatar with safe URL resolution and fallback ─────────────
function CitizenAvatar({ url, name, size = "md" }: { url?: string | null; name?: string; size?: "sm" | "md" | "lg" }) {
  const [imgError, setImgError] = useState(false);
  const sizeClasses = size === "lg" ? "w-16 h-20" : size === "sm" ? "w-8 h-8" : "w-10 h-11";

  const resolvedUrl = useMemo(() => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `http://127.0.0.1:8000${url.startsWith("/") ? "" : "/"}${url}`;
  }, [url]);

  if (!resolvedUrl || imgError) {
    return (
      <div className={`${sizeClasses} bg-slate-100 border border-slate-300 shrink-0 flex items-center justify-center text-app-muted rounded-none`}>
        <User size={size === "lg" ? 28 : size === "sm" ? 14 : 18} />
      </div>
    );
  }

  return (
    <div className={`${sizeClasses} bg-slate-100 border border-slate-300 shrink-0 overflow-hidden rounded-none`}>
      <img
        src={resolvedUrl}
        alt={name || "Citizen"}
        className="w-full h-full object-cover object-top"
        onError={() => setImgError(true)}
      />
    </div>
  );
}

export default function PersonList() {
  const navigate = useNavigate();
  const { t } = useTrilingual();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterVerification, setFilterVerification] = useState('');
  const [filterResidency, setFilterResidency] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const { data: response, isLoading, refetch } = usePersons({ search, person_type: filterType });
  const rawPersons = response?.data ?? (Array.isArray(response) ? response : []);

  const filteredPersons = useMemo(() => {
    return rawPersons.filter((p: any) => {
      if (filterVerification && p.verification_level !== filterVerification) return false;
      const isCommuter = p.is_commuter || p.residency_category === 'commuter';
      if (filterResidency === 'commuter' && !isCommuter) return false;
      if (filterResidency === 'resident' && isCommuter) return false;
      return true;
    });
  }, [rawPersons, filterVerification, filterResidency]);

  const verifiedCount = useMemo(() => {
    return rawPersons.filter((p: any) => p.verification_level === 'government_verified' || p.status === 'active').length;
  }, [rawPersons]);

  const flaggedCount = useMemo(() => {
    return rawPersons.filter((p: any) => p.is_flagged).length;
  }, [rawPersons]);

  const columns: ColumnDef<any>[] = [
    {
      id: 'citizen',
      header: t('Citizen Name & Avatar', 'የዜጋው ስም', 'Maqaa Namichaa'),
      cell: (p: any) => {
        return (
          <div className="flex items-center gap-3 py-1 text-left">
            <CitizenAvatar url={p.photo_url} name={p.full_name} size="md" />
            <div className="min-w-0">
              <p className="font-black text-app-dark text-[12.5px] uppercase tracking-tight truncate group-hover:text-app-accent transition-colors">
                {p.first_name} {p.middle_name} {p.last_name}
              </p>
              <p className="text-[10.5px] font-mono text-app-muted truncate">
                FIN: {p.fayda_fin || 'PENDING'}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      id: 'classification',
      header: t('Role / Residency', 'ሚና / ነዋሪነት', 'Gahee / Jiraattummaa'),
      cell: (p: any) => {
        const isCommuter = p.is_commuter || p.residency_category === 'commuter';
        const role = p.person_type ? p.person_type.replace(/_/g, ' ') : t('Property Owner', 'ባለይዞታ', 'Abbaa Qabeenyaa');
        return (
          <div className="space-y-0.5 text-left">
            <span className="font-bold text-[11px] text-app-accent uppercase block">
              {role}
            </span>
            {isCommuter ? (
              <span className="text-[9.5px] font-mono text-sky-700 font-bold uppercase block">
                COMMUTER (Non-Local)
              </span>
            ) : (
              <span className="text-[9.5px] font-mono text-emerald-700 font-bold uppercase block">
                LOCAL RESIDENT
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: 'phone',
      header: t('Phone / Contact', 'ስልክ', 'Lakk Bilbilaa'),
      cell: (p: any) => (
        <span className="font-mono text-[11.5px] text-app-dark">
          {p.phone || '—'}
        </span>
      ),
    },
    {
      id: 'kebele_id',
      header: t('Digital / Kebele ID', 'መታወቂያ ቁጥር', 'Lakk Eenyummaa'),
      cell: (p: any) => {
        const isCommuter = p.is_commuter || p.residency_category === 'commuter';
        if (isCommuter) {
          return (
            <span className="font-mono font-black text-[10.5px] text-sky-800 uppercase tracking-wide">
              COMMUTER · {p.commuter_origin_city || "External"}
            </span>
          );
        }
        const realDigitalId = p.digital_resident_id
          || p.digital_identity?.resident_id_number
          || p.digitalIdentity?.resident_id_number
          || p.resident_id_number
          || p.kebele_id_number;

        if (realDigitalId) {
          return (
            <span className="font-mono text-[11px] font-bold text-app-dark">
              {realDigitalId}
            </span>
          );
        }

        return (
          <span className="font-mono font-bold text-[10px] text-amber-700 uppercase tracking-wide">
            {t("Pending ID", "በመጠባበቅ ላይ", "Eeggamaa")}
          </span>
        );
      },
    },
    {
      id: 'verification',
      header: t('Verification Level', 'የማረጋገጫ ደረጃ', 'Sadarkaa Mirkaneessaa'),
      cell: (p: any) => {
        const lvl = p.verification_level || 'government_verified';
        return (
          <span className={`text-[10.5px] font-mono font-black uppercase ${
            lvl === 'government_verified'
              ? 'text-app-success'
              : 'text-amber-700'
          }`}>
            {lvl === 'government_verified' ? '● ' : '○ '}{lvl.replace(/_/g, ' ')}
          </span>
        );
      },
    },
    {
      id: 'status',
      header: t('Status', 'ሁኔታ', 'Haala'),
      cell: (p: any) => {
        const isFlagged = p.is_flagged;
        if (isFlagged) {
          return (
            <span className="text-rose-600 text-[10.5px] font-mono font-black uppercase flex items-center gap-1">
              <Flag size={11} /> FLAGGED
            </span>
          );
        }
        return (
          <span className="text-app-success font-mono text-[10.5px] font-black uppercase">
            ● {p.status?.toUpperCase() || 'ACTIVE'}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: t('Action', 'ተግባር', 'Gochoota'),
      cell: (p: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/la/dashboard/persons/${p.id}`);
          }}
          className="px-3 py-1 bg-app-dark hover:bg-black text-white text-[10.5px] font-black uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
        >
          {t('View Portfolio', 'መዝገብ ተመልከት', 'Doosiyee')} →
        </button>
      ),
    },
  ];

  return (
    <div className="w-full max-w-full space-y-0 pb-12">
      {/* ── 1. BREADCRUMB ── */}
      <Breadcrumb
        items={[
          { label: t("System Root", "ዋና ገጽ", "Sirna"), onClick: () => navigate("/la/dashboard") },
          { label: t("Central Person Registry", "ማዕከላዊ የዜጎች መዝገብ", "Galmee Namootaa"), isLast: true },
        ]}
        onBack={() => navigate("/la/dashboard")}
        actionButton={
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
          >
            <RefreshCw size={12} className={isLoading ? "animate-spin" : ""} />
            {t("Refresh Records", "አድስ", "Haaromsi")}
          </button>
        }
      />

      {/* ── 2. HERO BANNER ── */}
      <div className="w-full bg-app-dark text-white relative overflow-hidden px-6 py-6 border-b border-app-dark/80">
        <WorldMapBackgroundSVG />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-app-light font-mono">
                {t("CENTRAL CITIZEN DOSSIER", "ማዕከላዊ የዜጎች መረጃ ቋት", "DOOSIYEE WALIIGALAA")}
              </span>
              <span className="text-white/30">•</span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">
                {t("GELAN SUB-CITY", "ገላን ክ/ከተማ", "M/K/GALAN")}
              </span>
            </div>

            <h1 className="text-[24px] md:text-[28px] font-black uppercase tracking-tight text-white">
              {t("Central Person Registry & Asset Portfolios", "ማዕከላዊ የዜጎች መዝገብ እና የይዞታ ማህደር", "Galmee Namootaa fi Doosiyee Qabeenyaa")}
            </h1>

            <p className="text-[12px] text-white/70 font-medium max-w-2xl">
              {t(
                "Sovereign identity records, biometrics, Fayda FIN profiles, multi-property ownerships, and municipal digital credentials.",
                "የዜጎች ይፋዊ መለያዎች፣ ባዮሜትሪክስ፣ የፋይዳ ፕሮፋይል፣ የብዙ ይዞታዎች ባለቤትነት እና የማዘጋጃ ቤት ዲጂታል ምስክር ወረቀቶች።",
                "Galmee eenyummaa lammummaa, baayomeetiriiksii, FIN Faydaa, qabeenya adda addaa fi waraqaa ragaa dijitaalaa bulchiinsa magaalaa."
              )}
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. ATTACHED ZERO-GAP LIGHT GRAY STAT BAR ── */}
      <div className="w-full bg-slate-100 text-app-dark px-6 py-1.5 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-slate-200">
        <div className="pr-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("TOTAL REGISTERED PERSONS", "ጠቅላላ የተመዘገቡ ዜጎች", "WALIIGALA NAMOOTAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-dark font-mono">
            {rawPersons.length.toLocaleString()} {t("Citizens", "ዜጎች", "Lammilee")}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("GOVERNMENT VERIFIED", "በመንግስት የተረጋገጠ", "MOOTUMMAAN MIRKANAA'E")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-success font-mono">
            {verifiedCount.toLocaleString()} {t("Verified", "የተረጋገጡ", "Mirkanaa'e")}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("FLAGGED FOR REVIEW", "ለግምገማ የተለዩ", "QORANNOO")}
          </p>
          <p className="text-[13px] font-black leading-tight text-rose-600 font-mono">
            {flaggedCount} {t("Records", "መዝገቦች", "Galmee")}
          </p>
        </div>
      </div>

      {/* ── 4. BORDERLESS FILTER TOOLBAR & VIEW CONTROLS (ZERO CONTAINER BORDER) ── */}
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap flex-1 min-w-[280px]">
            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" size={14} />
              <input
                type="text"
                placeholder={t("Search by citizen name, phone, FIN, or ID...", "በስም፣ ስልክ፣ ፋይዳ ወይም መታወቂያ ይፈልጉ...", "Maqaa, bilbila, FIN barbaadi...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 text-xs font-medium text-app-dark focus:outline-none focus:border-app-accent rounded-none shadow-xs"
              />
            </div>

            {/* Type Filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 text-xs font-bold text-app-dark focus:outline-none focus:border-app-accent rounded-none shadow-xs"
            >
              <option value="">{t("All Roles / Types", "ሁሉም ሚናዎች", "Gahee Hunda")}</option>
              <option value="property_owner">{t("Property Owners", "የይዞታ ባለቤቶች", "Abbootii Qabeenyaa")}</option>
              <option value="family_member">{t("Family Members", "የቤተሰብ አባላት", "Miseensa Maatii")}</option>
              <option value="tenant">{t("Tenants", "ተከራዮች", "Kireessitoota")}</option>
              <option value="relative">{t("Relatives", "ዘመዶች", "Firoota")}</option>
              <option value="staff">{t("Staff & Commercial", "ሰራተኞች", "Hojjettoota")}</option>
            </select>

            {/* Verification Level Filter */}
            <select
              value={filterVerification}
              onChange={(e) => setFilterVerification(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 text-xs font-bold text-app-dark focus:outline-none focus:border-app-accent rounded-none shadow-xs"
            >
              <option value="">{t("All Verification Levels", "ሁሉም ደረጃዎች", "Sadarkaa Hunda")}</option>
              <option value="government_verified">{t("Government Verified", "በመንግስት የተረጋገጠ", "Mootummaan Mirkanaa'e")}</option>
              <option value="document_verified">{t("Document Verified", "በሰነድ የተረጋገጠ", "Sanadaan Mirkanaa'e")}</option>
              <option value="unverified">{t("Unverified", "ያልተረጋገጠ", "Hin Mirkannoofne")}</option>
            </select>

            {/* Residency / Commuter Filter */}
            <select
              value={filterResidency}
              onChange={(e) => setFilterResidency(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 text-xs font-bold text-app-dark focus:outline-none focus:border-app-accent rounded-none shadow-xs cursor-pointer"
            >
              <option value="">{t("All Residency Classes", "ሁሉም የነዋሪነት ክፍሎች", "Kutaa Jiraattummaa Hunda")}</option>
              <option value="resident">{t("Local Municipal Residents", "የአካባቢው ነዋሪዎች", "Jiraattota Magaalaa")}</option>
              <option value="commuter">{t("External Commuters & Diaspora", "ከውጭ የሚመጡ ተመላላሾች", "Imaltoota Alaa")}</option>
            </select>

            {(search || filterType || filterVerification || filterResidency) && (
              <button
                onClick={() => { setSearch(''); setFilterType(''); setFilterVerification(''); setFilterResidency(''); }}
                className="text-xs text-app-accent hover:underline font-bold uppercase tracking-wider cursor-pointer"
              >
                {t("Clear Filters", "አጽዳ", "Haqi")}
              </button>
            )}
          </div>

          {/* View Toggle (Table / Grid) */}
          <div className="flex items-center border border-slate-300 shrink-0 shadow-xs">
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 transition-colors cursor-pointer ${viewMode === 'table' ? 'bg-app-dark text-white' : 'bg-white text-app-muted hover:bg-slate-100'}`}
              title="Table View"
            >
              <List size={15} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-app-dark text-white' : 'bg-white text-app-muted hover:bg-slate-100'}`}
              title="Grid Card View"
            >
              <LayoutGrid size={15} />
            </button>
          </div>
        </div>

        {/* ── 5. DATA VIEW / GEDA TREE LOADER ── */}
        {isLoading ? (
          <div className="py-16 bg-white border border-slate-200 flex items-center justify-center">
            <OdaaLoader size="md" message={t("Loading Citizen Registry...", "የዜጎች መዝገብ በመጫን ላይ...", "Galmee Namootaa Fidaa Jira...")} />
          </div>
        ) : viewMode === 'table' ? (
          <div className="bg-white border border-slate-200 rounded-none shadow-xs overflow-hidden">
            <DataTable
              columns={columns}
              data={filteredPersons}
              getRowId={(row: any) => row.id}
              isLoading={false}
              onRowClick={(row: any) => navigate(`/la/dashboard/persons/${row.id}`)}
              perPage={15}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPersons.map((p: any) => (
              <div
                key={p.id}
                onClick={() => navigate(`/la/dashboard/persons/${p.id}`)}
                className="bg-white border-2 border-slate-200 hover:border-app-accent transition-all p-4 space-y-3 rounded-none cursor-pointer group shadow-xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <CitizenAvatar url={p.photo_url} name={p.full_name} size="lg" />
                    <div className="text-right">
                      <span className="font-mono text-[10px] font-bold text-app-dark block">
                        #{p.id}
                      </span>
                      <span className={`text-[10px] font-mono font-bold uppercase block mt-1 ${
                        p.verification_level === 'government_verified' ? 'text-app-success' : 'text-amber-700'
                      }`}>
                        {p.verification_level === 'government_verified' ? '● VERIFIED' : '○ PENDING'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-black text-app-dark text-[13.5px] uppercase tracking-tight group-hover:text-app-accent transition-colors truncate">
                      {p.first_name} {p.middle_name} {p.last_name}
                    </h3>
                    <p className="text-[10px] font-bold text-app-accent uppercase">
                      {p.person_type ? p.person_type.replace(/_/g, ' ') : "Property Owner"}
                    </p>
                    <p className="text-[10px] font-mono text-app-muted">
                      FIN: {p.fayda_fin || "PENDING"}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-2 space-y-1 text-[11px] text-app-dark">
                    <p className="flex items-center gap-1.5 font-mono text-[10.5px]">
                      <Phone size={11} className="text-app-muted" />
                      {p.phone || "—"}
                    </p>
                    <p className="flex items-center gap-1.5 font-mono text-[10.5px] truncate">
                      <ShieldCheck size={11} className="text-app-muted" />
                      ID: {p.kebele_id_number || p.resident_id_number || `ET-RS-${p.id}`}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px]">
                  <span className="font-mono text-app-success font-bold">
                    {p.verification_level ? p.verification_level.replace(/_/g, ' ').toUpperCase() : "VERIFIED"}
                  </span>
                  <span className="font-black text-app-dark group-hover:text-app-accent flex items-center gap-0.5 uppercase text-[10px]">
                    Portfolio →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
