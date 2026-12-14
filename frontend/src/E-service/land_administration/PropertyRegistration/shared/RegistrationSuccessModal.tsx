import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Printer, X, User, Building2, ShieldCheck, ArrowRight, MapPin, Phone, IdCard } from "lucide-react";
import { useRef, useEffect, useState } from "react";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import { useTrilingual } from "@/store/useLanguageStore";

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: any;
  ownerData?: any;
}

export default function RegistrationSuccessModal({
  isOpen,
  onClose,
  property,
  ownerData,
}: SuccessModalProps) {
  const { t } = useTrilingual();
  const [, setDigitalId] = useState<{ username: string; pin: string } | null>(null);
  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = (systemRoot?.name || "GELAN").toUpperCase();

  const draftAppCode = property?.id ? `APP-${String(property.id).padStart(6, '0')}` : '';
  const hasAttachedResident = Boolean(ownerData?.attached_resident_id && String(ownerData.attached_resident_id).trim().length > 0);
  const isScenario2 = hasAttachedResident || ownerData?.residency_scenario === 'intra_city_resident';
  const isExternal = ownerData?.residency_scenario === 'external_commuter';

  useEffect(() => {
    if (ownerData?.fayda_fin) {
      fetch(`/api/digital-identities/lookup/${ownerData.fayda_fin}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.digital_id_number && data?.pin) {
            setDigitalId({ username: data.digital_id_number, pin: data.pin });
          }
        })
        .catch(() => {});
    }
  }, [ownerData]);

  const propertyType = property?.property_type?.name || property?.type || 'Residential Property';
  const propertyNumber = property?.property_number_formatted || property?.property_number || String(property?.id || '0000');
  const terminalCode = property?.jurisdiction_snapshot?.jurisdiction_code_at_registration || (property as any)?.terminal_code || '';
  const terminalName = property?.jurisdiction_snapshot?.jurisdiction_name_at_registration || (property as any)?.terminal_name || 'Terminal Unit';
  const kebeleName = property?.jurisdiction_snapshot?.parent_name_at_registration || 'Gelan Sub-city';
  const fullCode = property?.full_code || `ET-OR-GL-01-02-${propertyNumber}`;

  const ownerFullName = ownerData
    ? `${ownerData.first_name || ''} ${ownerData.middle_name || ''} ${ownerData.last_name || ''}`.trim()
    : 'Primary Property Stakeholder';

  const handlePrint = () => {
    const windowPrint = window.open('', '', 'left=0,top=0,width=860,height=1000,toolbar=0,scrollbars=0,status=0');
    if (!windowPrint) return;

    windowPrint.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cadastral Property Registration Receipt - ${draftAppCode || fullCode}</title>
          <meta charset="utf-8" />
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=JetBrains+Mono:wght@400;600;700;800&display=swap');
            
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Inter', sans-serif;
              color: #062645;
              background: #ffffff;
              display: flex;
              justify-content: center;
              padding: 24px;
            }

            .intake-card {
              width: 380px;
              border: 1.5px dashed #062645;
              padding: 20px;
              background: #ffffff;
              position: relative;
            }

            .card-header {
              text-align: center;
              border-bottom: 1.5px solid #062645;
              padding-bottom: 12px;
              margin-bottom: 14px;
            }

            .gov-sup {
              font-size: 8.5px;
              font-weight: 800;
              letter-spacing: 0.15em;
              text-transform: uppercase;
              color: #64748b;
            }

            .gov-title {
              font-size: 13.5px;
              font-weight: 900;
              text-transform: uppercase;
              color: #062645;
              margin: 2px 0 1px 0;
            }

            .gov-badge {
              font-size: 9.5px;
              font-weight: 800;
              letter-spacing: 0.08em;
              text-transform: uppercase;
              color: ${isScenario2 ? '#059669' : '#C1121F'};
            }

            .code-box {
              background: #fffdfa;
              border: 1.5px solid ${isScenario2 ? '#059669' : '#C1121F'};
              padding: 12px 14px;
              text-align: center;
              margin-bottom: 14px;
            }

            .code-label {
              font-size: 8.5px;
              font-weight: 800;
              letter-spacing: 0.18em;
              text-transform: uppercase;
              color: ${isScenario2 ? '#059669' : '#C1121F'};
            }

            .code-number {
              font-family: 'JetBrains Mono', monospace;
              font-size: 22px;
              font-weight: 900;
              letter-spacing: 0.05em;
              color: #062645;
              margin: 3px 0;
            }

            .info-grid {
              border-top: 1px solid #e2e8f0;
              border-bottom: 1px solid #e2e8f0;
              padding: 10px 0;
              margin-bottom: 12px;
            }

            .info-row {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              padding: 3px 0;
            }

            .info-label {
              font-weight: 600;
              color: #64748b;
              text-transform: uppercase;
              font-size: 9px;
            }

            .info-value {
              font-weight: 800;
              color: #062645;
              text-align: right;
            }

            .info-mono {
              font-family: 'JetBrains Mono', monospace;
              font-size: 10px;
            }

            .notice-box {
              background: #f8fafc;
              border-left: 3px solid ${isScenario2 ? '#059669' : '#062645'};
              padding: 8px 10px;
              font-size: 9.5px;
              color: #334155;
              line-height: 1.35;
              margin-bottom: 12px;
            }

            .footer-row {
              display: flex;
              justify-content: space-between;
              font-size: 8px;
              color: #94a3b8;
              font-family: 'JetBrains Mono', monospace;
              text-transform: uppercase;
              padding-top: 6px;
            }

            @media print {
              body { padding: 0; }
              .intake-card { border: 1.5px dashed #062645; }
            }
          </style>
        </head>
        <body>
          <div class="intake-card">
            <!-- Header -->
            <div class="card-header">
              <div class="gov-sup">${jurisdictionName} CITY ADMINISTRATION • LAND BUREAU</div>
              <div class="gov-title">Cadastral Property Registration Receipt</div>
              <div class="gov-badge">Official Municipal Cadastre Application Reference</div>
            </div>

            <!-- Prominent App Code / Tracking Reference -->
            <div class="code-box">
              <div class="code-label">Cadastral Application Tracking Code</div>
              <div class="code-number">${draftAppCode || fullCode}</div>
              <div style="font-size: 9px; color: #64748b; font-weight: 600;">OFFICIAL MUNICIPAL CADASTRE SUBMISSION REFERENCE</div>
            </div>

            <!-- Essential Info -->
            <div class="info-grid">
              <div class="info-row">
                <span class="info-label">Citizen / Owner</span>
                <span class="info-value">${ownerFullName}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Fayda National ID</span>
                <span class="info-value info-mono">${ownerData?.fayda_fin || 'FIN ON FILE'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Property Asset</span>
                <span class="info-value">${propertyType} #${propertyNumber}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Location / Kebele</span>
                <span class="info-value">${terminalName} · ${kebeleName}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Residency Status</span>
                <span class="info-value">${isScenario2 ? 'In-City Secondary Holding' : isExternal ? 'External Commuter Holding' : 'Primary On-Site Household Domicile'}</span>
              </div>
            </div>

            <!-- Prompt Instruction -->
            <div class="notice-box">
              <strong>Status:</strong> Property registration submitted successfully. Application is queued for <strong>Land Administration Verification &amp; Cadastral Endorsement</strong> in the municipal verification portal.
            </div>

            <!-- Footer Meta -->
            <div class="footer-row">
              <span>DATE: ${new Date().toLocaleDateString('en-GB')}</span>
              <span>TRACKING: CAD-${property?.id || '00'}</span>
            </div>
          </div>
          <script>window.onload = () => { window.print(); setTimeout(() => window.close(), 500); };</script>
        </body>
      </html>
    `);
    windowPrint.document.close();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-app-dark/75 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            className="relative bg-white w-full max-w-[540px] shadow-2xl overflow-hidden rounded-none border border-app-dark"
          >
            {/* Navy Header with Architectural Grid Pattern */}
            <div className="bg-app-dark px-6 py-6 text-white text-center relative border-b border-app-dark overflow-hidden">
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "radial-gradient(var(--color-app-light, #FDF0D5) 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
              <div className="absolute top-4 right-4 z-10">
                <button
                  onClick={onClose}
                  className="text-white/60 hover:text-white transition-colors cursor-pointer p-1"
                  title={t("Close", "ዝጋ", "Cufi")}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Green Pulse Success Badge */}
              <div className="w-13 h-13 bg-app-success/20 flex items-center justify-center mx-auto mb-3 border border-app-success/40 rounded-none relative">
                <CheckCircle2 size={26} className="text-app-success" />
              </div>

              <h2 className="text-[18px] font-black uppercase tracking-tight text-white">
                {t("Property Registration Successful", "የይዞታ ምዝገባ በተሳካ ሁኔታ ተጠናቋል", "Galmeen Qabeenyaa Milkaa'eera")}
              </h2>
              <p className="text-app-light text-[10.5px] font-bold uppercase tracking-widest mt-1">
                {t("Official Municipal Cadastre Record Established", "ይፋዊ የማዘጋጃ ቤት ካዳስተር መዝገብ ተቋቁሟል", "Galmeen Kaadaastaraa Qophaa'eera")}
              </p>
            </div>

            {/* Modal Body Content */}
            <div className="p-6 space-y-5">
              {/* CADASTRAL SUBMISSION TRACKING CARD */}
              <div className="bg-[#fffdfa] border-2 border-dashed border-app-dark/30 p-4 text-center rounded-none shadow-2xs">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-app-dark text-white text-[9px] font-black uppercase tracking-widest mb-1.5 rounded-none">
                  <ShieldCheck size={11} className="text-app-success" />
                  {isScenario2
                    ? t("Cadastral Application • In-City Secondary Holding", "የካዳስተር ማመልከቻ • በከተማ ውስጥ ተጨማሪ ይዞታ", "Iyyannoo Kaadaastaraa • Qabeenya Dabalataa")
                    : isExternal
                    ? t("Cadastral Application • External Commuter Holding", "የካዳስተር ማመልከቻ • የውጭ ባለይዞታ", "Iyyannoo Kaadaastaraa • Abbaa Qabeenyaa Alaa")
                    : t("Cadastral Application • Primary On-Site Domicile", "የካዳስተር ማመልከቻ • ዋና መኖሪያ ይዞታ", "Iyyannoo Kaadaastaraa • Mana Jireenyaa Duraa")}
                </span>
                <p className="text-[26px] font-black text-app-dark font-mono leading-none tracking-tight">
                  {draftAppCode || fullCode}
                </p>
                <p className="text-[10.5px] text-app-muted font-bold mt-2 uppercase tracking-wide leading-relaxed">
                  {t(
                    "Submitted and queued for Land Administration review and cadastral boundary verification.",
                    "ለይዞታ ማረጋገጫ እና ለካዳስተር ድንበር ምርመራ ወደ መሬት አስተዳደር ተልኳል።",
                    "Mirkaneessa mirga qabiyyee fi daangaa lafaatiif dhiyaateera."
                  )}
                </p>
              </div>

              {/* Specifications Sheet */}
              <div className="space-y-3 bg-white border border-slate-200 p-4 rounded-none">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-slate-100 text-app-accent flex items-center justify-center shrink-0 border border-slate-200">
                    <Building2 size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black text-app-muted uppercase tracking-wider">{t("Property & Parcel", "ይዞታ እና ቦታ", "Qabeenya fi Lafaa")}</span>
                      <span className="text-[9px] font-mono font-bold text-app-dark">#{propertyNumber}</span>
                    </div>
                    <p className="text-[12px] font-black text-app-dark truncate">
                      {propertyType}
                    </p>
                    <p className="text-[10.5px] text-app-muted font-medium flex items-center gap-1 mt-0.5">
                      <MapPin size={11} className="text-app-accent shrink-0" />
                      <span>{terminalName} {terminalCode ? `(${terminalCode})` : ''} · {kebeleName}</span>
                    </p>
                  </div>
                </div>

                {ownerData && (
                  <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
                    <div className="w-8 h-8 bg-slate-100 text-app-dark flex items-center justify-center shrink-0 border border-slate-200">
                      {isScenario2 ? <IdCard size={16} className="text-emerald-700" /> : <User size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black text-app-muted uppercase tracking-wider">
                          {isScenario2 ? t("Attached Verified Citizen", "የተገናኘ የተረጋገጠ ዜጋ", "Lammii Walqabate") : t("Primary Stakeholder", "ዋና ባለድርሻ", "Qooda Fudhataa")}
                        </span>
                        <span className="text-[9px] font-mono font-bold text-app-accent">{ownerData.fayda_fin || 'FIN ON FILE'}</span>
                      </div>
                      <p className="text-[12px] font-black text-app-dark truncate">
                        {ownerFullName}
                      </p>
                      <p className="text-[10.5px] text-app-muted font-medium flex items-center gap-1 mt-0.5">
                        <Phone size={11} className="text-app-muted shrink-0" />
                        <span>{ownerData.phone || t("No phone recorded", "ስልክ አልተመዘገበም", "Bilbilli hin galmoofne")}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border border-slate-300 text-app-dark text-[11px] font-black uppercase tracking-wider hover:bg-slate-50 transition-all rounded-none cursor-pointer shadow-2xs"
                >
                  <Printer size={15} className="text-app-dark" />
                  <span>{t("Print Registration Receipt", "የምዝገባ ደረሰኝ አትም", "Nagahee Maxxansi")}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-app-accent text-white text-[11px] font-black uppercase tracking-wider hover:bg-app-accent-dark transition-all rounded-none cursor-pointer shadow-xs"
                >
                  <span>{t("Done & Continue", "ተጠናቋል ቀጥል", "Xumuramee Itti Fufi")}</span>
                  <ArrowRight size={14} className="text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
