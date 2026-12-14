/**
 * RoadStreetSignModal
 * Generates a printable municipal street signboard for any road.
 * Features: official government header, QR code placeholder, road code badge,
 * jurisdiction name, hierarchy type, direction, and distance stats.
 */
import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Printer, Route, MapPin, Navigation2, Building2,
  QrCode, Download, FileText,
} from "lucide-react";
import type { Road } from "../../../../api/roads";

// ── Road type color config ───────────────────────────────────────────────────
const TYPE_COLORS: Record<string, { text: string; label: string }> = {
  main:     { text: "var(--color-app-accent, #C1121F)", label: "Main Road" },
  district: { text: "var(--color-app-dark, #003049)", label: "District Road" },
  access:   { text: "var(--color-app-success, #2a9d8f)", label: "Local Access Road" },
  lane:     { text: "var(--color-app-muted, #669BBC)", label: "Local Lane" },
};

// ── QR Code visual placeholder ─────────────────────────────────────────────────
function QRPlaceholder({ value }: { value: string }) {
  const hash = value.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const grid = Array.from({ length: 7 }, (_, row) =>
    Array.from({ length: 7 }, (_, col) => ((hash * (row + 1) * (col + 2)) % 3 === 0))
  );
  return (
    <div className="flex flex-col gap-0.5">
      {grid.map((row, r) => (
        <div key={r} className="flex gap-0.5">
          {row.map((cell, c) => {
            const isCorner =
              (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
            return (
              <div
                key={c}
                className={`w-3 h-3 ${isCorner || cell ? "bg-app-dark" : "bg-slate-100"}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ── Street sign card (printable) ───────────────────────────────────────────────
function StreetSignCard({ road }: { road: Road }) {
  const typeConfig = TYPE_COLORS[road.road_type] ?? TYPE_COLORS.main;
  const distanceText = road.distance_meters
    ? road.distance_meters >= 1000
      ? `${(road.distance_meters / 1000).toFixed(2)} km`
      : `${road.distance_meters} m`
    : null;

  const signCode = road.code || `RD-${road.id}`;
  const qrValue = `ROAD:${signCode}|JUR:${road.jurisdiction?.name ?? ""}|TYPE:${road.road_type}`;

  return (
    <div
      id="road-street-sign-printable"
      className="bg-white border-4 border-double border-app-dark shadow-2xl mx-auto font-mono w-[520px] rounded-none"
    >
      {/* Government header band */}
      <div className="bg-app-dark text-white px-6 py-3 flex items-center justify-between">
        <div>
          <p className="text-[8.5px] font-bold tracking-[0.3em] uppercase opacity-70">Federal Democratic Republic of Ethiopia</p>
          <p className="text-[11px] font-black tracking-widest uppercase">Land Administration Authority</p>
        </div>
        <div className="text-right">
          <p className="text-[8px] opacity-60 uppercase tracking-wider">Municipal Road Sign</p>
          <p className="text-[10px] font-bold font-mono text-app-light">{signCode}</p>
        </div>
      </div>

      {/* Main sign body */}
      <div className="px-6 py-5 space-y-4">
        {/* Road name + type badge */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Road Name</p>
            <h2 className="text-[28px] font-black text-app-dark leading-tight uppercase tracking-wide">
              {road.name}
            </h2>
          </div>
          <div
            className="shrink-0 px-3 py-2 border-2 text-center mt-1 rounded-none bg-slate-50 border-app-dark"
          >
            <p className="text-[8px] font-black uppercase tracking-widest text-app-dark">
              {typeConfig.label}
            </p>
            <p className="text-[11px] font-black font-mono mt-0.5 text-app-accent">
              {road.road_type.toUpperCase()}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-app-dark opacity-10" />

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            {/* Jurisdiction */}
            <div className="flex items-start gap-2">
              <MapPin size={13} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Jurisdiction</p>
                <p className="text-[12px] font-bold text-app-dark">{road.jurisdiction?.name ?? "—"}</p>
              </div>
            </div>

            {/* Parent road */}
            {road.parent_road && (
              <div className="flex items-start gap-2">
                <Route size={13} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Branches From</p>
                  <p className="text-[12px] font-bold text-app-dark">{road.parent_road.name}</p>
                </div>
              </div>
            )}

            {/* Jurisdictions */}
            <div className="flex items-start gap-2">
              <Building2 size={13} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Jurisdictions Served</p>
                <p className="text-[12px] font-bold text-app-dark">{road.served_jurisdictions?.length ?? 0} units</p>
              </div>
            </div>

            {/* Distance */}
            {distanceText && (
              <div className="flex items-start gap-2">
                <Navigation2 size={13} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Road Length</p>
                  <p className="text-[12px] font-bold text-app-dark">{distanceText}</p>
                  {road.direction && (
                    <p className="text-[9px] text-slate-500 capitalize">{road.direction}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* QR code column */}
          <div className="flex flex-col items-center justify-center gap-2 border border-slate-200 bg-slate-50 p-3 rounded-none">
            <QRPlaceholder value={qrValue} />
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider text-center">Scan for details</p>
            <p className="text-[8.5px] font-mono text-app-dark font-bold text-center">{signCode}</p>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-app-dark opacity-10" />

        {/* Footer */}
        <div className="flex items-center justify-between text-[8px] text-slate-400 font-mono">
          <span>REG: {new Date().getFullYear()}-{String(road.id).padStart(6, "0")}</span>
          <span className="uppercase tracking-widest font-bold text-app-dark opacity-40">Official Municipal Road Sign</span>
          <span>Issued: {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
        </div>
      </div>

      {/* Bottom accent band */}
      <div className="h-1.5 bg-app-accent border-t border-app-accent-dark" />
    </div>
  );
}

// ── Modal ──────────────────────────────────────────────────────────────────────
interface RoadStreetSignModalProps {
  road: Road | null;
  onClose: () => void;
}

export default function RoadStreetSignModal({ road, onClose }: RoadStreetSignModalProps) {
  const handlePrint = () => {
    const el = document.getElementById("road-street-sign-printable");
    if (!el) return;
    const printWindow = window.open("", "_blank", "width=700,height=600");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Municipal Street Sign — ${road?.name ?? ""}</title>
          <style>
            body { margin: 0; padding: 20px; font-family: 'Courier New', monospace; background: #fff; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          ${el.outerHTML}
          <script>window.print(); window.close();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <AnimatePresence>
      {road && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm rounded-none"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none rounded-none"
          >
            <div className="w-full max-w-2xl bg-slate-50 border border-slate-200 shadow-2xl pointer-events-auto flex flex-col max-h-[92vh] overflow-hidden rounded-none">
              {/* Header */}
              <div className="px-5 py-4 bg-app-dark text-white flex items-center justify-between shrink-0 rounded-none">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-none bg-white/10 flex items-center justify-center">
                    <FileText size={18} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold">Street Sign Generator</h3>
                    <p className="text-[11px] text-slate-300">Municipal Road Signboard — Official Document</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-none transition-colors cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              {/* Body - scrollable */}
              <div className="flex-1 overflow-y-auto p-6">
                <StreetSignCard road={road} />
              </div>

              {/* Footer actions */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-white shrink-0 flex items-center justify-between gap-3 rounded-none">
                <p className="text-[10.5px] text-slate-400">
                  <QrCode size={11} className="inline mr-1" />
                  QR code encodes: Road Code · Jurisdiction · Type
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-200 text-[12px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors rounded-none cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 bg-app-dark text-white text-[12px] font-bold hover:bg-app-dark/90 transition-colors rounded-none cursor-pointer"
                  >
                    <Printer size={13} />
                    Print Sign
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 bg-app-accent text-white text-[12px] font-bold hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer"
                  >
                    <Download size={13} />
                    Save PDF
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
