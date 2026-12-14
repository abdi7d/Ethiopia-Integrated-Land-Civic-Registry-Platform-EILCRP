import * as React from "react";
import {
  Download, Upload, X, CheckCircle2, AlertTriangle, RefreshCcw,
  FileText, Table2, MapPin,
} from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction, JurisdictionType } from "../../../../api/jurisdictions";
import { JURISDICTION_TYPES } from "../../../../api/jurisdictions";

interface Props {
  jurisdictions: Jurisdiction[];
  onClose: () => void;
}

interface ImportRow {
  name: string;
  type: string;
  code: string;
  parent_code: string;
  population: string;
  area_km2: string;
  latitude: string;
  longitude: string;
  _valid: boolean;
  _errors: string[];
}

const TEMPLATE_HEADERS = [
  "name", "type", "code", "parent_code",
  "population", "area_km2", "latitude", "longitude",
];

const TEMPLATE_ROW = [
  "Example Kebele", "kebele", "ET-OR-KBL1", "ET-OR",
  "5200", "1.25", "9.0456", "38.7578",
];

function parseCSV(text: string): string[][] {
  const lines = text.trim().split(/\r?\n/);
  return lines.map((line) =>
    line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, ""))
  );
}

function validateRow(row: Record<string, string>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!row.name?.trim()) errors.push("Name required");
  if (!JURISDICTION_TYPES.includes(row.type as JurisdictionType)) errors.push(`Unknown type "${row.type}"`);
  if (!row.code?.trim()) errors.push("Code required");
  if (row.latitude && isNaN(Number(row.latitude))) errors.push("Invalid latitude");
  if (row.longitude && isNaN(Number(row.longitude))) errors.push("Invalid longitude");
  if (row.population && isNaN(Number(row.population))) errors.push("Invalid population");
  if (row.area_km2 && isNaN(Number(row.area_km2))) errors.push("Invalid area");
  return { valid: errors.length === 0, errors };
}

