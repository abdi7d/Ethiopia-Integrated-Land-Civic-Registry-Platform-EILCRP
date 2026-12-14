import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Printer, X, ShieldCheck, Key, User, QrCode, ArrowRight, Copy, Loader2, Check } from "lucide-react";
import { useState } from "react";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import { useTrilingual } from "@/store/useLanguageStore";
import toast from "react-hot-toast";

interface ApprovalSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    property: any;
    resident: any;
    credentials?: {
      username: string;
      pin: string;
    };
    digital_id_number?: string;
    digital_identity_id?: string | number;
  };
}

export default function ApprovalSuccessModal({
  isOpen,
  onClose,
  data,
}: ApprovalSuccessModalProps) {
  const { t } = useTrilingual();
  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = (systemRoot?.name || "GELAN").toUpperCase();
  const [isPrinting, setIsPrinting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const digitalId = data?.digital_identity_id || data?.property?.primary_membership_id || data?.property?.digital_identity_id;

  const residentName = data?.resident 
    ? `${data.resident.first_name || ''} ${data.resident.middle_name || ''} ${data.resident.last_name || ''}`.trim()
    : 'Authenticated Resident';

  const handlePrintSlip = () => {
    setIsPrinting(true);
    try {
      // Remove any existing print frame
      const oldFrame = document.getElementById("credential-slip-frame");
      if (oldFrame) {
        oldFrame.remove();
      }

      const currentDate = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      const portalUrl = `${window.location.origin}/la/property-portal`;

      const slipHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Oromia Regional Government — Citizen Portal Activation Notice</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 15mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { background: #ffffff; color: #1e293b; padding: 0; font-size: 10pt; line-height: 1.5; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    
    /* ── Oromia Regional Flag Strip (Red, White, Black) ── */
    .oromia-flag { display: flex; height: 6px; width: 100%; margin-bottom: 20px; border-bottom: 1px solid #cbd5e1; }
    .flag-red { flex: 1; background: #dc2626; }
    .flag-white { flex: 1; background: #ffffff; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
    .flag-black { flex: 1; background: #000000; }

    /* ── Official Letterhead Header ── */
    .letterhead { text-align: center; margin-bottom: 18px; padding-bottom: 12px; border-bottom: 2px solid #000000; }
    .region-title { font-size: 11pt; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 2px; }
    .bureau-title { font-size: 14pt; font-weight: 900; color: #000000; text-transform: uppercase; letter-spacing: 1px; margin-top: 2px; }
    .doc-meta-line { font-size: 8.5pt; font-weight: 700; color: #64748b; text-transform: uppercase; margin-top: 6px; }

    /* ── Document Title ── */
    .doc-headline { font-size: 12pt; font-weight: 900; color: #000000; text-transform: uppercase; margin-bottom: 14px; letter-spacing: 0.5px; border-left: 4px solid #dc2626; padding-left: 10px; }

    .salutation { font-size: 10.5pt; font-weight: 900; color: #000000; margin-bottom: 8px; }
    .body-paragraph { font-size: 9.5pt; color: #334155; margin-bottom: 18px; text-align: justify; }

    /* ── Credentials Display (Clean Tonal Panel, NO Cards/Borders) ── */
    .cred-panel { background: #f8fafc; padding: 14px 18px; margin-bottom: 20px; border-left: 4px solid #000000; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
    .cred-panel-title { font-size: 8.5pt; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 10px; }
    
    .cred-item { display: flex; align-items: baseline; margin-bottom: 8px; }
    .cred-item:last-child { margin-bottom: 0; }
    .cred-lbl { width: 220px; font-size: 9pt; font-weight: 800; color: #475569; text-transform: uppercase; flex-shrink: 0; }
    .cred-val { font-size: 11pt; font-weight: 900; font-family: 'Courier New', monospace; color: #000000; word-break: break-all; }
    .pin-val { font-size: 15pt; color: #059669; font-weight: 900; }

    /* ── Single-Column Cadastre Summary Specification (NO Columns, Full Single Page) ── */
    .summary-section { margin-bottom: 20px; }
    .summary-title { font-size: 9pt; font-weight: 900; color: #000000; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; padding-bottom: 4px; border-bottom: 1.5px solid #000000; }
    
    .summary-list { display: flex; flex-direction: column; gap: 8px; }
    .summary-row { display: flex; align-items: baseline; padding-bottom: 6px; border-bottom: 1px dashed #e2e8f0; }
    .summary-row:last-child { border-bottom: none; }
    .summary-lbl { width: 220px; font-size: 8.5pt; font-weight: 800; color: #64748b; text-transform: uppercase; flex-shrink: 0; }
    .summary-val { font-size: 9.5pt; font-weight: 900; color: #000000; }

    /* ── Security Instructions List ── */
    .instructions-block { margin-bottom: 24px; background: #fff; padding-top: 4px; }
    .instructions-title { font-size: 9pt; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
    .instructions-list { list-style: disc; padding-left: 18px; color: #334155; font-size: 9pt; }
    .instructions-list li { margin-bottom: 4px; }

    /* ── Official Signatures Row (Guaranteed Single Page) ── */
    .signature-row { display: flex; justify-content: space-between; margin-top: 25px; padding-top: 12px; border-top: 1px solid #cbd5e1; page-break-inside: avoid; }
    .sig-block { width: 42%; text-align: center; }
    .sig-line-space { border-top: 1.5px solid #000000; margin-top: 35px; margin-bottom: 4px; }
    .sig-label { font-size: 8pt; font-weight: 900; color: #000000; text-transform: uppercase; }
  </style>
</head>
<body>
  <!-- Oromia Regional Flag Strip (Red, White, Black) -->
  <div class="oromia-flag">
    <div class="flag-red"></div>
    <div class="flag-white"></div>
    <div class="flag-black"></div>
  </div>

  <!-- Government Letterhead Header -->
  <div class="letterhead">
    <div class="region-title">NATIONAL REGIONAL STATE OF OROMIA</div>
    <div class="bureau-title">${jurisdictionName} LAND ADMINISTRATION BUREAU</div>
    <div class="doc-meta-line">Official Activation Ref: ${data?.property?.full_code || 'ACT-' + data?.property?.id} | Date: ${currentDate}</div>
  </div>

  <!-- Main Document Title -->
  <div class="doc-headline">CITIZEN PORTAL ACCOUNT ACTIVATION NOTICE</div>

  <div class="salutation">Dear ${residentName},</div>

  <div class="body-paragraph">
    We are pleased to inform you that your property registration for Cadastral Code <strong>${data?.property?.full_code || 'APP-' + data?.property?.id}</strong> has been officially verified and activated in the Land Cadastre System of Oromia Region. Below are your confidential credentials to access your online citizen portal.
  </div>

  <!-- Confidential Credentials Panel -->
  <div class="cred-panel">
    <div class="cred-panel-title">● Confidential Portal Access Credentials</div>
    <div class="cred-item">
      <div class="cred-lbl">Citizen Portal Web Link:</div>
      <div class="cred-val" style="font-family: sans-serif; font-size: 9.5pt; color: #2563eb;">${portalUrl}</div>
    </div>
    <div class="cred-item">
      <div class="cred-lbl">Username (Property Code):</div>
      <div class="cred-val">${data?.credentials?.username || data?.property?.full_code || '—'}</div>
    </div>
    <div class="cred-item">
      <div class="cred-lbl">Initial Security PIN Password:</div>
      <div class="cred-val pin-val">${data?.credentials?.pin || '—'}</div>
    </div>
  </div>

  <!-- Single-Column Property Cadastre Summary (No Grid Columns, Single Page) -->
  <div class="summary-section">
    <div class="summary-title">Property &amp; Owner Cadastre Summary</div>
    <div class="summary-list">
      <div class="summary-row">
        <div class="summary-lbl">Registered Property Owner:</div>
        <div class="summary-val">${residentName}</div>
      </div>
      <div class="summary-row">
        <div class="summary-lbl">National Resident ID:</div>
        <div class="summary-val" style="font-family: monospace;">${data?.digital_id_number || (digitalId ? 'DIG-' + digitalId : '—')}</div>
      </div>
      <div class="summary-row">
        <div class="summary-lbl">Cadastral Property Code:</div>
        <div class="summary-val" style="font-family: monospace;">${data?.property?.full_code || '—'}</div>
      </div>
      <div class="summary-row">
        <div class="summary-lbl">Property Category &amp; Type:</div>
        <div class="summary-val">${data?.property?.property_type?.name || 'Residential Private House'}</div>
      </div>
      <div class="summary-row">
        <div class="summary-lbl">Cadastre Verification Status:</div>
        <div class="summary-val" style="color: #059669; font-weight: 900;">● Active &amp; Certified in Cadastre</div>
      </div>
      <div class="summary-row">
        <div class="summary-lbl">Issuing Bureau Office:</div>
        <div class="summary-val">${jurisdictionName} Subcity Bureau</div>
      </div>
    </div>
  </div>

  <!-- Next Steps & Security Instructions -->
  <div class="instructions-block">
    <div class="instructions-title">Security Instructions for Owner</div>
    <ul class="instructions-list">
      <li>Visit the Citizen Property Portal at <u>${portalUrl}</u> and log in using your credentials above.</li>
      <li>Change your initial PIN password immediately upon your first login.</li>
      <li>Manage household residents, view digital property titles, and access municipal services online.</li>
      <li>Keep this official document in a safe place. Do not share your security PIN with unauthorized persons.</li>
    </ul>
  </div>

  <!-- Official Signatures (Guaranteed Single Page) -->
  <div class="signature-row">
    <div class="sig-block">
      <div class="sig-line-space"></div>
      <div class="sig-label">Authorized Land Registrar Stamp &amp; Signature</div>
    </div>
    <div class="sig-block">
      <div class="sig-line-space"></div>
      <div class="sig-label">Property Owner Acknowledgement Signature</div>
    </div>
  </div>
</body>
</html>
      `;

      // Create isolated invisible iframe so ONLY the single-page notice prints
      const iframe = document.createElement("iframe");
      iframe.id = "credential-slip-frame";
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.style.visibility = "hidden";
      document.body.appendChild(iframe);

      const frameWin = iframe.contentWindow;
      const frameDoc = frameWin?.document;

      if (frameDoc && frameWin) {
        frameDoc.open();
        frameDoc.write(slipHtml);
        frameDoc.close();

        setTimeout(() => {
          frameWin.focus();
          frameWin.print();
        }, 300);
      }
    } catch (e: any) {
      console.error("Print slip error:", e);
      toast.error("Failed to generate printable activation notice.");
    } finally {
      setIsPrinting(false);
    }
  };

  const copyToClipboard = (text: string, fieldLabel: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldLabel);
    toast.success(`${fieldLabel} copied to clipboard!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-app-dark/85 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative bg-white w-full max-w-[540px] shadow-2xl overflow-hidden rounded-none border border-app-muted/40 text-app-dark"
          >
            {/* ── Modal Header (Navy Hero with SVG Grid) ── */}
            <div className="bg-app-dark px-6 py-6 text-white text-center relative border-b border-app-muted/30 overflow-hidden">
              {/* Architectural Grid Background */}
              <div 
                className="absolute inset-0 opacity-10 pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(#fff 1px, transparent 1px)`,
                  backgroundSize: '16px 16px'
                }}
              />

              <button 
                onClick={onClose} 
                className="absolute top-4 right-4 text-app-muted hover:text-white transition-colors cursor-pointer z-10"
              >
                <X size={18} />
              </button>

              <div className="w-13 h-13 bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center mx-auto mb-3 rounded-none relative z-10">
                <ShieldCheck size={30} />
              </div>

              <h2 className="text-[18px] font-black uppercase tracking-wider text-white relative z-10">
                {t("PROPERTY ACTIVATED", "ይዞታው ጸድቋል", "QABEENYI HOJIIRRA OOLEERA")}
              </h2>
              <p className="text-app-muted text-[10px] font-bold uppercase tracking-widest mt-1 relative z-10">
                {t("PROPERTY VERIFIED & CADASTRE ACTIVATED", "ይዞታው ተረጋግጧል እና ካዳስተር ነቅቷል", "MIRKANEESSI QABEENYAA XUMURAMEERA")} — {jurisdictionName}
              </p>
            </div>

            {/* ── Modal Body ── */}
            <div className="p-6 space-y-4">
              
              {/* ── Portal Credentials Box ── */}
              {data?.credentials && (
                <div className="bg-app-dark text-white p-4 rounded-none border border-app-muted/30 shadow-md">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Key size={14} className="text-emerald-400" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-app-muted">
                        {t("Citizen Portal Login Credentials", "የዜጎች ፖርታል መግቢያ መረጃ", "Ragaa Seensaa Saayitii Lammiilee")}
                      </p>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-emerald-500/30">
                      ● {t("Credentials Live", "መረጃው ነቁ ነው", "Ragaan Hojiirra Jira")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Username */}
                    <div className="bg-app-dark/70 p-2.5 border border-app-muted/20 relative group">
                      <p className="text-[8.5px] font-bold text-app-muted uppercase tracking-wider mb-1">
                        {t("Username (Property Cadastre)", "የተጠቃሚ ስም (የይዞታ ካዳስተር)", "Maqaa Fayyadamaa (Kaadaastara)")}
                      </p>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[12.5px] font-black font-mono tracking-wider text-white truncate">
                          {data.credentials.username}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(data.credentials!.username, "Username")}
                          className="p-1 text-app-muted hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                          title="Copy Username"
                        >
                          {copiedField === "Username" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </div>

                    {/* PIN Password */}
                    <div className="bg-app-dark/70 p-2.5 border border-app-muted/20 relative group">
                      <p className="text-[8.5px] font-bold text-app-muted uppercase tracking-wider mb-1">
                        {t("PIN Password", "የደህንነት ፒን (PIN)", "Jecha Iccitii PIN")}
                      </p>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[14px] font-black font-mono tracking-widest text-emerald-400">
                          {data.credentials.pin}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(data.credentials!.pin, "PIN Password")}
                          className="p-1 text-app-muted hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                          title="Copy PIN Password"
                        >
                          {copiedField === "PIN Password" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Cadastre & Resident Summary Grid ── */}
              <div className="grid grid-cols-2 gap-3">
                {/* Authenticated Resident */}
                <div className="p-3 bg-slate-100 border-l-[3.5px] border-app-muted text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <User size={13} className="text-app-dark" />
                    <p className="text-[8.5px] font-black text-app-muted uppercase tracking-widest">
                      {t("Registered Owner", "የተመዘገበ ባለይዞታ", "Abbaa Qabeenyaa Galmaa'e")}
                    </p>
                  </div>
                  <p className="text-[12px] font-bold text-app-dark truncate">
                    {residentName}
                  </p>
                  <p className="text-[10px] text-app-success font-mono font-bold mt-0.5 truncate">
                    {data?.digital_id_number ? `ID: ${data.digital_id_number}` : (data?.resident?.fayda_fin ? `Fayda: ${data.resident.fayda_fin}` : 'Authenticated')}
                  </p>
                </div>

                {/* Active Property */}
                <div className="p-3 bg-slate-100 border-l-[3.5px] border-app-muted text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <QrCode size={13} className="text-app-dark" />
                    <p className="text-[8.5px] font-black text-app-muted uppercase tracking-widest">
                      {t("Active Cadastre Code", "ንቁ የካዳስተር ኮድ", "Koodii Kaadaastaraa")}
                    </p>
                  </div>
                  <p className="text-[12px] font-mono font-bold text-app-dark truncate">
                    {data?.property?.full_code || `APP-${String(data?.property?.id || '').padStart(6, '0')}`}
                  </p>
                  <p className="text-[10px] text-app-success font-bold uppercase mt-0.5">
                    ● {t("Cadastre Active & Verified", "ካዳስተር የጸደቀ እና ንቁ", "Kaadaastara Hojiirra Jiru")}
                  </p>
                </div>
              </div>

              {/* ── Modal Action Buttons ── */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrintSlip}
                  disabled={isPrinting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-app-dark hover:bg-black text-white text-[11px] font-black uppercase tracking-wider transition-all rounded-none cursor-pointer shadow-xs border border-app-muted/30 disabled:opacity-50"
                >
                  {isPrinting ? (
                    <>
                      <Loader2 size={15} className="animate-spin text-emerald-400" />
                      <span>{t("Preparing Notice...", "ማስታወቂያ በመዘጋጀት ላይ...", "Qophaa'aa Jira...")}</span>
                    </>
                  ) : (
                    <>
                      <Printer size={15} className="text-emerald-400" />
                      <span>{t("Print Activation Notice", "የማረጋገጫ ማስታወቂያ አትም", "Beeksisa Maxxansi")}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider transition-all rounded-none cursor-pointer shadow-xs"
                >
                  <span>{t("OK & Close", "እሺ & ዝጋ", "Tole & Cufi")}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
