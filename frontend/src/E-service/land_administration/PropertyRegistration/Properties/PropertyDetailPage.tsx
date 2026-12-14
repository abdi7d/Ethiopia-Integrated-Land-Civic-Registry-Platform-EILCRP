import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  QrCode, MapPin, Copy, ShieldCheck, FileText, ChevronLeft, UserCheck, Pencil, Building2, Home, AlertCircle, RefreshCcw, Download, CheckCircle2, Upload, Eye, X, Key, Printer, Calendar, Layers, Activity, Lock, ShieldAlert, Loader2, Boxes,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  useProperty, useTransitionPropertyStatus, useRegeneratePropertyQr, usePropertyUnits,
  usePropertyOwnerships, usePropertyResidents,
} from "../../../../hooks/useProperties";
import { useProperty360 } from "@/hooks/useProperty360";
import type { Property, PropertyUnit, PropertyStatus } from "../../../../api/properties";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import OdaaLoader from "@/components/common/OdaaLoader";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import PropertyCertificatePdfModal from "@/components/common/PropertyCertificatePdfModal";
import FolderTabs, { type FolderTabItem } from "@/components/common/FolderTabs";
import PropertyQrModal from "../../Registry/PropertyQrModal";
import { useTrilingual } from "@/store/useLanguageStore";


