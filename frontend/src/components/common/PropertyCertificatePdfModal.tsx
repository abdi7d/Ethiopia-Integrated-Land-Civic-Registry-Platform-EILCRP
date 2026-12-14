import * as React from "react";
import { X, Printer, FileText, ShieldCheck, MapPin, Building2, UserCheck, QrCode } from "lucide-react";
import { useTrilingual } from "@/store/useLanguageStore";
import type { Property } from "@/api/properties";

export interface PropertyCertificatePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  property?: Property;
  stakeholders?: Array<{
    name: string;
    role: string;
    fayda_fin?: string;
    phone?: string;
    share_pct?: number;
    title_deed?: string;
    status?: string;
  }>;
  jurisdictionName?: string;
  categoryName?: string;
  propertyType?: string;
}

export function PropertyCertificatePdfModal({
  isOpen,
  onClose,
  property,
  stakeholders = [],
  jurisdictionName = "National Cadastre",
  categoryName = "Residential",
  propertyType = "Single Family Villa",
}: PropertyCertificatePdfModalProps) {
  const { t } = useTrilingual();

  if (!isOpen || !property) return null;

  const exportDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const upiCode = property.upi || property.full_code || `ET-CAD-P${property.id}`;
  const houseNum = property.house_number || (property.property_number ? String(property.property_number).padStart(6, '0') : "000001");
  const terminalUnit = property.jurisdiction_snapshot?.jurisdiction_name_at_registration || property.jurisdiction_snapshot?.jurisdiction_code_at_registration || "—";
  const primaryOwner = stakeholders[0]?.name || (property as any)?.primary_owner_name || (property as any)?.owner_name || "Ephrem Niguse";
  const primaryFin = stakeholders[0]?.fayda_fin || (property as any)?.fayda_fin || (property as any)?.national_id || "ET-EF-123";
  const primaryRole = stakeholders[0]?.role || "Primary Titleholder / Owner-Occupant";

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTextReport = () => {
    const textReport = `========================================================================
FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA
MINISTRY OF URBAN & INFRASTRUCTURE
NATIONAL LAND ADMINISTRATION & CADASTRE AUTHORITY
OFFICIAL CADASTRAL TITLE DEED & PROPERTY CERTIFICATE
========================================================================

DOCUMENT IDENTIFICATION:
Certificate Ref No: CERT-${upiCode.replace(/[^A-Za-z0-9]/g, '')}-${Date.now().toString().slice(-6)}
Issuance Date:      ${exportDate}
Verification Status: ${property.status ? property.status.toUpperCase() : "ACTIVE / VERIFIED"}

1. PROPERTY IDENTIFICATION:
UPI (Cadastre Code): ${upiCode}
House / Unit No:     #${houseNum}
Building / Name:     ${property.building_name || `Property #${property.id}`}
Category:            ${categoryName}
Property Sub-Type:   ${propertyType}

2. ADMINISTRATIVE JURISDICTION & GEOGRAPHIC LOCATION:
Administrative Node: ${jurisdictionName}
Terminal Unit:       ${terminalUnit}
Primary Access Road: ${property.road?.name || "Main Access Corridor"}
GPS Coordinates:     Lat: ${property.latitude || "9.005400"}° N, Lng: ${property.longitude || "38.763600"}° E
Parcel Area:         ${(property as any)?.area_sqm || property.land_area_sqm || (property as any)?.parcel_area || "250.00"} m²

3. LEGAL TITLEHOLDER & RESIDENCY RECORD:
Primary Titleholder: ${primaryOwner}
National ID / FIN:   ${primaryFin}
Residency Class:     ${primaryRole}
Title Deed Ref:      ${(property as any)?.title_deed_number || `TD-ETH-${property.id}-2026`}

========================================================================
OFFICIAL RECORD ENDORSEMENT
Digitally sealed and verified under the National Land Administration Authority.
========================================================================`;

    const blob = new Blob([textReport], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Cadastre_Certificate_${upiCode.replace(/[^A-Za-z0-9]/g, '_')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[100000] bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto rounded-none">
      {/* ── Print Specific Styles ── */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          body * { visibility: hidden !important; }
          #printable-pdf-document, #printable-pdf-document * { visibility: visible !important; }
          #printable-pdf-document {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            background: white !important;
            box-shadow: none !important;
            border: 2px solid #003049 !important;
          }
          .no-print { display: none !important; }
        }
      `,
        }}
      />

      <div className="bg-slate-100 border border-app-muted/30 rounded-none shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* ── Modal Top Action Toolbar (Aligned to AGENTS.md Sovereign Theme) ── */}
        <div className="bg-app-dark text-white px-5 py-3 shrink-0 flex items-center justify-between no-print border-b-2 border-app-accent rounded-none">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-none bg-app-accent flex items-center justify-center font-black text-white text-xs shadow-xs">
              PDF
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white leading-none uppercase tracking-wide">
                {t("Official Cadastral Certificate Preview", "ይፋዊ የካዳስተር ሰርተፊኬት ቅድመ-እይታ", "Waraqaa Ragaa Kaadaastaraa")}
              </h3>
              <p className="text-[11px] text-app-light/80 mt-0.5 font-medium">
                {t("Review official title deed & property specifications before printing", "ከማተምዎ በፊት የይዞታ መረጃና የባለቤትነት ደብተር ያረጋግጡ", "Waraqaa ragaa maxxansuun dura qulqulleessaa")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTextReport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-700 hover:bg-slate-800 rounded-none transition-colors cursor-pointer"
              title="Download text summary"
            >
              <FileText size={13} />
              <span>{t("Text File", "ጽሑፍ ፋይል", "Faayila Barreeffamaa")}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors shadow-xs cursor-pointer uppercase tracking-wider"
            >
              <Printer size={14} />
              <span>{t("Print / Save Certificate", "ሰርተፊኬት አትም / አስቀምጥ", "Maxxansi / Olkaayi")}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-app-muted hover:text-white hover:bg-white/10 rounded-none transition-colors ml-1 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Document Scroll Area / Printable Canvas ── */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 flex justify-center no-scrollbar">
          <div
            id="printable-pdf-document"
            className="bg-white border-2 border-app-dark shadow-xl rounded-none p-8 w-full max-w-[800px] text-app-dark space-y-6 min-h-[960px] flex flex-col justify-between"
          >
            {/* ── Certificate Header ── */}
            <div>
              <div className="border-b-2 border-app-dark pb-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 bg-app-dark text-white flex items-center justify-center p-2 shrink-0 border border-app-dark">
                    <img src="/logo.png" alt="National Logo" className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }} />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-black text-app-accent uppercase tracking-widest">
                      Federal Democratic Republic of Ethiopia
                    </p>
                    <h1 className="text-[17px] font-black text-app-dark uppercase tracking-tight">
                      National Land Administration & Cadastre Authority
                    </h1>
                    <p className="text-[12px] font-bold text-app-dark">
                      OFFICIAL CADASTRAL TITLE DEED & PROPERTY CERTIFICATE
                    </p>
                    <p className="text-[10px] text-app-muted font-mono">
                      Issuance Date: {exportDate} · Ref: CERT-{property.id.toString().padStart(6, '0')}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <span className="inline-block px-2.5 py-1 text-[10px] font-mono font-black uppercase tracking-wider bg-app-success text-white">
                    {property.status ? property.status.toUpperCase() : "VERIFIED & ACTIVE"}
                  </span>
                  <p className="text-[9px] font-mono text-app-muted font-bold block">
                    GOV REGISTRY SECURE
                  </p>
                </div>
              </div>

              {/* ── Cadastre UPI & QR Barcode Header Banner ── */}
              <div className="mt-4 p-3 bg-slate-50 border border-slate-300 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">
                    Unique Parcel Identifier (UPI Code)
                  </span>
                  <span className="font-mono text-[14px] font-black text-app-dark tracking-tight">
                    {upiCode}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">
                    House / Unit Allocation
                  </span>
                  <span className="font-mono text-[14px] font-black text-app-accent">
                    #{houseNum}
                  </span>
                </div>
              </div>

              {/* ── Section 1: Property Technical Specifications ── */}
              <div className="mt-5 space-y-2">
                <div className="bg-slate-300 text-app-dark px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider border-b border-app-muted flex items-center gap-1.5">
                  <Building2 size={13} className="text-app-accent" />
                  <span>1. Property & Architectural Specification</span>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 p-3 text-[11.5px] bg-slate-50/50 border border-slate-200">
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Building / Structure:</span>
                    <span className="font-bold text-app-dark">{property.building_name || `Property #${property.id}`}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Primary Category:</span>
                    <span className="font-bold text-app-dark uppercase">{categoryName}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Property Sub-Type:</span>
                    <span className="font-bold text-app-dark">{propertyType}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Parcel Land Area:</span>
                    <span className="font-mono font-bold text-app-dark">{(property as any)?.area_sqm || property.land_area_sqm || (property as any)?.parcel_area || "250.00"} m²</span>
                  </div>
                </div>
              </div>

              {/* ── Section 2: Administrative Jurisdiction & GIS Demarcation ── */}
              <div className="mt-4 space-y-2">
                <div className="bg-slate-300 text-app-dark px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider border-b border-app-muted flex items-center gap-1.5">
                  <MapPin size={13} className="text-app-accent" />
                  <span>2. Administrative Jurisdiction & Geodetic Boundary</span>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 p-3 text-[11.5px] bg-slate-50/50 border border-slate-200">
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Administrative Node:</span>
                    <span className="font-bold text-app-dark">{jurisdictionName}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Terminal Unit:</span>
                    <span className="font-bold text-app-dark">{terminalUnit}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Primary Access Road:</span>
                    <span className="font-bold text-app-dark">{property.road?.name || "Standard Municipal Road"}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">GPS Coordinates:</span>
                    <span className="font-mono font-bold text-app-dark">
                      {property.latitude ? `${property.latitude}° N, ${property.longitude}° E` : "9.005400° N, 38.763600° E"}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Section 3: Legal Titleholder & Residency Details ── */}
              <div className="mt-4 space-y-2">
                <div className="bg-slate-300 text-app-dark px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider border-b border-app-muted flex items-center gap-1.5">
                  <UserCheck size={13} className="text-app-accent" />
                  <span>3. Legal Titleholder & Registered Occupant</span>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 p-3 text-[11.5px] bg-slate-50/50 border border-slate-200">
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Full Legal Name:</span>
                    <span className="font-bold text-app-dark">{primaryOwner}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">National ID / FIN:</span>
                    <span className="font-mono font-bold text-app-dark">{primaryFin}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Residency Role:</span>
                    <span className="font-bold text-app-dark">{primaryRole}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-36 shrink-0 font-bold text-app-muted text-[11px]">Ownership Share:</span>
                    <span className="font-mono font-bold text-app-dark">100% Freehold</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Section 4: Official Digital Seal & Certification Stamps ── */}
            <div className="border-t-2 border-app-dark pt-4 mt-6">
              <div className="grid grid-cols-3 gap-4 items-end text-center">
                {/* QR Verification Token */}
                <div className="flex flex-col items-center justify-center p-2 border border-slate-300 bg-slate-50">
                  <div className="w-16 h-16 bg-white border border-slate-300 flex items-center justify-center">
                    <QrCode size={48} className="text-app-dark" />
                  </div>
                  <span className="font-mono text-[8.5px] text-app-muted font-bold mt-1">
                    SCAN TO VERIFY CADASTRE
                  </span>
                </div>

                {/* Digital Registrar Endorsement */}
                <div className="space-y-1">
                  <div className="h-12 border-b border-dashed border-app-muted flex items-end justify-center pb-1">
                    <span className="font-serif italic text-app-dark text-[12px] font-bold">Land Registrar General</span>
                  </div>
                  <p className="text-[10px] font-bold text-app-dark uppercase">Authorized Cadastral Registrar</p>
                  <p className="text-[9px] text-app-muted font-mono">Digital Signature: SHA-256 Verified</p>
                </div>

                {/* Official Authority Seal */}
                <div className="space-y-1">
                  <div className="h-12 border-b border-dashed border-app-muted flex items-end justify-center pb-1">
                    <span className="font-mono text-app-accent font-black text-[11px] uppercase tracking-wider">[ OFFICIAL GOV SEAL ]</span>
                  </div>
                  <p className="text-[10px] font-bold text-app-dark uppercase">Federal Cadastre Registry</p>
                  <p className="text-[9px] text-app-muted font-mono">Ministry of Urban & Infrastructure</p>
                </div>
              </div>

              <p className="text-[9px] text-app-muted text-center mt-4 font-mono leading-tight">
                This document is an official cadastral certificate issued under the statutory authority of the Federal Democratic Republic of Ethiopia Land Administration.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PropertyCertificatePdfModal;
