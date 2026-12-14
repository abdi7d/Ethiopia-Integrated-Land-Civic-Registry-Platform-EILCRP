import * as React from "react";
import { Printer, Download, X, ShieldCheck, FileCheck, Layers } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  identities: any[];
}

export default function DigitalIdBatchPrinterModal({ isOpen, onClose, identities }: Props) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
    toast.success(`Sent ${identities.length} PVC cards to printer`);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200" style={{ borderRadius: 2 }}>
        {/* Header */}
        <div className="bg-[#062645] px-5 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Printer size={18} className="text-blue-400" />
            <div>
              <h2 className="text-[14px] font-black uppercase tracking-wider">CR80 PVC Batch ID Card Printer Studio</h2>
              <p className="text-[10px] text-white/60">High-security anti-counterfeiting print format ({identities.length} cards)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white hover:bg-white/10 rounded">
            <X size={16} />
          </button>
        </div>

        {/* Action bar */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
            <Layers size={13} className="text-[#1a56db]" />
            <span>Format: Standard CR80 PVC (85.6mm × 53.98mm)</span>
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-5 py-2 bg-[#1a56db] text-white text-[12px] font-bold hover:bg-[#1648c0] shadow-sm transition-all"
          >
            <Printer size={14} /> Print {identities.length} PVC Cards
          </button>
        </div>

        {/* Printable Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100/60 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {identities.map((id, idx) => (
              <div key={id.id || idx} className="bg-white border-2 border-slate-300 shadow-md overflow-hidden relative" style={{ width: "100%", aspectRatio: "85.6 / 53.98" }}>
                {/* Security Guilloche Pattern overlay */}
                <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: "radial-gradient(circle at 50% 50%, #1a56db 1px, transparent 1px)", backgroundSize: "8px 8px" }} />

                {/* Flag Header */}
                <div className="flex h-1.5">
                  <div className="flex-1 bg-green-600" />
                  <div className="flex-1 bg-amber-400" />
                  <div className="flex-1 bg-red-600" />
                </div>

                {/* Card Title */}
                <div className="bg-[#062645] px-3 py-1.5 flex items-center justify-between text-white">
                  <span className="text-[8px] font-black uppercase tracking-widest">ETHIOPIA RESIDENT DIGITAL ID</span>
                  <ShieldCheck size={11} className="text-emerald-400" />
                </div>

                {/* Card Main */}
                <div className="p-3 flex gap-3 items-center">
                  <div className="w-16 h-20 bg-slate-200 border border-slate-300 flex items-center justify-center shrink-0">
                    <span className="text-[9px] font-bold text-slate-400">PHOTO</span>
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-[7px] font-black text-slate-400 uppercase">FULL NAME</p>
                    <p className="text-[12px] font-black text-[#062645] truncate uppercase">{id.person?.first_name} {id.person?.last_name || "RESIDENT"}</p>
                    <p className="text-[7px] font-black text-slate-400 uppercase mt-1">ID NUMBER</p>
                    <p className="text-[11px] font-mono font-black text-[#1a56db]">{id.resident_id_number || "ETH-2026-881"}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