export default function JurisdictionBulkPanel({ jurisdictions, onClose }: Props) {
  const [tab, setTab] = React.useState<"export" | "import" | "template">("export");
  const [importRows, setImportRows] = React.useState<ImportRow[]>([]);
  const [importFile, setImportFile] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  // ── Export ────────────────────────────────────────────────────────────────
  const handleExport = () => {
    const rows = [
      TEMPLATE_HEADERS.join(","),
      ...jurisdictions.map((j) =>
        [
          `"${j.name}"`,
          j.type,
          j.code,
          j.full_path_code ?? "",
          j.profile?.population ?? "",
          j.profile?.area_km2 ?? "",
          j.latitude ?? "",
          j.longitude ?? "",
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([rows], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `jurisdictions-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${jurisdictions.length} jurisdictions`);
  };

  const handleExportTemplate = () => {
    const rows = [TEMPLATE_HEADERS.join(","), TEMPLATE_ROW.join(",")].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = "jurisdictions-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded CSV template");
  };

  // ── Import ────────────────────────────────────────────────────────────────
  const processFile = (text: string) => {
    setImportFile(text);
    const rows = parseCSV(text);
    if (rows.length < 2) { toast.error("File is empty or has only headers"); return; }
    const headers = rows[0].map((h) => h.toLowerCase());
    const dataRows = rows.slice(1);
    const parsed: ImportRow[] = dataRows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h] = row[i] ?? ""; });
      const { valid, errors } = validateRow(obj);
      return {
        name: obj.name ?? "",
        type: obj.type ?? "",
        code: obj.code ?? "",
        parent_code: obj.parent_code ?? "",
        population: obj.population ?? "",
        area_km2: obj.area_km2 ?? "",
        latitude: obj.latitude ?? "",
        longitude: obj.longitude ?? "",
        _valid: valid,
        _errors: errors,
      };
    });
    setImportRows(parsed);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => processFile(ev.target?.result as string);
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file || !file.name.endsWith(".csv")) { toast.error("Please drop a .csv file"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => processFile(ev.target?.result as string);
    reader.readAsText(file);
  };

  const validRows   = importRows.filter((r) => r._valid);
  const invalidRows = importRows.filter((r) => !r._valid);

  const handleImportCommit = () => {
    if (validRows.length === 0) { toast.error("No valid rows to import"); return; }
    toast.success(`${validRows.length} rows ready — connect to your backend import endpoint to commit.`);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden rounded-none border border-app-muted/30">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#12131a] text-white border-b-2 border-app-accent shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-app-accent/20 border border-app-accent/40 flex items-center justify-center text-app-accent shrink-0">
              <Table2 size={16} />
            </div>
            <div>
              <h2 className="text-[13.5px] font-black uppercase tracking-wider text-white">Bulk Data Management</h2>
              <p className="text-[10.5px] text-app-muted">Import, export and validate administrative jurisdiction CSV files</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-app-muted hover:text-white hover:bg-white/10 transition-colors rounded-none cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#edf2f4] bg-slate-100/40 shrink-0">
          <button
            type="button"
            onClick={() => setTab("export")}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer rounded-none ${
              tab === "export"
                ? "border-app-accent text-app-accent bg-white"
                : "border-transparent text-app-dark/70 hover:text-app-dark hover:bg-white/50"
            }`}
          >
            <Download size={13} />
            Export Data
          </button>
          <button
            type="button"
            onClick={() => setTab("import")}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer rounded-none ${
              tab === "import"
                ? "border-app-accent text-app-accent bg-white"
                : "border-transparent text-app-dark/70 hover:text-app-dark hover:bg-white/50"
            }`}
          >
            <Upload size={13} />
            Import Data
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("template");
              handleExportTemplate();
            }}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer rounded-none ${
              tab === "template"
                ? "border-app-accent text-app-accent bg-white"
                : "border-transparent text-app-dark/70 hover:text-app-dark hover:bg-white/50"
            }`}
          >
            <FileText size={13} />
            Download Template
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === "export" && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-100 border-l-4 border-app-accent text-[12px] text-app-dark leading-relaxed">
                Export all <strong>{jurisdictions.length}</strong> loaded jurisdictions as a structured CSV file. Includes code, full path, hierarchy level, population, area, and geographic coordinates.
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex items-center gap-2 px-6 py-2.5 text-[12.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark shadow-xs transition-colors rounded-none cursor-pointer"
                >
                  <Download size={14} />
                  Export {jurisdictions.length} Records to CSV
                </button>
              </div>

              <div className="pt-2 border-t border-[#edf2f4]">
                <p className="text-[11px] font-bold text-app-muted uppercase tracking-wider mb-2">Supported CSV Header Structure</p>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_HEADERS.map((h) => (
                    <span key={h} className="font-mono text-[10.5px] font-bold bg-slate-100 text-app-dark px-2 py-1 border border-app-muted/30 rounded-none">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "template" && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-100 border-l-4 border-app-accent text-[12px] text-app-dark leading-relaxed">
                Downloaded <strong>jurisdictions-template.csv</strong>. Use this standardized template to populate new administrative units for bulk upload.
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleExportTemplate}
                  className="flex items-center gap-2 px-6 py-2.5 text-[12.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark shadow-xs transition-colors rounded-none cursor-pointer"
                >
                  <Download size={14} /> Re-download CSV Template
                </button>
              </div>

              <div className="pt-2 border-t border-[#edf2f4]">
                <p className="text-[11px] font-bold text-app-muted uppercase tracking-wider mb-2">Required Template Columns</p>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_HEADERS.map((h) => (
                    <span key={h} className="font-mono text-[10.5px] font-bold bg-slate-100 text-app-dark px-2 py-1 border border-app-muted/30 rounded-none">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "import" && (
            <div className="space-y-4">
              {/* Template Download card integrated inside Import tab */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-100 border border-app-muted/30 rounded-none">
                <div className="flex items-center gap-2.5">
                  <FileText size={18} className="text-app-accent shrink-0" />
                  <div>
                    <p className="text-[12px] font-bold text-app-dark">Need the CSV Import Template?</p>
                    <p className="text-[10.5px] text-app-muted">Download the standardized CSV layout containing required headers and example rows.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleExportTemplate}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-bold text-white bg-[#12131a] hover:bg-[#1e202d] transition-colors rounded-none shrink-0 cursor-pointer"
                >
                  <Download size={12} className="text-app-accent" /> Download Template
                </button>
              </div>

              {/* Drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-none cursor-pointer transition-all py-8 flex flex-col items-center gap-2 ${
                  isDragging ? "border-app-accent bg-red-50/50" : "border-app-muted/40 bg-white hover:border-app-accent hover:bg-slate-100/50"
                }`}
              >
                <Upload size={24} className={isDragging ? "text-app-accent" : "text-app-muted"} />
                <p className="text-[12.5px] font-bold text-app-dark">
                  Drop CSV file here, or <span className="text-app-accent underline">browse file</span>
                </p>
                <p className="text-[10.5px] text-app-muted">Strictly .csv files are supported</p>
                <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFileInput} />
              </div>

              {/* Preview table */}
              {importRows.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-bold text-app-dark">
                      Preview Data: {importRows.length} total rows
                      <span className="ml-2.5 text-app-success font-bold">{validRows.length} valid</span>
                      {invalidRows.length > 0 && (
                        <span className="ml-2 text-app-accent font-bold">{invalidRows.length} errors</span>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => { setImportRows([]); setImportFile(null); }}
                      className="text-[10.5px] text-app-muted hover:text-app-accent font-semibold flex items-center gap-0.5"
                    >
                      <X size={11} /> Clear Selection
                    </button>
                  </div>

                  <div className="border border-app-muted/30 rounded-none overflow-hidden">
                    <div className="overflow-x-auto max-h-56">
                      <table className="w-full text-[11px] border-collapse" style={{ minWidth: 600 }}>
                        <thead>
                          <tr className="bg-[#12131a] text-white text-[9.5px] font-bold uppercase tracking-wider border-b-2 border-app-accent">
                            <th className="px-2.5 py-2 text-center w-8">#</th>
                            {["name", "type", "code", "parent_code", "population"].map((h) => (
                              <th key={h} className="px-2.5 py-2 text-left">{h}</th>
                            ))}
                            <th className="px-2.5 py-2 text-left">Validation Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#edf2f4]">
                          {importRows.map((row, idx) => (
                            <tr key={idx} className={`transition-colors ${row._valid ? "hover:bg-slate-100/60" : "bg-red-50 text-red-900"}`}>
                              <td className="px-2.5 py-1.5 text-center text-app-muted font-mono text-[10px]">{idx + 1}</td>
                              <td className="px-2.5 py-1.5 font-bold text-app-dark max-w-[130px] truncate">{row.name}</td>
                              <td className="px-2.5 py-1.5 font-mono text-[10px] text-app-muted">{row.type}</td>
                              <td className="px-2.5 py-1.5 font-mono font-bold text-app-dark">{row.code}</td>
                              <td className="px-2.5 py-1.5 text-slate-500">{row.parent_code}</td>
                              <td className="px-2.5 py-1.5 text-slate-500">{row.population}</td>
                              <td className="px-2.5 py-1.5">
                                {row._valid ? (
                                  <span className="inline-flex items-center gap-1 text-app-success font-bold text-[10.5px]">
                                    <CheckCircle2 size={12} /> Valid
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-1 text-app-accent" title={row._errors.join("; ")}>
                                    <AlertTriangle size={12} className="shrink-0" />
                                    <span className="text-[10px] font-bold truncate max-w-[140px]">{row._errors[0]}</span>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleImportCommit}
                      disabled={validRows.length === 0}
                      className="flex items-center gap-2 px-6 py-2 text-[12.5px] font-bold text-white bg-app-success hover:bg-app-success transition-colors rounded-none shadow-xs disabled:opacity-40 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      Commit {validRows.length} Valid Rows
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