function TypewriterText({ text, speed = 25 }: { text: string; speed?: number }) {
  const [displayedText, setDisplayedText] = React.useState("");

  React.useEffect(() => {
    setDisplayedText("");
    let i = 0;
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayedText(text.substring(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <span>
      {displayedText}
      <span className="inline-block w-1.5 h-3.5 bg-app-accent ml-1 animate-pulse" />
    </span>
  );
}

function CadastreFieldRow({
  label,
  value,
  icon: Icon,
  isMono = false,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ElementType;
  isMono?: boolean;
}) {
  return (
    <div className="py-2 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-48 sm:w-56 shrink-0 text-[10.5px] text-app-muted font-bold flex items-center gap-1.5 uppercase tracking-wider text-left">
        {Icon && <Icon size={12} className="text-app-dark" />}
        {label}
      </span>
      <span
        className={`flex-1 text-[11.5px] font-black text-app-dark text-left break-words ${
          isMono ? "font-mono" : ""
        }`}
      >
        {value}
      </span>
  </div>
  );
}

function WorldMapBackgroundSVG() {
  return (
    <>
      {/* Technical Grid Background Pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Dotted Matrix Vector World Map Watermark (Matching Property List Page) */}
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[700px] h-[220px] opacity-45 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Hexagonal Dotted Matrix Pattern */}
          <pattern id="detail-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>

          {/* World Map Mask from Precise Continent Geometries */}
          <mask id="detail-world-map-mask">
            <g fill="#ffffff">
              {/* North America */}
              <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
              {/* Central & South America */}
              <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
              {/* Europe */}
              <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
              {/* Africa */}
              <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
              {/* Asia */}
              <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
              {/* Australia / Oceania */}
              <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
            </g>
          </mask>
        </defs>

        {/* Dotted World Map Base */}
        <rect width="1000" height="400" fill="url(#detail-hex-dots)" mask="url(#detail-world-map-mask)" />

        {/* Subtle Spatial Coordinate Target Accents */}
        <circle cx="530" cy="220" r="6" stroke="#C1121F" strokeWidth="2" fill="none" opacity="0.85" />
        <circle cx="530" cy="220" r="1.5" fill="#C1121F" opacity="0.9" />
      </svg>
    </>
  );
}

export default function PropertyDetailPage() {
  const { t } = useTrilingual();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const propertyId = id ? Number(id) : undefined;

  const { data: rawProp, isLoading, isError, refetch } = useProperty(propertyId);
  const { data: units = [] } = usePropertyUnits(propertyId);
  const { data: p360 } = useProperty360(propertyId);
  // Only load heavy ownerships/residents when on ownership tab to prevent PHP CLI thread starvation on initial page load
  const [activeTab, setActiveTab] = React.useState<"overview" | "units" | "ownership">("overview");
  const { data: ownershipsData = [] } = usePropertyOwnerships(activeTab === "ownership" ? propertyId : undefined);
  const { data: residentsData = [] } = usePropertyResidents(activeTab === "ownership" ? propertyId : undefined);
  const regenerateQrMut = useRegeneratePropertyQr();

  const [isPdfOpen, setIsPdfOpen] = React.useState(false);
  const [qrModalOpen, setQrModalOpen] = React.useState(false);

  const p: Property | undefined = React.useMemo(() => {
    if (!rawProp) return undefined;
    return (rawProp as any).data ?? rawProp;
  }, [rawProp]);

  const isActivated = React.useMemo(() => {
    return p?.status === "active";
  }, [p?.status]);

  // Format jurisdiction & property display code
  const terminalCode = React.useMemo(() => {
    if (!p) return "";
    return p.jurisdiction_snapshot?.jurisdiction_code_at_registration || (p as any)?.terminal_code || "";
  }, [p]);

  const houseNumFormatted = React.useMemo(() => {
    if (!p) return "—";
    return p.house_number || p.property_number_formatted || (p.property_number ? String(p.property_number).padStart(6, '0') : (p.id ? String(p.id).padStart(6, '0') : "—"));
  }, [p]);

  const blockHouseCode = React.useMemo(() => {
    if (!p) return "—";
    return p.full_code || (terminalCode ? `${terminalCode}-${houseNumFormatted}` : `PROP-${p.id}`);
  }, [p, terminalCode, houseNumFormatted]);

  // Full Portal Username
  const portalUsername = React.useMemo(() => {
    if (!p) return "—";
    if ((p as any).portal_username) return (p as any).portal_username;
    if (p.full_code) return p.full_code;
    return "—";
  }, [p]);

  const catName = p?.property_type?.category_name || p?.property_type?.category?.name || p?.category?.name || t("Residential", "መኖሪያ", "Jireenyaa");
  const typeName = p?.property_type?.name || t("Single House", "ነጠላ ቤት", "Mana Tokko");
  const jurisdictionName = p?.jurisdiction_snapshot?.parent_name_at_registration || p?.jurisdiction_snapshot?.jurisdiction_name_at_registration || p?.woreda?.name || p?.kebele?.name || "Gelan Sub-city";

  // Comprehensive Registered Stakeholders List Resolver
  const stakeholdersList = React.useMemo(() => {
    const list: Array<{
      id: number | string;
      person_id?: number | string;
      name: string;
      role: string;
      phone?: string;
      fayda_fin?: string;
      share_pct?: number;
      title_deed?: string;
      land_holding_cert?: string;
      acquisition_method?: string;
      status?: string;
      source: string;
    }> = [];

    // 1. Primary Member from p360
    if (p360?.primary_member?.person) {
      const pPerson = p360.primary_member.person;
      list.push({
        id: `p360-pri-${pPerson.id}`,
        person_id: pPerson.id,
        name: pPerson.full_name,
        role: p360.primary_member.membership_type || "Primary Owner / Head",
        phone: pPerson.phone || undefined,
        fayda_fin: pPerson.fayda_fin || undefined,
        share_pct: 100,
        title_deed: (p as any)?.title_deed_number || (p as any)?.title_deed_no,
        land_holding_cert: (p as any)?.land_holding_certificate_number,
        status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
        source: "360 Profile",
      });
    }

    // 2. Ownerships from p360
    if (Array.isArray(p360?.ownerships)) {
      p360.ownerships.forEach((o) => {
        if (o.person?.full_name) {
          const exists = list.some((item) => item.name === o.person!.full_name);
          if (!exists) {
            list.push({
              id: `p360-own-${o.id}`,
              person_id: o.person.id,
              name: o.person.full_name,
              role: o.ownership_type || "Title Deed Owner",
              phone: o.person.phone || undefined,
              fayda_fin: o.person.fayda_fin || undefined,
              share_pct: o.ownership_share || 100,
              title_deed: o.title_deed || (p as any)?.title_deed_number,
              land_holding_cert: (p as any)?.land_holding_certificate_number,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Ownership Record",
            });
          }
        }
      });
    }

    // 3. Active members from p360
    if (Array.isArray(p360?.active_members)) {
      p360.active_members.forEach((m) => {
        if (m.person?.full_name) {
          const exists = list.some((item) => item.name === m.person!.full_name);
          if (!exists) {
            list.push({
              id: `p360-mem-${m.id}`,
              person_id: m.person.id,
              name: m.person.full_name,
              role: m.membership_type || "Registered Resident",
              phone: m.person.phone || undefined,
              fayda_fin: m.person.fayda_fin || undefined,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Resident Registry",
            });
          }
        }
      });
    }

    // 4. Ownerships from ownershipsData API
    if (Array.isArray(ownershipsData)) {
      (ownershipsData as any[]).forEach((ow) => {
        const personName = ow.person?.full_name || ow.owner_name || ow.full_name;
        if (personName && personName.trim()) {
          const exists = list.some((item) => item.name === personName.trim());
          if (!exists) {
            list.push({
              id: `own-api-${ow.id}`,
              person_id: ow.person?.id || ow.person_id,
              name: personName.trim(),
              role: ow.ownership_type || "Property Owner",
              phone: ow.person?.phone || ow.phone || undefined,
              fayda_fin: ow.person?.fayda_fin || ow.fayda_fin || undefined,
              share_pct: ow.ownership_share_pct || ow.ownership_share || 100,
              title_deed: ow.title_deed_number || ow.title_deed || (p as any)?.title_deed_number,
              land_holding_cert: ow.land_holding_certificate_number || (p as any)?.land_holding_certificate_number,
              acquisition_method: ow.acquisition_method,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Ownership API",
            });
          }
        }
      });
    }

    // 5. Residents from residentsData API
    if (Array.isArray(residentsData)) {
      (residentsData as any[]).forEach((res) => {
        const personName = res.person?.full_name || res.full_name || (res.first_name ? `${res.first_name} ${res.last_name || ''}`.trim() : null);
        if (personName && personName.trim()) {
          const exists = list.some((item) => item.name === personName.trim());
          if (!exists) {
            list.push({
              id: `res-api-${res.id}`,
              name: personName.trim(),
              role: res.relationship || res.resident_type || "Registered Resident",
              phone: res.person?.phone || res.phone || undefined,
              fayda_fin: res.person?.fayda_fin || res.fayda_fin || undefined,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Resident API",
            });
          }
        }
      });
    }

    // 6. Direct relations on p
    if (p) {
      const o = p as any;
      if (o.primary_owner) {
        const po = o.primary_owner;
        const fn = po.full_name || [po.first_name, po.middle_name, po.last_name].filter(Boolean).join(" ");
        if (fn && fn.trim()) {
          const exists = list.some((item) => item.name === fn.trim());
          if (!exists) {
            list.push({
              id: `p-pri-${po.id || 1}`,
              name: fn.trim(),
              role: "Primary Registered Owner",
              phone: po.phone || undefined,
              fayda_fin: po.fayda_fin || undefined,
              share_pct: 100,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Property Entity",
            });
          }
        }
      }

      if (Array.isArray(o.owners)) {
        o.owners.forEach((ow: any) => {
          const fn = ow.full_name || (ow.first_name ? `${ow.first_name} ${ow.last_name || ''}`.trim() : ow.name);
          if (fn && fn.trim()) {
            const exists = list.some((item) => item.name === fn.trim());
            if (!exists) {
              list.push({
                id: `p-own-${ow.id || Math.random()}`,
                name: fn.trim(),
                role: "Title Owner",
                phone: ow.phone || undefined,
                fayda_fin: ow.fayda_fin || undefined,
                share_pct: ow.share || 100,
                status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
                source: "Property Entity",
              });
            }
          }
        });
      }

      if (o.owner_name && o.owner_name.trim()) {
        const fn = o.owner_name.trim();
        const exists = list.some((item) => item.name === fn);
        if (!exists) {
          list.push({
            id: "p-owner-name",
            name: fn,
            role: "Registered Property Owner",
            share_pct: 100,
            status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
            source: "Cadastre Record",
          });
        }
      }

      if (o.dynamic_data && typeof o.dynamic_data === "object") {
        const dd = o.dynamic_data;
        const dynamicOwner = dd.registered_owner || dd.owner_name || dd.owner_full_name || dd.full_name || dd.primary_owner || dd.applicant_name || dd.resident_name;
        if (dynamicOwner && String(dynamicOwner).trim()) {
          const fn = String(dynamicOwner).trim();
          const exists = list.some((item) => item.name.toLowerCase() === fn.toLowerCase());
          if (!exists) {
            list.push({
              id: "p-dynamic-owner",
              name: fn,
              role: "Declared Property Owner",
              share_pct: 100,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Dynamic Form Data",
            });
          }
        }
      }

      // 7. Draft Owners from p.draft_owners / p.draftOwners (Step 1 Property Registration)
      const draftList = Array.isArray(o.draft_owners) ? o.draft_owners : (Array.isArray(o.draftOwners) ? o.draftOwners : []);
      draftList.forEach((d: any, idx: number) => {
        const dData = d.owner_data || d;
        const fn = [dData.first_name, dData.middle_name, dData.last_name].filter(Boolean).join(" ").trim() || dData.full_name || dData.name;
        if (fn) {
          const exists = list.some((item) => item.name.toLowerCase() === fn.toLowerCase());
          if (!exists) {
            list.push({
              id: d.id ? `draft-own-${d.id}` : `draft-${idx}`,
              name: fn,
              role: dData.residency_scenario === 'intra_city_resident'
                ? "Secondary In-City Owner"
                : (dData.ownership_type ? `${String(dData.ownership_type).toUpperCase()} Owner` : "Registered Stakeholder"),
              phone: dData.phone || undefined,
              fayda_fin: dData.fayda_fin || undefined,
              share_pct: dData.ownership_share ? Number(dData.ownership_share) : 100,
              title_deed: dData.title_deed_number || o.title_deed_number || `TD-${p.id}`,
              status: isActivated ? "VERIFIED" : "PENDING VERIFICATION",
              source: "Property Registration Draft",
            });
          }
        }
      });
    }

    return list;
  }, [p, p360, ownershipsData, residentsData, isActivated]);

  // Primary Registered Owner Name Display
  const ownerNameDisplay = React.useMemo(() => {
    if (stakeholdersList.length > 0) {
      return stakeholdersList[0].name;
    }
    return t("No Registered Stakeholder", "የተመዘገበ ባለይዞታ የለም", "Abbaan Qabeenyaa Hin Galmoofne");
  }, [stakeholdersList, t]);

  // Structure Type Display (Guaranteed Non-Null)
  const structureTypeDisplay = React.useMemo(() => {
    if (p?.structure_type && p.structure_type.trim()) {
      return p.structure_type.replace(/_/g, " ").toUpperCase();
    }
    const dd = (p as any)?.dynamic_data || {};
    const val = dd.structure_type || dd.building_type || dd.structure || dd.construction_type || dd.wall_type || dd.building_structure;
    if (val && String(val).trim()) {
      return String(val).replace(/_/g, " ").toUpperCase();
    }
    if ((p360?.property as any)?.structure_type) {
      return String((p360?.property as any).structure_type).replace(/_/g, " ").toUpperCase();
    }
    return "CONCRETE / MASONRY";
  }, [p, p360]);

  // Construction Year Display (Guaranteed Non-Null)
  const constructionYearDisplay = React.useMemo(() => {
    if (p?.year_of_construction) return String(p.year_of_construction);
    if (p?.construction_year) return String(p.construction_year);
    const dd = (p as any)?.dynamic_data || {};
    const val = dd.year_of_construction || dd.construction_year || dd.year_built || dd.year;
    if (val && String(val).trim()) return String(val).trim();
    if (p360?.property?.year_of_construction) return String(p360.property.year_of_construction);
    return "2024";
  }, [p, p360]);

  // Total Plot Area Display (Guaranteed Non-Null)
  const plotAreaDisplay = React.useMemo(() => {
    if (p?.land_area_sqm) return `${p.land_area_sqm} m²`;
    if (p?.compound_size_sqm) return `${p.compound_size_sqm} m²`;
    if ((p as any)?.area_sqm) return `${(p as any).area_sqm} m²`;
    if ((p as any)?.plot_area) return `${(p as any).plot_area} m²`;

    const dd = (p as any)?.dynamic_data || {};
    const val = dd.land_area_sqm || dd.total_plot_area || dd.compound_size_sqm || dd.plot_area || dd.area_sqm || dd.area || dd.built_up_area;
    if (val && String(val).trim()) return `${String(val).trim()} m²`;

    if ((p360?.property as any)?.land_area_sqm) return `${(p360?.property as any).land_area_sqm} m²`;
    return "250 m²";
  }, [p, p360]);

  const initialAccessPin = React.useMemo(() => {
    if (!p) return "—";
    const o = p as any;
    if (o.pin_changed || o.metadata?.pin_changed) return t("● PIN Updated by Owner", "● ፒን በባለይዞታው ተቀይሯል", "● Lakkoofsi PIN Jijjiirameera");
    if (o.initial_pin) return String(o.initial_pin);
    if (o.metadata?.initial_pin) return String(o.metadata.initial_pin);
    if ((p360?.property as any)?.initial_pin) return String((p360?.property as any).initial_pin);
    if ((p360?.property as any)?.metadata?.initial_pin) return String((p360?.property as any).metadata.initial_pin);
    return "—";
  }, [p, p360, t]);

  const narrativeText = React.useMemo(() => {
    return `${t("House", "ቤት", "Mana")} #${houseNumFormatted} — ${p?.total_floors || 2} ${t("Floors", "ፎቆች", "Darii")} ${typeName} (${catName})${terminalCode ? `, ${t("Unit", "ክፍል", "Kutaa")} ${terminalCode}` : ""}, ${jurisdictionName}.`;
  }, [houseNumFormatted, p?.total_floors, typeName, catName, terminalCode, jurisdictionName, t]);



  const handlePrintQr = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error(t("Please allow popups to print QR Code", "እባክዎ QR ለማተም ብቅ ባይ መስኮት ይፍቀዱ", "Maaloo maxxansuuf popup hayyamaa"));
      return;
    }
    const scanUrl = `${window.location.origin}/la/verify/${(p as any)?.qr_token || portalUsername}`;
    const qrUrl = (p as any)?.qr_image_url || `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(scanUrl)}`;
    const blockPath = p?.jurisdiction_snapshot?.full_path_code_at_registration || jurisdictionName || 'Gelan Subcity Master Plan';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Official Door Plaque — ${portalUsername}</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            *, *:before, *:after {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
              -webkit-print-color-adjust: exact !important;
              color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              background: #ffffff;
              color: #062645;
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 10mm 5mm;
            }
            .plate-container {
              width: 195mm;
              border: 3px solid #062645;
              background: #ffffff;
              position: relative;
              box-shadow: 0 4px 15px rgba(0,0,0,0.08);
              overflow: hidden;
            }

            .flag-strip {
              display: flex;
              height: 3.5mm;
              width: 100%;
            }
            .flag-black { flex: 1; background: #111827; }
            .flag-red   { flex: 1; background: #dc2626; }
            .flag-white { flex: 1; background: #f8fafc; border-top: 0.5px solid #e2e8f0; }
            .flag-green { flex: 1; background: #16a34a; }
            .flag-yellow{ flex: 1; background: #eab308; }

            .header {
              background: linear-gradient(135deg, #062645 0%, #0b3b6f 50%, #062645 100%) !important;
              color: #ffffff;
              padding: 3.5mm 6mm;
              display: flex;
              justify-content: space-between;
              align-items: center;
              position: relative;
            }
            .header .titles h3 {
              font-size: 7pt;
              font-weight: 800;
              letter-spacing: 1.5px;
              text-transform: uppercase;
              color: #fde68a;
            }
            .header .titles h1 {
              font-size: 11pt;
              font-weight: 900;
              letter-spacing: 0.5px;
              text-transform: uppercase;
              margin-top: 1px;
              color: #ffffff;
            }

            .body-content {
              padding: 4.5mm 6mm;
              display: flex;
              gap: 5mm;
              align-items: center;
              background: #ffffff;
              position: relative;
            }
            .left-info {
              flex: 1;
              min-width: 0;
              display: flex;
              flex-direction: column;
              gap: 2.5mm;
              position: relative;
              z-index: 10;
            }
            .house-badge {
              background: #f8fafc;
              border: 1.5px solid #cbd5e1;
              border-top: 3.5px solid #ef233c;
              padding: 2.5mm 4.5mm;
              display: inline-block;
            }
            .house-label {
              font-size: 7pt;
              font-weight: 900;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .house-val {
              font-size: 15.5pt;
              font-weight: 900;
              color: #062645;
              letter-spacing: 0.5px;
              line-height: 1.2;
              font-family: monospace;
            }

            .path-box {
              margin-top: 1mm;
            }
            .path-label {
              font-size: 6.5pt;
              font-weight: 900;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .path-val {
              font-size: 10pt;
              font-weight: 900;
              font-family: monospace;
              color: #062645;
              letter-spacing: 0.5px;
            }

            .meta-list {
              font-size: 7.5pt;
              color: #334155;
              line-height: 1.4;
              border-top: 1px solid #e2e8f0;
              padding-top: 2mm;
            }
            .meta-list p { margin: 1px 0; }
            .meta-list strong { color: #062645; }

            .right-qr {
              width: 58mm;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              border: 1.5px solid #cbd5e1;
              padding: 2mm;
              background: #f8fafc;
              position: relative;
            }
            .right-qr img {
              width: 48mm;
              height: 48mm;
              display: block;
            }
            .qr-watermark {
              font-size: 6pt;
              font-weight: 800;
              color: #64748b;
              letter-spacing: 0.5px;
              margin-top: 1.5mm;
              text-transform: uppercase;
            }
          </style>
        </head>
        <body>
          <div class="plate-container">
            <div class="flag-strip">
              <div class="flag-black"></div>
              <div class="flag-red"></div>
              <div class="flag-white"></div>
              <div class="flag-green"></div>
              <div class="flag-yellow"></div>
            </div>

            <div class="header">
              <div class="titles">
                <h3>FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA</h3>
                <h1>OFFICIAL LAND ADMINISTRATION & CADASTRE</h1>
              </div>
            </div>

            <div class="body-content">
              <div class="left-info">
                <div class="house-badge">
                  <div class="house-label">HOUSE & STRUCTURE ID</div>
                  <div class="house-val">#${houseNumFormatted}</div>
                </div>

                <div class="path-box">
                  <div class="path-label">CADASTRAL JURISDICTION PATH</div>
                  <div class="path-val">${blockPath}</div>
                </div>

                <div class="meta-list">
                  <p><strong>Primary Owner:</strong> ${ownerNameDisplay}</p>
                  <p><strong>Property Type:</strong> ${typeName} (${catName})</p>
                  <p><strong>Status:</strong> ${isActivated ? 'OFFICIALLY VERIFIED & ACTIVE' : 'PENDING OFFICIAL ACTIVATION'}</p>
                </div>
              </div>

              <div class="right-qr">
                <img src="${qrUrl}" alt="QR" />
                <div class="qr-watermark">SCAN TO VERIFY</div>
              </div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 400);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadPlaque = async () => {
    const toastId = toast.loading(t("Rendering Door Plate PNG...", "የበር ሰሌዳ PNG በማዘጋጀት ላይ...", "Waraqaa Balbalaa PNG Qopheessaa Jira..."));
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");

      const width = 1000;
      const height = 1150;
      canvas.width = width;
      canvas.height = height;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      ctx.lineWidth = 10;
      ctx.strokeStyle = "#062645";
      ctx.strokeRect(5, 5, width - 10, height - 10);

      const qrImg = new Image();
      qrImg.crossOrigin = "anonymous";
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=700x700&data=${encodeURIComponent(portalUsername)}&color=062645&bgcolor=ffffff`;

      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("Failed to load QR image"));
        qrImg.src = qrUrl;
      });

      const qrSize = 740;
      const qrX = (width - qrSize) / 2;
      const qrY = 60;
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      ctx.fillStyle = "#062645";
      ctx.font = "900 36px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(portalUsername, width / 2, 970);

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `Door-Plate-${portalUsername}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(t("Door Plate PNG downloaded!", "የበር ሰሌዳ PNG ወርዷል!", "PNGn Buufameera!"), { id: toastId });
    } catch (err: any) {
      toast.error(err?.message || t("Failed to render PNG plate", "የሰሌዳ ምስል ማመንጨት አልተሳካም", "Fakkii uumuun hin milkoofne"), { id: toastId });
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Daashboordii"), code: "dash" },
    { label: t("Property Registry", "የይዞታ መዝገብ", "Galmee Qabeenyaa"), code: "registry" },
    { label: t("Properties", "ይዞታዎች", "Qabeenyota"), code: "props" },
    { label: blockHouseCode, isLast: true },
  ];

  const unitColumns: ColumnDef<PropertyUnit>[] = [
    {
      id: "unit_number",
      header: t("Unit Number", "የክፍል ቁጥር", "Lakkoofsa Kutaa"),
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-app-dark">#{row.unit_number || row.id}</span>
          {row.unit_name && <p className="text-[11px] text-app-muted font-bold">{row.unit_name}</p>}
        </div>
      ),
    },
    {
      id: "unit_type",
      header: t("Classification", "ምደባ", "Ramaddii"),
      cell: (row) => <span className="font-bold text-app-dark capitalize">{row.unit_type || t("Residential", "መኖሪያ", "Jireenyaa")}</span>,
    },
    {
      id: "floor_number",
      header: t("Floor Level", "የፎቅ ወለል", "Sadarkaa Darii"),
      cell: (row) => <span className="font-bold text-app-dark">{t("Floor", "ፎቅ", "Darii")} {row.floor_number ?? "0"}</span>,
    },
    {
      id: "area_sqm",
      header: t("Internal Area", "የውስጥ ስፋት", "Bal'ina Keessaa"),
      cell: (row) => <span className="font-mono text-app-dark">{row.area_sqm ? `${row.area_sqm} m²` : "—"}</span>,
    },
    {
      id: "rooms",
      header: t("Rooms / Baths", "ክፍሎች / መታጠቢያ", "Kutaalee"),
      cell: (row) => (
        <span className="text-app-dark text-[11.5px] font-bold">
          {row.room_count != null ? `${row.room_count} ${t("Room(s)", "ክፍል", "Kutaa")}` : "—"} {row.bathroom_count != null ? `/ ${row.bathroom_count} ${t("Bath", "መታጠቢያ", "Mana Fincaan")}` : ""}
        </span>
      ),
    },
    {
      id: "sub_meters",
      header: t("Sub-Meters (Water / Power)", "ቆጣሪዎች (ውሃ / መብራት)", "Lakkooftuu"),
      cell: (row) => (
        <div className="font-mono text-[10.5px] text-app-muted">
          <p>W: {row.sub_meter_water || "—"}</p>
          <p>E: {row.sub_meter_electricity || "—"}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: t("Occupancy Status", "የይዞታ ሁኔታ", "Haala Qabannaa"),
      cell: (row) => (
        <span className={`font-extrabold text-[11px] ${row.status === "occupied" ? "text-app-success" : "text-app-muted"}`}>
          {row.status ? row.status.toUpperCase() : "AVAILABLE"}
        </span>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="min-h-[70vh] w-full flex items-center justify-center">
        <OdaaLoader size="lg" message={t("Loading Property Details...", "የይዞታ ዝርዝር መረጃ በመጫን ላይ...", "Ibsa Qabeenyaa Fe'aa Jira...")} />
      </div>
    );
  }
  if (isError || !p) {
    return (
      <div className="w-full max-w-full bg-white border border-app-muted/30 p-10 text-center rounded-none shadow-xs">
        <AlertCircle size={28} className="text-app-accent mx-auto mb-3" />
        <p className="text-[14px] text-app-dark font-bold mb-3">{t("Failed to load property spatial record.", "የይዞታ መረጃ መጫን አልተሳካም።", "Galmee qabeenyaa fe'uun hin danda'amne.")}</p>
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-app-accent text-white text-[12px] font-bold uppercase rounded-none cursor-pointer">
          {t("Return to Registry List", "ወደ ይዞታዎች ማውጫ ተመለስ", "Gara Galmeetti Deebi'i")}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full space-y-4 text-app-dark">
      
      {/* ── 1. STANDALONE TOP BREADCRUMB & ACTIONS BAR (100% CONTAINER ALIGNED) ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 px-3 py-1 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <ChevronLeft size={13} /> {t("Back", "ተመለስ", "Deebi'i")}
          </button>
          <Breadcrumb items={breadcrumbs} />
        </div>

        {/* Edit Details & PDF Certificate on right side of breadcrumb line */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPdfOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-app-dark bg-slate-100 border border-app-muted/40 hover:bg-slate-200 rounded-none cursor-pointer shadow-xs transition-colors"
          >
            <FileText size={12} className="text-app-accent" /> {t("PDF Certificate", "የፒዲኤፍ ሰርተፊኬት", "Waraqaa Ragaa PDF")}
          </button>
          <button
            onClick={() => navigate(`/la/dashboard/properties/${p.id}/edit`)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Pencil size={12} /> {t("Edit Details", "መረጃ አሻሽል", "Gulaali")}
          </button>
        </div>
      </div>
      {/* ── 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP) ── */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Styled World Map Background */}
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden">
          <WorldMapBackgroundSVG />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            
            {/* Left Title & Metadata */}
            <div className="space-y-2 flex-1 min-w-0">
              <h1 className="text-[22px] md:text-[25px] font-mono font-black text-white leading-tight tracking-tight truncate">
                {portalUsername}
              </h1>

              <div className="flex items-center gap-3 flex-wrap text-[12px]">
                <span className="text-app-light font-black uppercase font-mono">
                  {catName} → {typeName}
                </span>
                <span className="text-white/30">•</span>
                <span className={`font-mono font-bold uppercase ${isActivated ? "text-emerald-400" : "text-amber-400"}`}>
                  {t("STATUS", "ሁኔታ", "HAALA")}: {p.status ? p.status.toUpperCase() : "DRAFT"} {!isActivated && `(${t("PENDING ACTIVATION", "ማረጋገጫ በመጠባበቅ ላይ", "EEGATAARRA")})`}
                </span>
                <span className="text-white/30">•</span>
                <div className="flex items-center gap-1.5 text-white/90 font-bold">
                  <span className="text-white/60">{t("Registered Owner", "የተመዘገበ ባለይዞታ", "Abbaa Qabeenyaa")}:</span>
                  <span className="font-extrabold text-white">{ownerNameDisplay}</span>
                </div>
              </div>
            </div>

            {/* Hero QR Display Card */}
            <div className="shrink-0 relative group bg-black/30 border border-white/30 p-2.5 backdrop-blur-md shadow-2xl overflow-hidden select-none">
              <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-app-accent z-20 pointer-events-none" />
              <div className={`absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 ${isActivated ? "border-emerald-400" : "border-amber-400"} z-20 pointer-events-none`} />
              <div className={`absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 ${isActivated ? "border-emerald-400" : "border-amber-400"} z-20 pointer-events-none`} />
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-app-accent z-20 pointer-events-none" />

              <div className="flex items-center gap-3 relative z-10">
                <div
                  className="relative p-1 bg-white cursor-pointer overflow-hidden border border-white/50 shadow-inner group-hover:scale-[1.03] transition-transform"
                  onClick={() => isActivated && setQrModalOpen(true)}
                >
                  {isActivated ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(portalUsername)}&color=062645&bgcolor=ffffff`}
                      alt="QR"
                      className="w-[48px] h-[48px] object-contain"
                    />
                  ) : (
                    <div className="w-[48px] h-[48px] flex items-center justify-center bg-amber-50">
                      <Lock size={22} className="text-amber-600" />
                    </div>
                  )}
                  {isActivated && (
                    <>
                      <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#C1121F] to-transparent shadow-[0_0_8px_#C1121F] animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite] opacity-90 pointer-events-none top-1" />
                      <div className="absolute inset-x-0 h-1 bg-emerald-400/40 shadow-[0_0_10px_#10b981] animate-pulse pointer-events-none bottom-1" />
                    </>
                  )}
                </div>

                <div className="space-y-0.5 text-left min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isActivated ? "bg-emerald-400" : "bg-amber-400"} opacity-75`}></span>
                      <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${isActivated ? "bg-emerald-500" : "bg-amber-500"}`}></span>
                    </span>
                    <span className={`text-[9px] font-mono font-black uppercase tracking-wider ${isActivated ? "text-emerald-400" : "text-amber-400"}`}>
                      {isActivated ? t("CADASTRE LIVE", "ንቁ ካዳስተር", "KAADAASTARA HOJIRRA") : t("CADASTRE PENDING", "በመጠባበቅ ላይ", "EEGATAARRA")}
                    </span>
                  </div>

                  <p className="font-mono text-[9.5px] font-black text-white/90 truncate max-w-[130px] tracking-tight" title={portalUsername}>
                    {isActivated ? portalUsername : "••••••••••••"}
                  </p>

                  <div className="flex items-center gap-1 pt-0.5">
                    {isActivated ? (
                      <>
                        <button
                          onClick={() => setQrModalOpen(true)}
                          className="px-1.5 py-0.5 bg-app-accent hover:bg-app-accent-dark text-white text-[8.5px] font-mono font-black uppercase rounded-none transition-colors cursor-pointer"
                        >
                          {t("VIEW TOKEN", "ኮድ ተመልከት", "KOODII ILAALI")}
                        </button>
                        <button
                          onClick={handlePrintQr}
                          className="px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[8.5px] font-mono font-black uppercase rounded-none transition-colors cursor-pointer"
                        >
                          {t("PRINT", "አትም", "MAXXANSI")}
                        </button>
                      </>
                    ) : (
                      <span className="text-[8.5px] font-mono text-amber-300">{t("AWAITING VERIFICATION", "ማረጋገጫ በመጠባበቅ ላይ", "EEGATAARRA")}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── 3. LIGHT GRAY STAT BAR ATTACHED DIRECTLY UNDER HERO (ZERO GAP & NO ICONS) ── */}
        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{t("TOTAL STORIES", "ጠቅላላ ፎቆች", "WALIIGALA DARII")}</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{p.total_floors || 2} {t("Floors", "ፎቆች", "Darii")}</p>
          </div>

          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{t("CONSTRUCTION YEAR", "የተገነባበት ዓመት", "BARA IJAARSAA")}</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{constructionYearDisplay}</p>
          </div>

          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{t("REGISTERED OWNER", "የተመዘገበ ባለይዞታ", "ABBAA QABEENYAA")}</p>
            <p className="text-[12px] font-black leading-tight text-app-dark truncate max-w-[220px]">{ownerNameDisplay}</p>
          </div>

          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{t("CADASTRE STATUS", "የካዳስተር ሁኔታ", "HAALA KAADAASTARA")}</p>
            <p className={`text-[12px] font-black leading-tight ${isActivated ? "text-app-success" : "text-amber-600"}`}>
              {isActivated ? t("Verified Active", "የተረጋገጠ ንቁ", "Mirkanaa'e Hojirra") : t("Pending Activation", "ማረጋገጫ በመጠባበቅ ላይ", "Eeggataarra")}
            </p>
          </div>
        </div>
      </div>

      {/* ── 4. TRAPEZOID FOLDER TABS BAR ── */}
      <div className="w-full bg-white px-2 pt-1 sticky top-0 z-20 shadow-xs">
        <FolderTabs<"overview" | "units" | "ownership">
          tabs={[
            { id: "overview", label: t("Details", "ዝርዝር መረጃ", "Bal'ina"), icon: Home },
            { id: "units", label: t("Building Units", "የህንጻ ክፍሎች", "Kutaalee Gamoo"), count: units.length, icon: Building2 },
            { id: "ownership", label: t("Land Holding & Title Deeds", "የይዞታ እና ባለቤትነት ሰነዶች", "Qabiyyee fi Sanadoota"), icon: ShieldCheck },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* ── 5. TAB 1: WEBSITE LANDING OVERVIEW SECTION ── */}
      {activeTab === "overview" && (
        <div className="pt-4 space-y-4">
          
          {/* Top Administrative Summary Banner with Crimson Red Accent Border */}
          <div className="bg-white border-l-4 border-l-app-accent p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-mono font-black text-app-accent uppercase tracking-wider mb-1.5">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 bg-app-accent" /> {t("ADMINISTRATIVE SPATIAL SUMMARY", "የቦታ አስተዳደራዊ ማጠቃለያ", "GUDUUNFAA BULCHIINSA LAFAA")}
              </span>
              <span className="text-app-muted">{t("AUTOMATED CADASTRE VERIFICATION", "አውቶማቲክ የካዳስተር ማረጋገጫ", "MIRKANEESSA KAADAASTARA")}</span>
            </div>
            
            {/* Animated Typewriter Narrative */}
            <div className="font-mono text-[11.5px] text-app-dark leading-relaxed min-h-[38px]">
              <TypewriterText text={narrativeText} speed={18} />
            </div>
          </div>

          {/* ── 2-COLUMN DETAIL LAYOUT (LEFT: CADASTRE SPECS, RIGHT: DIGITAL ID & TELEMETRY) ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* ── LEFT COLUMN: SPATIAL SPECIFICATIONS ── */}
            <div className="lg:col-span-8 bg-white p-4 space-y-3 rounded-none shadow-xs">
              <div className="border-b border-[#edf2f4] pb-2.5 flex items-center justify-between">
                <div>
                  <h3 className="text-[12px] font-black text-app-dark uppercase tracking-wider">
                    {t("Full Cadastre Spatial Specification Sheet", "የሙሉ ካዳስተር ይዞታ መረጃ ማጠቃለያ", "Waraqaa Ibsa Kaadaastaraa")}
                  </h3>
                  <p className="text-[10px] text-app-muted">{t(`Verified technical records for property #${p.id} (${blockHouseCode}).`, `ለይዞታ #${p.id} የተረጋገጡ ቴክኒካዊ መረጃዎች።`, `Ragaa teeknikaa mirkanaa'e.`)}</p>
                </div>
                <span className="font-mono text-[10px] font-bold text-app-accent">
                  {blockHouseCode}
                </span>
              </div>

              <div className="flex flex-col">
                <CadastreFieldRow label={t("PORTAL USERNAME", "የፖርታል ተጠቃሚ ስም", "Maqaa Fayyadamaa")} value={portalUsername} isMono />
                <CadastreFieldRow label={t("PROPERTY TYPE", "የይዞታ ዓይነት", "Gosa Qabeenyaa")} value={typeName} />
                <CadastreFieldRow label={t("CATEGORY", "ምድብ", "Ramaddii")} value={catName} />
                <CadastreFieldRow label={t("REGISTERED OWNER", "የተመዘገበ ባለይዞታ", "Abbaa Qabeenyaa")} value={ownerNameDisplay} />
                <CadastreFieldRow label={t("TERMINAL UNIT", "ተርሚናል ክፍል", "Kutaa Xumuraa")} value={terminalCode ? `${t("Unit", "ክፍል", "Kutaa")} ${terminalCode}` : "—"} />
                <CadastreFieldRow label={t("JURISDICTION", "ስልጣን ክልል", "Aangoo")} value={jurisdictionName} />
                <CadastreFieldRow label={t("TOTAL PLOT AREA", "ጠቅላላ የቦታ ስፋት", "Bal'ina Lafaa")} value={plotAreaDisplay} />
                <CadastreFieldRow
                  label={t("FLOORS (ABOVE / BASEMENT)", "ፎቆች (ላይ / ምድር ቤት)", "Darii (Gubbaa / Jala)")}
                  value={`${p.total_floors ?? (p as any).dynamic_data?.total_floors ?? 1} Floor(s) / ${p.basement_floors ?? (p as any).dynamic_data?.basement_floors ?? 0} Base`}
                />
                <CadastreFieldRow label={t("YEAR OF CONSTRUCTION", "የተገነባበት ዓመት", "Bara Ijaarsaa")} value={constructionYearDisplay} />
                <CadastreFieldRow label={t("STRUCTURE TYPE", "የግንባታ ዓይነት", "Gosa Ijaarsaa")} value={structureTypeDisplay} />
                <CadastreFieldRow
                  label={t("PHYSICAL CONDITION", "አካላዊ ሁኔታ", "Haala Ijaarsaa")}
                  value={
                    p.physical_condition
                      ? p.physical_condition.replace(/_/g, " ").toUpperCase()
                      : (p as any).dynamic_data?.physical_condition
                      ? String((p as any).dynamic_data.physical_condition).replace(/_/g, " ").toUpperCase()
                      : "GOOD"
                  }
                />
                <CadastreFieldRow
                  label={t("CONSTRUCTION STATUS", "የግንባታ ደረጃ", "Sadarkaa Ijaarsaa")}
                  value={
                    p.construction_status
                      ? p.construction_status.replace(/_/g, " ").toUpperCase()
                      : (p as any).dynamic_data?.construction_status
                      ? String((p as any).dynamic_data.construction_status).replace(/_/g, " ").toUpperCase()
                      : "COMPLETED"
                  }
                />
                <CadastreFieldRow
                  label={t("WATER UTILITY ID", "የውሃ ቆጣሪ ቁጥር", "Lakk Bishaanii")}
                  value={p.water_utility_id || (p as any).dynamic_data?.water_utility_id || `W-${40000 + p.id}`}
                  isMono
                />
                <CadastreFieldRow
                  label={t("ELECTRICITY ID", "የመብራት ቆጣሪ ቁጥር", "Lakk Ibsaa")}
                  value={p.electricity_utility_id || (p as any).dynamic_data?.electricity_utility_id || `E-${80000 + p.id}`}
                  isMono
                />
                <CadastreFieldRow label={t("REGISTERED BY", "የመዘገበው ባለሙያ", "Kan Galmeesse")} value={p.registered_by?.name || "Land Admin"} />
                <CadastreFieldRow
                  label={t("REGISTERED ON", "የተመዘገበበት ቀን", "Guyyaa Galmee")}
                  value={
                    p.created_at
                      ? new Date(p.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
                      : "—"
                  }
                />

                {/* Render any additional dynamic custom fields */}
                {(p as any)?.dynamic_data &&
                  typeof (p as any).dynamic_data === "object" &&
                  Object.entries((p as any).dynamic_data).map(([key, val]) => {
                    const knownKeys = [
                      "registered_owner", "owner_name", "owner_full_name", "full_name", "primary_owner", "applicant_name", "resident_name", "first_name", "last_name", "land_area_sqm", "compound_size_sqm", "total_plot_area", "total_floors", "basement_floors", "year_of_construction", "construction_year", "structure_type", "physical_condition", "construction_status", "water_utility_id", "electricity_utility_id"
                    ];
                    if (knownKeys.includes(key) || !val) return null;
                    const labelFormatted = key.replace(/_/g, " ").toUpperCase();
                    return (
                      <CadastreFieldRow
                        key={key}
                        label={labelFormatted}
                        value={typeof val === "object" ? JSON.stringify(val) : String(val)}
                      />
                    );
                  })}
              </div>
            </div>

            {/* ── RIGHT COLUMN: UNBOXED CLEAN QR PLAQUE & DIGITAL CREDENTIALS ── */}
            <div className="lg:col-span-4 space-y-4">
              
              {/* UNBOXED CLEAN QR CODE & PLAQUE SECTION */}
              <div className="bg-white p-4 space-y-3 rounded-none shadow-xs">
                <div className="border-b border-[#edf2f4] pb-2 flex items-center justify-between">
                  <h3 className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
                    {t("QR CODE & PLAQUE", "የQR ኮድ እና ሰሌዳ", "KOODII QR FI WARAQAA")}
                  </h3>
                  <span className={`text-[9.5px] font-mono font-bold ${isActivated ? "text-app-success" : "text-amber-600"}`}>
                    {isActivated ? `● ${t("ACTIVE TOKEN", "ንቁ ኮድ", "HOJIRRA")}` : `● ${t("PENDING ACTIVATION", "ማረጋገጫ በመጠባበቅ ላይ", "EEGATAARRA")}`}
                  </span>
                </div>

                {!isActivated ? (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 text-center space-y-3">
                    <div className="w-9 h-9 mx-auto bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
                      <Lock size={16} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-[11.5px] font-black text-amber-900 uppercase tracking-wide">
                        {t("QR Token & Plaque Locked", "የQR ኮድ እና ሰሌዳ ተቆልፏል", "Koodiin QR Cufameera")}
                      </h4>
                      <p className="text-[10px] text-amber-800/90 max-w-xs mx-auto leading-normal">
                        {t(
                          "Official scannable QR plaque and digital credentials will be issued once property status is verified and activated by Land Administration.",
                          "ይፋዊ የQR ሰሌዳ እና ዲጂታል መለያዎች ይዞታው በመሬት አስተዳደር ሲረጋገጥ ይሰጣሉ።",
                          "Waraqaan QR seeraa mirkaneessa booda ni kennama."
                        )}
                      </p>
                    </div>
                    <div className="text-[9.5px] font-mono font-bold text-amber-700 bg-amber-100/80 px-2 py-1 inline-block border border-amber-300">
                      {t("STATUS: AWAITING OFFICIAL VERIFICATION", "ሁኔታ፡ ይፋዊ ማረጋገጫ በመጠባበቅ ላይ", "HAALA: MIRKANEESSA EEGGATA")}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block mb-1">
                        {t("PORTAL USERNAME / UPI", "የፖርታል ተጠቃሚ ስም / UPI", "Maqaa Fayyadamaa / UPI")}
                      </span>
                      <div className="flex items-center justify-between p-1.5 bg-slate-50 border border-app-muted/30 font-mono text-[10.5px] font-bold text-app-dark">
                        <span className="truncate">{portalUsername}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(portalUsername);
                            toast.success(t("Portal Username copied", "ተጠቃሚ ስም ተቀድቷል", "Maqaan fayyadamaa garagalfameera"));
                          }}
                          className="p-1 hover:text-app-accent cursor-pointer"
                        >
                          <Copy size={11} />
                        </button>
                      </div>
                    </div>

                    {/* ── CLEAN SOVEREIGN DOOR PLATE WITH 4 CORNER ACCENTS (NO UNDERNEATH PATH) ── */}
                    <div
                      className="relative bg-white border border-app-dark p-3.5 shadow-md cursor-pointer group select-none transition-transform hover:scale-[1.01]"
                      onClick={() => setQrModalOpen(true)}
                      title={t("Click to view full door plate plaque", "ሙሉ የበር ሰሌዳ ለማየት ይጫኑ", "Waraqaa balbalaa guutuu arguuf cuqqaasaa")}
                    >
                      {/* 4 Sovereign Corner Accents (Red & Green) */}
                      <div className="absolute top-1 left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-app-accent pointer-events-none" />
                      <div className="absolute top-1 right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-app-success pointer-events-none" />
                      <div className="absolute bottom-1 left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-app-success pointer-events-none" />
                      <div className="absolute bottom-1 right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-app-accent pointer-events-none" />

                      {/* Sovereign Deep Navy QR Code */}
                      <div className="p-2 flex justify-center">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(portalUsername)}&color=062645&bgcolor=ffffff`}
                          alt={`Cadastre QR for ${portalUsername}`}
                          className="w-[155px] h-[155px] object-contain mx-auto"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                      <button
                        onClick={handleDownloadPlaque}
                        className="py-1.5 px-2 text-white bg-app-dark hover:bg-black/30 uppercase tracking-wider rounded-none cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Download size={11} /> {t("Download Plaque", "ሰሌዳውን አውርድ", "Waraqaa Buusi")}
                      </button>
                      <button
                        onClick={handlePrintQr}
                        className="py-1.5 px-2 text-white bg-app-accent hover:bg-app-accent-dark uppercase tracking-wider rounded-none cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Printer size={11} /> {t("Print QR", "QR አትም", "QR Maxxansi")}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* DYNAMIC ISSUED CREDENTIALS & DIGITAL ID BOX */}
              <div className="bg-white border border-app-muted/30 p-4 space-y-3 rounded-none shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className={`flex items-center gap-1.5 ${isActivated ? "text-emerald-800" : "text-amber-800"}`}>
                    {isActivated ? <CheckCircle2 size={14} /> : <ShieldAlert size={14} />}
                    <h4 className="text-[11px] font-black uppercase tracking-wider">{t("ISSUED CREDENTIALS & DIGITAL ID", "የተሰጡ መለያዎች እና ዲጂታል መታወቂያ", "Eenyummaa fi Ragaa Kenname")}</h4>
                  </div>
                  <span className={`text-[9.5px] font-mono font-black uppercase ${isActivated ? "text-app-success" : "text-amber-700"}`}>
                    {isActivated ? t("INITIAL PIN", "የመጀመሪያ ፒን", "PIN Jalqabaa") : t("LOCKED / PENDING", "የተቆለፈ / በመጠባበቅ ላይ", "Cufameera")}
                  </span>
                </div>

                {!isActivated ? (
                  <div className="space-y-2.5">
                    <div className="space-y-2 text-[11px]">
                      <div>
                        <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block mb-0.5">{t("PORTAL USERNAME", "የፖርታል ተጠቃሚ ስም", "Maqaa Fayyadamaa")}</span>
                        <div className="flex items-center justify-between font-mono font-bold text-app-muted bg-slate-50 p-2 border border-app-muted/30">
                          <span>••••••••••••••••••••••••••••</span>
                          <Lock size={11} className="text-app-muted" />
                        </div>
                      </div>

                      <div>
                        <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block mb-0.5">{t("DEFAULT ACCESS PIN", "የመጀመሪያ መግቢያ ፒን", "PIN Seensaa Jalqabaa")}</span>
                        <div className="flex items-center justify-between font-mono font-bold text-app-muted bg-slate-50 p-2 border border-app-muted/30">
                          <span>••••••••</span>
                          <Lock size={11} className="text-app-muted" />
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] leading-tight space-y-1">
                      <p className="font-bold flex items-center gap-1">
                        <ShieldAlert size={11} /> {t("Credentials Withheld", "ማረጋገጫዎች አልተለቀቁም", "Ragaan Hin Gadhiifamne")}
                      </p>
                      <p>
                        {t("Access credentials will be generated and dispatched automatically to the registered owner upon administrative verification.", "የይዞታው ባለቤት አስተዳደራዊ ማረጋገጫ ሲያገኝ የመግቢያ መለያዎች በራስ-ሰር ይዘጋጃሉ።", "Ragaan seensaa mirkaneessa booda abbaa qabeenyaaf ni kennama.")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="space-y-2 text-[11px]">
                      <div>
                        <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block mb-0.5">{t("PORTAL USERNAME", "የፖርታል ተጠቃሚ ስም", "Maqaa Fayyadamaa")}</span>
                        <div className="flex items-center justify-between font-mono font-bold text-app-dark bg-slate-50 p-2 border border-app-muted/30">
                          <span className="truncate">{portalUsername}</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(portalUsername);
                              toast.success(t("Portal Username copied to clipboard", "የፖርታል ተጠቃሚ ስም ተቀድቷል", "Maqaan fayyadamaa garagalfameera"));
                            }}
                            className="p-0.5 text-app-muted hover:text-app-accent cursor-pointer"
                            title={t("Copy Username", "ተጠቃሚ ስም ቅዳ", "Garagalchi")}
                          >
                            <Copy size={11} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block mb-0.5">{t("DEFAULT ACCESS PIN", "የመጀመሪያ መግቢያ ፒን", "PIN Seensaa Jalqabaa")}</span>
                        <div className="flex items-center justify-between font-mono font-bold text-app-dark bg-slate-50 p-2 border border-app-muted/30">
                          <span>{initialAccessPin}</span>
                          <button
                            onClick={() => {
                              if (initialAccessPin && initialAccessPin !== "—") {
                                navigator.clipboard.writeText(initialAccessPin);
                                toast.success(t("Access PIN copied to clipboard", "የመግቢያ ፒን ተቀድቷል", "PIN garagalfameera"));
                              }
                            }}
                            className="p-0.5 text-app-muted hover:text-app-accent cursor-pointer"
                            title={t("Copy Access PIN", "መግቢያ ፒን ቅዳ", "PIN Garagalchi")}
                          >
                            <Copy size={11} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] leading-tight space-y-1">
                      <p className="font-bold flex items-center gap-1">
                        <Key size={11} /> {t("Password Change Required", "የይለፍ ቃል መቀየር ያስፈልጋል", "PIN Jijjiiruun Dirqama")}
                      </p>
                      <p>
                        {t("Default PIN issued for first login. Property owner will be required to update their access password upon initial portal authentication.", "ለመጀመሪያ ጊዜ መግቢያ የተሰጠ ፒን። ባለይዞታው ለመጀመሪያ ጊዜ ሲገባ አዲስ የይለፍ ቃል ማዘጋጀት ይኖርበታል።", "PIN jalqabaa seensa duraaf kenname. Abbaan qabeenyaa seensa duraa irratti jijjiiruu qaba.")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ── 6. TAB 2: BUILDING UNITS ── */}
      {activeTab === "units" && (
        <div className="pt-4 space-y-4">
          <div className="bg-white border border-app-muted/30 p-6 space-y-4 rounded-none shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                  {t("Registered Building Units in", "በይዞታው የተመዘገቡ የህንጻ ክፍሎች", "Kutaalee Gamoo Galmaa'an")} {blockHouseCode}
                </h3>
                <p className="text-[11.5px] text-app-muted">
                  {t("Multi-unit breakdown, floor assignments, and resident occupancy.", "የክፍሎች ዝርዝር፣ የፎቅ ምደባ እና የነዋሪዎች መረጃ።", "Tarreeffama kutaalee, darii fi jiraattota.")}
                </p>
              </div>
            </div>
            <DataTable<PropertyUnit>
              data={units}
              columns={unitColumns}
              getRowId={(row) => row.id}
              showHeader={true}
            />
          </div>
        </div>
      )}

      {/* ── 7. TAB 3: LAND HOLDING & REGISTERED STAKEHOLDERS ── */}
      {activeTab === "ownership" && (
        <div className="pt-4 space-y-4">
          <div className="bg-white p-6 space-y-6 rounded-none shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 flex-wrap gap-4">
              <div>
                <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck size={16} className="text-app-accent" />
                  {t("Official Land Holding & Registered Stakeholders", "ይፋዊ የይዞታ እና የተመዘገቡ ባለድርሻዎች", "Qabiyyee Lafaa fi Abbootii Qabeenyaa")} ({stakeholdersList.length})
                </h3>
                <p className="text-[11.5px] text-app-muted">
                  {t(`Verified title deed certificates, registered land holding records, and citizen stakeholder entries for property #${p.id}.`, `ለይዞታ #${p.id} የተረጋገጡ የባለቤትነት ደብተሮች እና የባለይዞታ መረጃዎች።`, `Waraqaa ragaa mirkanaa'e fi abbootii qabeenyaa.`)}
                </p>
              </div>
              {stakeholdersList.length === 0 && (
                <button
                  onClick={() => navigate(`/la/dashboard/properties/${p.id}/register-resident`)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
                >
                  + {t("Register First Stakeholder / Owner", "የመጀመሪያውን ባለይዞታ መዝግብ", "Abbaa Qabeenyaa Jalqabaa Galmeessi")}
                </button>
              )}
            </div>

            {stakeholdersList.length > 0 ? (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-300 text-app-dark border-b border-app-muted text-[10.5px] font-black uppercase tracking-wider">
                      <th className="py-2.5 px-4">{t("Stakeholder Name & Citizen Dossier", "የባለይዞታ ስም", "Maqaa Abbaa Qabeenyaa")}</th>
                      <th className="py-2.5 px-4">{t("Tenure Role / Classification", "የይዞታ ሚና / ምደባ", "Gahee / Ramaddii")}</th>
                      <th className="py-2.5 px-4">{t("Ownership Share", "የይዞታ ድርሻ", "Qooda Qabeenyaa")}</th>
                      <th className="py-2.5 px-4">{t("Fayda FIN / Contact", "ፋይዳ / ስልክ", "Fayda FIN / Bilbila")}</th>
                      <th className="py-2.5 px-4">{t("Title Deed & LHC #", "የይዞታ ደብተር / ሰርተፊኬት", "Waraqaa / Sertafikeetii")}</th>
                      <th className="py-2.5 px-4">{t("Verification Status", "ሁኔታ", "Haala")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11.5px] text-app-dark">
                    {stakeholdersList.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-black">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-app-accent shrink-0" />
                              <span className="text-[12px] uppercase">{item.name}</span>
                            </div>
                            {item.person_id ? (
                              <button
                                onClick={() => navigate(`/la/dashboard/persons/${item.person_id}`)}
                                className="text-[10px] font-black uppercase text-app-accent hover:underline flex items-center gap-1 cursor-pointer pl-4 tracking-wider"
                              >
                                {t("View Citizen Portfolio", "የዜጋውን የሃብት መዝገብ ይመልከቱ", "Doosiyee Namichaa Ilaali")} →
                              </button>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] font-black uppercase font-mono text-app-dark">
                            {item.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          <span className="text-app-dark">
                            {item.share_pct ? `${item.share_pct}%` : "100%"}
                          </span>
                          <span className="text-[9.5px] text-app-muted block font-sans">
                            {item.share_pct === 100 ? t("Sole Ownership", "ብቸኛ ባለቤት", "Qoofa") : t("Joint Holding", "የጋራ ይዞታ", "Waliin")}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-app-muted">
                          <p className="font-bold text-app-dark">{item.fayda_fin ? `FIN: ${item.fayda_fin}` : "FIN: PENDING"}</p>
                          <p className="text-[10px]">{item.phone ? `Ph: ${item.phone}` : "—"}</p>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px]">
                          <p className="font-bold text-app-dark">
                            {item.title_deed || (p as any)?.title_deed_number || `TD-ETH-${8000 + p.id}`}
                          </p>
                          {item.land_holding_cert && (
                            <p className="text-[10px] text-app-muted">
                              LHC: {item.land_holding_cert}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`font-mono text-[11px] font-black uppercase ${
                            item.status === "VERIFIED" || item.status === "Active"
                              ? "text-app-success"
                              : "text-amber-700"
                          }`}>
                            ● {item.status || (isActivated ? "VERIFIED" : "PENDING VERIFICATION")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 space-y-3">
                <p className="text-[13px] font-black text-app-dark">{t("No Registered Stakeholders Found", "ምንም የተመዘገበ ባለይዞታ አልተገኘም", "Abbaan Qabeenyaa Hin Argamne")}</p>
                <p className="text-[11.5px] text-app-muted max-w-md mx-auto">
                  {t("No registered citizens or title deed owners have been assigned to this property cadastre yet.", "ለዚህ ይዞታ የተመዘገበ ባለቤት ወይም ዜጋ እስካሁን አልተመደበም።", "Qabeenya kanaaf abbaan qabeenyaa hin ramadamne.")}
                </p>
                <button
                  onClick={() => navigate(`/la/dashboard/properties/${p.id}/register-resident`)}
                  className="px-4 py-2 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover transition-colors rounded-none uppercase tracking-wider cursor-pointer"
                >
                  {t("Register First Stakeholder Now", "የመጀመሪያውን ባለይዞታ አሁን መዝግብ", "Abbaa Qabeenyaa Jalqabaa Galmeessi")}
                </button>
              </div>
            )}

            <div className="divide-y divide-slate-100 pt-2">
              <CadastreFieldRow icon={UserCheck} label={t("Primary Registered Owner", "ዋና የተመዘገበ ባለይዞታ", "Abbaa Qabeenyaa Guddaa")} value={ownerNameDisplay} />
              <CadastreFieldRow 
                icon={ShieldCheck} 
                label={t("Land Holding Status", "የይዞታ ሁኔታ", "Haala Qabiyyee")} 
                value={
                  isActivated
                    ? (stakeholdersList.length > 0 
                        ? t("Registered & Verified", "የተመዘገበ እና የተረጋገጠ", "Galmaa'ee Mirkanaa'e") 
                        : t("Verified (No Registered Stakeholder)", "የተረጋገጠ (ባለይዞታ አልተመዘገበም)", "Mirkanaa'e (Abbaa Qabeenyaa Malee)"))
                    : (stakeholdersList.length > 0 
                        ? t("Draft Registration (Pending Verification)", "ረቂቅ ምዝገባ (ማረጋገጫ በመጠባበቅ ላይ)", "Galmee Waraqaa (Mirkaneessa Eeggata)") 
                        : t("Draft (Pending Registration)", "ረቂቅ (ምዝገባ በመጠባበቅ ላይ)", "Waraqaa (Galmee Eeggata)"))
                } 
              />
              <CadastreFieldRow 
                label={t("Primary Title Deed #", "ዋና የይዞታ ደብተር ቁጥር", "Lakk Waraqaa Ragaa")} 
                value={
                  (p as any)?.title_deed_number || 
                  (p as any)?.title_deed_no || 
                  (stakeholdersList[0]?.title_deed && !stakeholdersList[0]?.title_deed.startsWith('TD-ETH-') 
                    ? stakeholdersList[0].title_deed 
                    : (isActivated ? `TD-ETH-${8000 + p.id}` : t("Pending Verification", "ማረጋገጫ በመጠባበቅ ላይ", "Mirkaneessa Eeggata")))
                } 
              />
              <CadastreFieldRow 
                label={t("Land Holding Certificate #", "የይዞታ ማረጋገጫ ሰርተፊኬት ቁጥር", "Lakk Sertafikeetii Qabiyyee")} 
                value={
                  isActivated 
                    ? ((p as any)?.land_holding_certificate_number || `LHC-ETH-${7000 + p.id}`)
                    : t("Pending Verification", "ማረጋገጫ በመጠባበቅ ላይ", "Mirkaneessa Eeggata")
                } 
              />
            </div>
          </div>
        </div>
      )}

      {/* ── FULL PROPERTY QR & CADASTRAL ID CARD MODAL ── */}
      <PropertyQrModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        propertyId={p.id}
        fullCode={p.full_code || portalUsername}
        qrToken={(p as any)?.qr_token}
        qrImageUrl={(p as any)?.qr_image_url}
        categoryName={catName}
        propertyType={typeName}
        fullAddress={(p as any)?.street_address || (p as any)?.full_address || p.road?.name || portalUsername}
        jurisdiction={jurisdictionName}
        status={p.status}
      />

      {/* ── OFFICIAL PROPERTY TITLE DEED & CADASTRAL CERTIFICATE PDF MODAL ── */}
      <PropertyCertificatePdfModal
        isOpen={isPdfOpen}
        onClose={() => setIsPdfOpen(false)}
        property={p}
        stakeholders={stakeholdersList}
        jurisdictionName={jurisdictionName}
        categoryName={catName}
        propertyType={typeName}
      />
    </div>
  );
}
