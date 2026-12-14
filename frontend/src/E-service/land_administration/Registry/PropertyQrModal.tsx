import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode, X, Download, Printer, Copy, Check, RefreshCw, Lock, ShieldAlert,
} from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { propertyApi } from '@/api/properties';
import { useTrilingual } from '@/store/useLanguageStore';

interface PropertyQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: number;
  fullCode: string;
  qrToken?: string;
  qrImageUrl?: string | null;
  categoryName?: string;
  propertyType?: string;
  fullAddress?: string;
  jurisdiction?: string;
  status?: string;
}

export default function PropertyQrModal({
  isOpen,
  onClose,
  propertyId,
  fullCode,
  qrToken,
  qrImageUrl: initialQrUrl,
  fullAddress,
  status = "active",
}: PropertyQrModalProps) {
  const { t } = useTrilingual();
  const queryClient = useQueryClient();
  const [qrUrl, setQrUrl] = useState<string | null>(initialQrUrl ?? null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const plaquePreviewRef = useRef<HTMLDivElement>(null);

  const isActivated = status === "active";

  const scanUrl = qrToken
    ? `${window.location.origin}/la/verify/${qrToken}`
    : `${window.location.origin}/la/verify/${fullCode}`;

  const fallbackQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=700x700&data=${encodeURIComponent(scanUrl)}&color=062645&bgcolor=ffffff`;
  const effectiveQrUrl = qrUrl || fallbackQrUrl;
  const jurisdictionPath = fullCode || fullAddress || scanUrl;

  const regenMutation = useMutation({
    mutationFn: () => propertyApi.regenerateQr(propertyId),
    onSuccess: (data) => {
      const newUrl = (data as any).qr_image_url || (data as any).qr_url || null;
      setQrUrl(newUrl);
      toast.success(t("QR code regenerated", "QR ኮድ እንደገና ተፈጥሯል", "Koodiin QR irra deebiin uumameera"));
      queryClient.invalidateQueries({ queryKey: ['property-360', propertyId] });
    },
    onError: () => toast.error(t("Failed to regenerate QR code", "QR ኮድ ማመንጨት አልተሳካም", "Koodii QR uumuun hin milkoofne")),
  });

  const handleCopyToken = () => {
    if (!jurisdictionPath) return;
    navigator.clipboard.writeText(jurisdictionPath);
    setCopiedToken(true);
    toast.success(t("Cadastre path copied to clipboard", "የካዳስተር መለያ ተቀድቷል", "Koodiin kaadaastaraa garagalfameera"));
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleDownloadPlaquePng = async () => {
    if (!isActivated) {
      toast.error(t("Cannot download QR plaque for unverified property", "ላልተረጋገጠ ይዞታ ሰሌዳ ማውረድ አይቻልም", "Qabeenya hin mirkanoofneef waraqaa buusuun hin danda'amu"));
      return;
    }
    setDownloadingPng(true);
    const toastId = toast.loading(t("Rendering Door Plate PNG...", "የበር ሰሌዳ PNG በማዘጋጀት ላይ...", "Waraqaa Balbalaa PNG Qopheessaa Jira..."));

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      const width = 1000;
      const height = 1150;
      canvas.width = width;
      canvas.height = height;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.lineWidth = 10;
      ctx.strokeStyle = '#062645';
      ctx.strokeRect(5, 5, width - 10, height - 10);

      const qrImg = new Image();
      qrImg.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => {
          if (qrImg.src !== fallbackQrUrl) {
            qrImg.src = fallbackQrUrl;
          } else {
            reject(new Error('Failed to load QR image for rendering'));
          }
        };
        qrImg.src = effectiveQrUrl;
      });

      const qrSize = 740;
      const qrX = (width - qrSize) / 2;
      const qrY = 60;

      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(60, 850);
      ctx.lineTo(width - 60, 850);
      ctx.stroke();

      ctx.fillStyle = '#C1121F';
      ctx.fillRect((width - 80) / 2, 848, 80, 7);

      const boxW = width - 100;
      const boxH = 160;
      const boxX = 50;
      const boxY = 890;

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = '#062645';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = '#C1121F';
      ctx.fillRect(boxX, boxY, boxW, 8);

      ctx.fillStyle = '#062645';
      ctx.font = '900 38px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(jurisdictionPath, width / 2, boxY + boxH / 2 + 4);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `Door-Plate-${fullCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(t("Door Plate PNG downloaded!", "የበር ሰሌዳ PNG ወርዷል!", "PNGn Buufameera!"), { id: toastId });
    } catch (err: any) {
      toast.error(err.message || t("Failed to render PNG plate", "የሰሌዳ ምስል ማመንጨት አልተሳካም", "Fakkii uumuun hin milkoofne"), { id: toastId });
    } finally {
      setDownloadingPng(false);
    }
  };

  const handlePrintDoorLabel = () => {
    if (!isActivated) {
      toast.error(t("Cannot print QR plaque for unverified property", "ላልተረጋገጠ ይዞታ ሰሌዳ ማተም አይቻልም", "Qabeenya hin mirkanoofneef waraqaa maxxansuun hin danda'amu"));
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error(t("Please allow popups to print Door Plate", "እባክዎ QR ለማተም ብቅ ባይ መስኮት ይፍቀዱ", "Maaloo maxxansuuf popup hayyamaa"));
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Door Plate — ${jurisdictionPath}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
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
            justify-content: center;
            min-height: 85vh;
            padding: 10mm;
          }
          .plate-box {
            width: 145mm;
            border: 3.5px solid #062645;
            background: #ffffff;
            padding: 8mm;
            position: relative;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          }
          .qr-container {
            width: 100%;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 2mm;
          }
          .qr-image {
            width: 110mm;
            height: 110mm;
            object-fit: contain;
            display: block;
          }
          .divider {
            width: 100%;
            height: 1px;
            background: #cbd5e1;
            margin: 4mm 0;
            position: relative;
          }
          .divider-accent {
            position: absolute;
            top: -1px;
            left: 50%;
            transform: translateX(-50%);
            width: 20mm;
            height: 3px;
            background: #C1121F;
          }
          .bottom-path-box {
            background: #f8fafc;
            border: 2px solid #062645;
            border-top: 3px solid #C1121F;
            padding: 3.5mm 4mm;
            width: 100%;
            text-align: center;
          }
          .path-text {
            font-family: monospace;
            font-size: 11.5pt;
            font-weight: 900;
            color: #062645;
            letter-spacing: 0.5px;
            word-break: break-all;
            line-height: 1.3;
          }
        </style>
      </head>
      <body>
        <div class="plate-box">
          <div class="qr-container">
            <img class="qr-image" src="${effectiveQrUrl}" alt="Door Plate QR" />
          </div>
          <div class="divider">
            <div class="divider-accent"></div>
          </div>
          <div class="bottom-path-box">
            <div class="path-text">${jurisdictionPath}</div>
          </div>
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-app-dark border border-app-muted/30 w-full max-w-md pointer-events-auto shadow-2xl rounded-none flex flex-col max-h-[92vh] overflow-hidden">

              {/* Top Modal Bar */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-app-muted/20 bg-app-dark">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-app-accent/10 border border-app-accent/30">
                    <QrCode size={16} className="text-app-accent" />
                  </div>
                  <div>
                    <h2 className="text-[13px] font-black uppercase tracking-wider text-white">
                      {t("Smart Address Door Plate", "ስማርት የበር ሰሌዳ", "Waraqaa Balbalaa Smart")}
                    </h2>
                    <p className="text-[10px] text-app-muted font-mono truncate max-w-[240px]">{jurisdictionPath}</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-white/10 text-app-muted hover:text-white transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body: Clean White Door Plate or Locked State */}
              <div className="p-6 overflow-y-auto no-scrollbar flex flex-col items-center justify-center bg-app-dark">
                
                {!isActivated ? (
                  <div className="p-6 bg-amber-50/90 border border-amber-300 text-center space-y-3 max-w-xs w-full shadow-lg">
                    <div className="w-10 h-10 mx-auto bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
                      <Lock size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-[12px] font-black text-amber-900 uppercase tracking-wide">
                        {t("QR Token & Plaque Locked", "የQR ኮድ እና ሰሌዳ ተቆልፏል", "Koodiin QR Cufameera")}
                      </h4>
                      <p className="text-[10.5px] text-amber-800 leading-normal">
                        {t(
                          "Official scannable QR plaque and digital credentials will be issued once property status is verified and activated by Land Administration.",
                          "ይፋዊ የQR ሰሌዳ እና ዲጂታል መለያዎች ይዞታው በመሬት አስተዳደር ሲረጋገጥ ይሰጣሉ።",
                          "Waraqaan QR seeraa mirkaneessa booda ni kennama."
                        )}
                      </p>
                    </div>
                    <div className="text-[9.5px] font-mono font-bold text-amber-700 bg-amber-100 px-2 py-1 inline-block border border-amber-300">
                      {t("STATUS: AWAITING OFFICIAL VERIFICATION", "ሁኔታ፡ ይፋዊ ማረጋገጫ በመጠባበቅ ላይ", "HAALA: MIRKANEESSA EEGGATA")}
                    </div>
                  </div>
                ) : (
                  <div
                    ref={plaquePreviewRef}
                    className="bg-white border-4 border-app-dark p-5 w-full max-w-xs shadow-2xl rounded-none flex flex-col items-center justify-center gap-4 relative overflow-hidden select-none"
                  >
                    {/* Four Corner Accents */}
                    <div className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-app-accent pointer-events-none" />
                    <div className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-app-success pointer-events-none" />
                    <div className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-app-success pointer-events-none" />
                    <div className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-app-accent pointer-events-none" />

                    {/* Colored QR Code */}
                    <div className="w-full aspect-square flex items-center justify-center p-2 bg-white">
                      <img
                        src={effectiveQrUrl}
                        alt="Door Plate QR"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          if (e.currentTarget.src !== fallbackQrUrl) {
                            e.currentTarget.src = fallbackQrUrl;
                          }
                        }}
                      />
                    </div>

                    {/* Separator with Red Pip */}
                    <div className="w-full h-px bg-slate-100 relative">
                      <div className="absolute top-[-1px] left-1/2 -translate-x-1/2 w-12 h-[3px] bg-app-accent" />
                    </div>

                    {/* Bottom Monospace Path Box */}
                    <div className="w-full bg-slate-50 border-2 border-app-dark border-t-3 border-t-app-accent p-2.5 text-center">
                      <p className="text-[13.5px] sm:text-[14.5px] font-black font-mono text-app-dark tracking-tight leading-tight select-all break-all">
                        {jurisdictionPath}
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* Action Buttons Footer */}
              <div className="p-4 border-t border-app-muted/20 bg-app-dark flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isActivated && (
                    <button
                      onClick={() => regenMutation.mutate()}
                      disabled={regenMutation.isPending}
                      className="flex items-center gap-1 px-2.5 py-2 bg-app-dark hover:bg-black/30 border border-app-muted/30 text-white font-black text-[10px] uppercase tracking-wider rounded-none cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <RefreshCw size={11} className={regenMutation.isPending ? 'animate-spin' : ''} />
                      {regenMutation.isPending ? t("Regenerating...", "በመፍጠር ላይ...", "Uumaa Jira...") : t("Regen", "እንደገና", "Deebi'i")}
                    </button>
                  )}

                  <button
                    onClick={handleCopyToken}
                    className="flex items-center gap-1 px-2.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-black text-[10px] uppercase tracking-wider rounded-none cursor-pointer transition-colors"
                  >
                    {copiedToken ? <Check size={11} className="text-app-success" /> : <Copy size={11} />}
                    {copiedToken ? t("Copied", "ተቀድቷል", "Garagalfameera") : t("Copy", "ቅዳ", "Garagalchi")}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {isActivated && (
                    <>
                      <button
                        onClick={handleDownloadPlaquePng}
                        disabled={downloadingPng}
                        className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white font-black text-[10.5px] uppercase tracking-wider border border-white/20 rounded-none cursor-pointer transition-colors disabled:opacity-40"
                      >
                        <Download size={12} />
                        {downloadingPng ? t("Rendering...", "በማዘጋጀት ላይ...", "Qopheessaa...") : t("Download PNG", "PNG አውርድ", "PNG Buusi")}
                      </button>

                      <button
                        onClick={handlePrintDoorLabel}
                        className="flex items-center gap-1.5 px-3.5 py-2 bg-app-accent hover:bg-app-accent-dark text-white font-black text-[10.5px] uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
                      >
                        <Printer size={12} />
                        {t("Print Plate", "ሰሌዳውን አትም", "Waraqaa Maxxansi")}
                      </button>
                    </>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
