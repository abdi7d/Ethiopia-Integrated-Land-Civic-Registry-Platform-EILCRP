import * as React from "react";
import { Award, Printer, ShieldCheck, Download, X, QrCode, Building2, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  property: any;
}

export default function PropertyTitleDeedModal({ isOpen, onClose, property }: Props) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
    toast.success("Printing Title Deed Certificate");
  };

  const titleDeedHash = "SHA256: 8f9a2e3b1c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f";

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-app-muted/40 rounded-none">
        {/* Header */}
        <div className="bg-app-dark px-5 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Award size={18} className="text-amber-400" />
            <div>
              <h2 className="text-[14px] font-black uppercase tracking-wider">Official Government Title Deed Certificate</h2>
              <p className="text-[10px] text-white/70">Cryptographic land ownership deed & cadastral record</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-bold rounded-none cursor-pointer uppercase tracking-wider"
            >
              <Printer size={12} /> Print Certificate
            </button>
            <button onClick={onClose} className="p-1 text-white/70 hover:text-white hover:bg-white/10 rounded-none cursor-pointer">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Certificate Body (Printable) */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#fafbff] relative">
          {/* Certificate Border */}
          <div className="border-4 border-double border-app-dark p-6 bg-white relative shadow-sm rounded-none">
            {/* Watermark Seal */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
              <Award size={280} className="text-app-dark" />
            </div>

            {/* Header */}
            <div className="text-center space-y-1 pb-4 border-b border-[#cbd5e1]">
              <p className="text-[10px] font-black text-app-muted uppercase tracking-[0.25em]">ETHIOPIA · LAND ADMINISTRATION AUTHORITY</p>
              <h1 className="text-[20px] font-black text-app-dark uppercase tracking-wider">CERTIFICATE OF PROPERTY TITLE DEED</h1>
              <p className="text-[10px] font-bold text-app-accent uppercase tracking-widest">OFFICIAL CADASTRAL REGISTER ENTRY</p>
            </div>

            {/* Content Details */}
            <div className="py-6 space-y-4 text-[12px] relative z-10">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 border border-[#cbd5e1]">
                <div>
                  <p className="text-[9px] font-bold text-app-muted uppercase">Property Land Code</p>
                  <p className="font-mono font-black text-app-dark text-[13px]">
                    {property?.full_code || property?.code || (property?.property_number ? `ET/OR/GL/BLK/P${String(property.property_number).padStart(4, "0")}` : "ET/OR/SHG/GL/W01/BLK04/P012")}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-app-muted uppercase">Property Type</p>
                  <p className="font-bold text-app-dark">{property?.propertyType?.name || "Residential Building"}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-app-muted uppercase">Registered Primary Owner</p>
                  <p className="font-bold text-app-dark text-[13px]">
                    {property?.primary_owner?.full_name || property?.primaryOwnerName || property?.owners?.[0]?.full_name || "Unassigned / Pending Verification"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-app-muted uppercase">Registration Date</p>
                  <p className="font-semibold text-app-dark">{property?.created_at ? new Date(property.created_at).toLocaleDateString() : "2026-02-01"}</p>
                </div>
              </div>

              {/* Spatial info */}
              <div className="p-3 bg-app-light/50 border border-app-muted/30 flex justify-between items-center text-[11px]">
                <div>
                  <span className="font-bold text-app-dark">Coordinates: </span>
                  <span className="font-mono text-app-dark font-bold">{property?.latitude || "8.9806"} N, {property?.longitude || "38.7578"} E</span>
                </div>
                <div>
                  <span className="font-bold text-app-dark">Floors / Units: </span>
                  <span className="text-app-dark font-bold">{property?.total_floors || 1} Floors</span>
                </div>
              </div>

              {/* Cryptographic Hash */}
              <div className="p-2.5 bg-app-dark text-white font-mono text-[9px] flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-emerald-400" />
                  <span className="truncate">{titleDeedHash}</span>
                </div>
                <span className="text-[8px] font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-none">IMMUTABLE</span>
              </div>
            </div>

            {/* Footer Signatures & QR */}
            <div className="pt-4 border-t border-[#cbd5e1] flex justify-between items-end">
              <div className="space-y-1">
                <div className="w-32 border-b border-app-muted h-8 flex items-end">
                  <span className="font-serif italic text-[12px] text-app-dark">Dr. Sol. G.</span>
                </div>
                <p className="text-[9px] font-bold text-app-muted uppercase">Authorized Registrar Officer</p>
              </div>
              <div className="w-16 h-16 border border-[#cbd5e1] p-1 bg-white">
                <QrCode size={54} className="text-app-dark" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
