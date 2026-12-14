import * as React from "react";
import { X, Printer, FileText } from "lucide-react";
import type { Jurisdiction } from "@/api/jurisdictions";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";

export interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedJurisdictions: Jurisdiction[];
  allCount: number;
}

export function PdfPreviewModal({
  isOpen,
  onClose,
  selectedJurisdictions,
  allCount,
}: PdfPreviewModalProps) {
  const { getTypeConfig } = useJurisdictionTypes();

  if (!isOpen) return null;

  const exportDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const totalPopulation = selectedJurisdictions.reduce(
    (sum, j) => sum + (j.profile?.population || 0),
    0
  );

  const activeCount = selectedJurisdictions.filter((j) => j.is_active).length;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTextReport = () => {
    const header = `OFFICIAL JURISDICTION REPORT\nGenerated: ${exportDate}\nTotal Selected: ${selectedJurisdictions.length}\nTotal Population: ${totalPopulation.toLocaleString()}\n------------------------------------------------------------\n`;
    const rows = selectedJurisdictions
      .map(
        (j, i) =>
          `${i + 1}. ${j.name} | Code: ${j.code} | Type: ${j.type} | Parent: ${j.parent?.name || "Root"} | Pop: ${j.profile?.population || "N/A"} | Status: ${j.is_active ? "Active" : "Inactive"}`
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Jurisdiction_Report_${new Date().toISOString().slice(0, 10)}.txt`;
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
            padding: 20px !important;
            background: white !important;
            box-shadow: none !important;
          }
          .no-print { display: none !important; }
        }
      `,
        }}
      />

      <div className="bg-slate-100 border border-app-muted/30 rounded-none shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* ── Modal Top Action Toolbar ── */}
        <div className="bg-app-dark text-white px-5 py-3 shrink-0 flex items-center justify-between no-print border-b-2 border-app-accent rounded-none">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-none bg-app-accent flex items-center justify-center font-black text-white text-xs shadow-xs">
              PDF
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white leading-none uppercase tracking-wide">
                Export PDF Document Preview
              </h3>
              <p className="text-[11px] text-app-light/80 mt-0.5 font-medium">
                Review official print layout before exporting or downloading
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
              <span>Text File</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors shadow-xs cursor-pointer uppercase tracking-wider"
            >
              <Printer size={14} />
              <span>Print / Save as PDF</span>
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
            className="bg-white border-2 border-app-dark shadow-xl rounded-none p-8 w-full max-w-[800px] text-app-dark space-y-6 min-h-[900px] flex flex-col justify-between"
          >
            {/* Header Stamp & Title */}
            <div>
              <div className="border-b-2 border-app-dark pb-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-app-accent uppercase tracking-widest">
                    Federal Democratic Republic of Ethiopia
                  </p>
                  <h1 className="text-xl font-black text-app-dark uppercase tracking-tight">
                    National Land Administration & Cadastre Authority
                  </h1>
                  <p className="text-xs font-bold text-app-dark">
                    Official Administrative Jurisdiction Register Report
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="inline-block bg-app-dark border border-app-accent/40 text-white px-3 py-1 rounded-none text-[10px] font-mono font-bold tracking-wider uppercase mb-1">
                    CONFIDENTIAL / OFFICIAL
                  </div>
                  <p className="text-[10px] text-app-muted font-mono">Date: {exportDate}</p>
                </div>
              </div>

              {/* Document Overview Metadata Grid */}
              <div className="grid grid-cols-4 gap-3 bg-slate-50 p-3 rounded-none border border-slate-300 mt-4 text-xs">
                <div>
                  <p className="text-[9.5px] font-bold text-app-muted uppercase">Selected Units</p>
                  <p className="font-extrabold text-app-dark text-sm">{selectedJurisdictions.length} / {allCount}</p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold text-app-muted uppercase">Active Status</p>
                  <p className="font-extrabold text-app-success text-sm">{activeCount} Active</p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold text-app-muted uppercase">Total Population</p>
                  <p className="font-extrabold text-app-accent text-sm">{totalPopulation > 0 ? totalPopulation.toLocaleString() : "N/A"}</p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold text-app-muted uppercase">Generated By</p>
                  <p className="font-bold text-app-dark truncate">System Registrar</p>
                </div>
              </div>

              {/* Printable Data Table */}
              <div className="mt-6 border border-slate-300 rounded-none overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-300 text-app-dark text-[10px] uppercase font-black tracking-wider border-b border-app-muted">
                      <th className="px-3 py-2 w-8 text-center">#</th>
                      <th className="px-3 py-2">Jurisdiction Name</th>
                      <th className="px-3 py-2">Code</th>
                      <th className="px-3 py-2">Level → Type</th>
                      <th className="px-3 py-2">Parent Unit</th>
                      <th className="px-3 py-2 text-right">Population</th>
                      <th className="px-3 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px]">
                    {selectedJurisdictions.map((j, index) => {
                      const cfg = getTypeConfig(j.type);
                      return (
                        <tr
                          key={j.id}
                          className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}
                        >
                          <td className="px-3 py-2 text-center font-mono text-app-muted">{index + 1}</td>
                          <td className="px-3 py-2 font-bold text-app-dark">{j.name}</td>
                          <td className="px-3 py-2 font-mono text-app-dark font-bold">{j.code}</td>
                          <td className="px-3 py-2 whitespace-nowrap font-semibold text-app-dark">
                            {cfg.combined ? cfg.combined.replace('/', '→') : j.type}
                          </td>
                          <td className="px-3 py-2 text-app-muted">{j.parent?.name || "Root"}</td>
                          <td className="px-3 py-2 text-right font-mono text-app-dark">
                            {j.profile?.population ? j.profile.population.toLocaleString() : "—"}
                          </td>
                          <td className="px-3 py-2 text-center font-bold">
                            {j.is_active ? (
                              <span className="text-app-success font-bold">ACTIVE</span>
                            ) : (
                              <span className="text-app-muted">INACTIVE</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Document Footer & Sign-off */}
            <div className="pt-6 border-t border-app-muted/30 text-xs space-y-4">
              <div className="flex justify-between items-end text-[10px] text-app-muted">
                <div>
                  <p className="font-bold text-app-dark">National Land Administration Authority</p>
                  <p>Ministry of Urban & Infrastructure</p>
                </div>

                <div className="text-right border-t border-app-muted pt-2 w-44">
                  <p className="font-bold text-app-dark">Authorized Signature</p>
                  <p className="text-[9px] text-app-muted">Stamp & Verification</p>
                </div>
              </div>

              <div className="bg-slate-100 p-2 text-center text-[9.5px] font-mono text-app-muted rounded-none">
                This official administrative document is generated electronically under System Verification Standard ISO 27001. Page 1 of 1.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PdfPreviewModal;
