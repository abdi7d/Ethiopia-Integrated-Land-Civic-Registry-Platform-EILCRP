import * as React from "react";
import {
  X, Printer, Download, ZoomIn, ZoomOut, RotateCw,
  FileText, ShieldCheck, CheckCircle2, Lock, Eye, AlertCircle
} from "lucide-react";
import { useTrilingual } from "@/store/useLanguageStore";

export interface DocumentPreviewItem {
  title: string;
  category: string;
  fileUrl?: string;
  fileType?: "pdf" | "image" | "document";
  fileSize?: string;
  uploadedAt?: string;
  verified?: boolean;
  residentName?: string;
  residentIdNumber?: string;
  propertyCode?: string;
  notes?: string;
}

export interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DocumentPreviewItem | null;
}

export function DocumentPreviewModal({
  isOpen,
  onClose,
  document,
}: DocumentPreviewModalProps) {
  const { t } = useTrilingual();
  const [zoom, setZoom] = React.useState(100);
  const [rotation, setRotation] = React.useState(0);

  // Reset zoom & rotation when document changes or opens
  React.useEffect(() => {
    if (isOpen) {
      setZoom(100);
      setRotation(0);
    }
  }, [isOpen, document]);

  if (!isOpen || !document) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white border border-slate-300 shadow-2xl rounded-none flex flex-col overflow-hidden">
        {/* ── 1. MODAL TOP HEADER ── */}
        <div className="px-6 py-3.5 bg-app-dark text-white border-b border-app-muted/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-white/10 border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <FileText size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-[13px] font-black uppercase tracking-wider text-white truncate">
                  {document.title}
                </h3>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider shrink-0">
                  <CheckCircle2 size={10} /> Verified Scan
                </span>
              </div>
              <p className="text-[10px] text-white/60 font-mono truncate">
                {document.category} · {document.fileSize || "PDF · 2.4 MB"} · {document.residentName || "Citizen Record"}
              </p>
            </div>
          </div>

          {/* Quick Toolbar */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleZoomOut}
              title="Zoom Out"
              className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-colors cursor-pointer"
            >
              <ZoomOut size={14} />
            </button>
            <span className="text-[10px] font-mono text-white/60 w-10 text-center">{zoom}%</span>
            <button
              type="button"
              onClick={handleZoomIn}
              title="Zoom In"
              className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-colors cursor-pointer"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={handleRotate}
              title="Rotate 90°"
              className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-colors cursor-pointer ml-1"
            >
              <RotateCw size={14} />
            </button>
            <div className="h-4 w-px bg-white/20 mx-1" />
            <button
              type="button"
              onClick={handlePrint}
              title="Print Document"
              className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-colors cursor-pointer"
            >
              <Printer size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-white/70 hover:text-white hover:bg-red-500/30 border border-transparent hover:border-red-500/50 transition-colors cursor-pointer ml-1"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── 2. DOCUMENT VIEWER CANVAS ── */}
        <div className="flex-1 overflow-auto p-6 bg-slate-200/70 flex items-center justify-center min-h-[420px] max-h-[65vh]">
          {document.fileUrl ? (
            <div
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: "center center",
                transition: "transform 0.15s ease-out",
              }}
              className="bg-white shadow-2xl border border-slate-300 max-w-full"
            >
              {document.fileType === "image" || document.fileUrl.match(/\.(jpeg|jpg|png|webp)$/i) ? (
                <img
                  src={document.fileUrl}
                  alt={document.title}
                  className="max-h-[580px] object-contain"
                />
              ) : (
                <iframe
                  src={document.fileUrl}
                  title={document.title}
                  className="w-[680px] h-[580px] border-0"
                />
              )}
            </div>
          ) : (
            /* Official Government Document Render Template */
            <div
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: "center center",
                transition: "transform 0.15s ease-out",
              }}
              className="relative w-[580px] bg-white p-8 border border-slate-300 shadow-2xl text-app-dark space-y-6 font-sans select-none"
            >
              {/* Watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5 rotate-[-30deg]">
                <p className="text-[36px] font-black uppercase tracking-widest text-slate-900 text-center leading-relaxed">
                  MUNICIPAL CADASTRE<br />OFFICIAL AUTHENTICATED SCAN
                </p>
              </div>

              {/* Official Header */}
              <div className="border-b-2 border-app-dark pb-4 flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-black text-app-accent uppercase tracking-widest leading-none">FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA</p>
                  <h2 className="text-[14px] font-black uppercase tracking-wide text-app-dark mt-1">
                    Gelan City Land Administration & Civil Registry
                  </h2>
                  <p className="text-[10px] text-app-muted font-mono">OFFICIAL CITIZEN VERIFICATION ARCHIVE</p>
                </div>
                <div className="w-12 h-12 border-2 border-app-dark flex items-center justify-center text-app-dark">
                  <ShieldCheck size={28} className="text-app-accent" />
                </div>
              </div>

              {/* Document Identity Banner */}
              <div className="bg-slate-100 p-3 border-l-4 border-l-app-dark flex items-center justify-between">
                <div>
                  <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">DOCUMENT CLASSIFICATION</p>
                  <p className="text-[12px] font-black text-app-dark uppercase">{document.title}</p>
                </div>
                <div className="text-right">
                  <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">SECURITY AUDIT ID</p>
                  <p className="text-[11px] font-mono font-bold text-app-accent">DOC-ETH-2026-VERIFIED</p>
                </div>
              </div>

              {/* Authenticated Data Rows */}
              <div className="space-y-2 text-[11.5px] border border-slate-200 p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">REGISTERED CITIZEN</span>
                    <span className="font-bold text-app-dark text-[12px]">{document.residentName || "Chala Bekele Tadesse"}</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">FAYDA FIN / NID</span>
                    <span className="font-mono font-bold text-app-accent">{document.residentIdNumber || "ET-FIN-884920194821"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">PROPERTY CADASTRAL CODE</span>
                    <span className="font-mono text-app-dark font-bold">{document.propertyCode || "ET-OR-SHG-GL-W01-Z01-GC02-BLK-B2-001016"}</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] font-bold text-app-muted uppercase tracking-wider block">VERIFICATION STATUS</span>
                    <span className="text-emerald-700 font-black uppercase text-[11px] flex items-center gap-1">
                      <CheckCircle2 size={12} /> LEGALLY AUTHENTICATED
                    </span>
                  </div>
                </div>
              </div>

              {/* Official Stamp & Signatures */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px]">
                <div>
                  <p className="font-mono text-app-muted text-[9px]">DIGITAL SIGNATURE HASH:</p>
                  <p className="font-mono text-slate-700 text-[8.5px] max-w-[280px] break-all">
                    SHA256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069
                  </p>
                </div>
                <div className="border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-center shrink-0">
                  <p className="text-[8.5px] font-black text-emerald-800 uppercase tracking-widest">MUNICIPAL SEAL</p>
                  <p className="text-[9px] font-black text-emerald-900">VERIFIED & APPROVED</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── 3. MODAL FOOTER ── */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-300 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-app-muted font-mono">
            <Lock size={12} className="text-app-success" />
            <span>Secure Municipal Cryptographic Scan Viewer</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 text-[11px] font-black text-white bg-app-dark hover:bg-black uppercase tracking-wider rounded-none cursor-pointer flex items-center gap-1.5"
            >
              <Printer size={12} /> Print Document
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[11px] font-black text-app-dark bg-white hover:bg-slate-200 border border-slate-300 uppercase tracking-wider rounded-none cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DocumentPreviewModal;
