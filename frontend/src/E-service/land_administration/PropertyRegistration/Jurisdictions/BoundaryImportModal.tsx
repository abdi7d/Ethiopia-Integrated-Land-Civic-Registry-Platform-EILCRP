import * as React from "react";
import {
  Upload, FileJson, CheckCircle2, AlertCircle, X, Layers,
  Filter, Search, ArrowRight, RefreshCcw, Save
} from "lucide-react";
import toast from "react-hot-toast";
import { jurisdictionApi, type Jurisdiction, type JurisdictionType, type ImportBoundaryItem } from "@/api/jurisdictions";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";
import { extractBoundaryFromGeoJson, normalizeToFeatureGeoJson } from "@/lib/jurisdictionBoundary";

import JSZip from "jszip";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  existingJurisdictions?: Jurisdiction[];
  preselectedParentId?: number | null;
}

interface ParsedFeatureRow {
  index: number;
  sourceName: string;
  sourceLevel: string;
  sourcePcode?: string;
  sourceParent?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties: Record<string, any>;
  action: "create_new" | "attach_existing" | "skip";
  targetJurisdictionId?: number | null;
  targetName: string;
  targetType: string;
  targetParentId?: number | null;
}

export default function BoundaryImportModal({
  isOpen,
  onClose,
  onSuccess,
  existingJurisdictions = [],
}: Props) {
  const { types: dynamicTypes } = useJurisdictionTypes();
  const [file, setFile] = React.useState<File | null>(null);
  const [isParsing, setIsParsing] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [rows, setRows] = React.useState<ParsedFeatureRow[]>([]);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState<string>("all");
  const [datasetName, setDatasetName] = React.useState("UN OCHA / HDX COD-AB April 2026");
  const [changeReason, setChangeReason] = React.useState("Baseline national boundary import");

  if (!isOpen) return null;

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) processUploadedFile(dropped);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) processUploadedFile(selected);
  };

  const parseFeaturesFromObject = (rawParsed: any, originName: string): ParsedFeatureRow[] => {
    const parsed = normalizeToFeatureGeoJson(rawParsed) || rawParsed;
    const features: any[] = parsed.type === "FeatureCollection" ? parsed.features : [parsed];
    const newRows: ParsedFeatureRow[] = [];

    features.forEach((feat: any, idx: number) => {
      const normalizedFeat = normalizeToFeatureGeoJson(feat) || feat;
      const props = normalizedFeat.properties || feat.properties || {};
      const geom = normalizedFeat.geometry || normalizedFeat;

      // Extract common naming fields from HDX/CSA/UN GeoJSON properties
      const name =
        props.ADM3_EN ||
        props.ADM2_EN ||
        props.ADM1_EN ||
        props.ADM0_EN ||
        props.name ||
        props.NAME ||
        props.admin_name ||
        `Feature_${idx + 1}`;

      const level = props.ADM3_PCODE
        ? "ADM3"
        : props.ADM2_PCODE
        ? "ADM2"
        : props.ADM1_PCODE
        ? "ADM1"
        : props.ADM0_PCODE || originName.toLowerCase().includes("adm0")
        ? "ADM0"
        : "Polygon";

      const pcode = props.ADM3_PCODE || props.ADM2_PCODE || props.ADM1_PCODE || props.ADM0_PCODE || props.pcode || props.PCODE || "";
      const parent = props.ADM2_EN || props.ADM1_EN || props.ADM0_EN || "";

      // Check if there is an existing matching jurisdiction by name or code
      const matched = existingJurisdictions.find((j) => {
        const jName = j.name.toLowerCase().trim();
        const fName = name.toLowerCase().trim();
        const jCode = j.code.toLowerCase().trim();
        const fCode = pcode.toLowerCase().trim();
        return jName === fName || (fCode && jCode === fCode) || (fName.includes("ethiopia") && jName.includes("ethiopia"));
      });

      newRows.push({
        index: idx,
        sourceName: name,
        sourceLevel: level,
        sourcePcode: pcode,
        sourceParent: parent,
        geometry: geom,
        properties: props,
        action: matched ? "attach_existing" : "skip",
        targetJurisdictionId: matched ? matched.id : null,
        targetName: matched ? matched.name : name,
        targetType: matched ? matched.type : level === "ADM0" ? "country" : dynamicTypes[0]?.code || "region",
        targetParentId: matched ? matched.parent_id : null,
      });
    });

    return newRows;
  };

  const processUploadedFile = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsParsing(true);

    const isZip = Boolean(uploadedFile.name.match(/\.zip$/i));

    try {
      if (isZip) {
        const zip = await JSZip.loadAsync(uploadedFile);
        const allParsedRows: ParsedFeatureRow[] = [];

        for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
          if (zipEntry.dir || relativePath.includes("__MACOSX") || relativePath.startsWith("._")) continue;
          if (relativePath.match(/\.(geojson|json)$/i)) {
            try {
              const text = await zipEntry.async("string");
              const parsed = JSON.parse(text);
              if (parsed && typeof parsed === "object") {
                const subRows = parseFeaturesFromObject(parsed, relativePath);
                allParsedRows.push(...subRows);
              }
            } catch {
              // Ignore non-json files inside zip
            }
          }
        }

        if (allParsedRows.length === 0) {
          throw new Error("No valid GeoJSON boundary files found inside this ZIP archive.");
        }

        // Re-index all rows
        const indexedRows = allParsedRows.map((r, idx) => ({ ...r, index: idx }));
        setRows(indexedRows);
        setIsParsing(false);
        toast.success(`Extracted ${indexedRows.length} features from ZIP archive (${uploadedFile.name})`);
        return;
      }

      // Non-ZIP file (GeoJSON / JSON / KML)
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const parsed = JSON.parse(text);
          const parsedRows = parseFeaturesFromObject(parsed, uploadedFile.name);

          setRows(parsedRows);
          setIsParsing(false);
          toast.success(`Loaded ${parsedRows.length} features from ${uploadedFile.name}`);
        } catch {
          setIsParsing(false);
          toast.error("Failed to parse GIS file. Ensure it is valid GeoJSON.");
        }
      };
      reader.readAsText(uploadedFile);
    } catch (err: any) {
      setIsParsing(false);
      toast.error(err?.message || "Failed to parse GIS archive.");
    }
  };

  const filteredRows = rows.filter((r) => {
    const matchesSearch =
      r.sourceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.sourcePcode && r.sourcePcode.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = levelFilter === "all" || r.sourceLevel === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const updateRowField = (idx: number, field: keyof ParsedFeatureRow, val: any) => {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  const handleBulkSubmit = async () => {
    const itemsToSubmit: ImportBoundaryItem[] = rows.map((r) => ({
      action: r.action,
      jurisdiction_id: r.targetJurisdictionId,
      name: r.targetName,
      type: r.targetType,
      code: r.sourcePcode || undefined,
      parent_id: r.targetParentId,
      boundary_geojson: r.geometry,
      provenance: {
        source_dataset_name: datasetName,
        source_administrative_level: r.sourceLevel,
        source_feature_name: r.sourceName,
        source_feature_id: r.sourcePcode,
        source_parent_path: r.sourceParent,
        source_properties_json: r.properties,
      },
      change_reason: changeReason,
    }));

    setIsSubmitting(true);
    try {
      const result = await jurisdictionApi.importBoundaries({ items: itemsToSubmit });
      setIsSubmitting(false);
      toast.success(
        `Import complete: ${result.created_count} created, ${result.attached_count} attached, ${result.skipped_count} skipped.`
      );
      onSuccess();
      onClose();
    } catch (e: any) {
      setIsSubmitting(false);
      const msg = e?.response?.data?.message || "Bulk boundary import failed.";
      toast.error(msg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative flex flex-col w-full max-w-5xl h-[85vh] bg-white border border-slate-300 shadow-2xl rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-app-dark text-white border-b border-slate-700">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2 font-display">
              <Layers className="h-5 w-5 text-app-accent" />
              Administrative Boundary Importer & Provenance Engine
            </h3>
            <p className="text-xs text-slate-300 font-sans mt-0.5">
              Bulk import or attach official GIS boundary polygons (HDX COD-AB April 2026 / Regional Shapefiles).
            </p>
          </div>
          <button onClick={onClose} className="p-1 hover:text-red-400 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {isParsing ? (
            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-app-accent bg-slate-50 p-8">
              <RefreshCcw className="h-10 w-10 text-app-accent animate-spin mb-3" />
              <h4 className="text-sm font-bold text-app-dark font-sans">
                Extracting & Parsing GIS Package...
              </h4>
              <p className="text-xs text-app-muted text-center max-w-md mt-1 font-sans">
                Decompressing layers and reading boundary polygons. This may take a few seconds for large archives.
              </p>
            </div>
          ) : rows.length === 0 ? (
            /* Upload Dropzone */
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById("modal-gis-upload")?.click()}
              className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer p-8 transition-colors"
            >
              <Upload className="h-10 w-10 text-app-muted mb-3" />
              <h4 className="text-sm font-bold text-app-dark font-sans">
                Upload National Boundary GeoJSON or ZIP Package
              </h4>
              <p className="text-xs text-app-muted text-center max-w-md mt-1 font-sans">
                Upload <code className="font-mono text-app-dark font-bold">.zip</code>, <code className="font-mono text-app-dark font-bold">.geojson</code>, or <code className="font-mono text-app-dark font-bold">.kml</code> file.
              </p>
              <input
                type="file"
                accept=".zip,.geojson,.json,.kml,application/zip,application/x-zip-compressed,application/octet-stream"
                onChange={handleFileInput}
                className="hidden"
                id="modal-gis-upload"
              />
              <button
                type="button"
                className="mt-4 px-4 py-2 bg-app-dark hover:bg-slate-800 text-white text-xs font-bold rounded-none cursor-pointer"
              >
                Browse File or ZIP
              </button>
            </div>
          ) : (
            /* Feature Mapping Table */
            <div className="space-y-3">
              {/* Filter & Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 border border-slate-200">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter features by name or code..."
                    className="w-full text-xs border border-slate-300 px-2 py-1.5 bg-white rounded-none focus:outline-none focus:border-app-accent"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-app-muted">Level:</span>
                  <select
                    value={levelFilter}
                    onChange={(e) => setLevelFilter(e.target.value)}
                    className="text-xs border border-slate-300 px-2 py-1.5 bg-white rounded-none focus:outline-none"
                  >
                    <option value="all">All Levels</option>
                    <option value="ADM0">ADM0 (Country)</option>
                    <option value="ADM1">ADM1 (Regions)</option>
                    <option value="ADM2">ADM2 (Zones/Cities)</option>
                    <option value="ADM3">ADM3 (Woredas)</option>
                  </select>
                </div>

                <span className="text-xs font-mono text-slate-500">
                  Showing {filteredRows.length} of {rows.length} features
                </span>
              </div>

              {/* Table */}
              <div className="border border-slate-300 max-h-96 overflow-y-auto no-scrollbar">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead className="bg-slate-300 text-app-dark sticky top-0 z-10 border-b border-app-muted font-bold">
                    <tr>
                      <th className="p-2.5">Source Name</th>
                      <th className="p-2.5">Source Level</th>
                      <th className="p-2.5">P-Code</th>
                      <th className="p-2.5">Action</th>
                      <th className="p-2.5">Target Type / Match</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredRows.map((row) => (
                      <tr key={row.index} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-app-dark">{row.sourceName}</td>
                        <td className="p-2.5">
                          <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 border border-slate-300">
                            {row.sourceLevel}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono text-slate-500">{row.sourcePcode || "—"}</td>
                        <td className="p-2.5">
                          <select
                            value={row.action}
                            onChange={(e) => updateRowField(row.index, "action", e.target.value)}
                            className="text-xs border border-slate-300 px-2 py-1 bg-white rounded-none font-bold"
                          >
                            <option value="create_new">Create New</option>
                            <option value="attach_existing">Attach to Existing</option>
                            <option value="skip">Skip</option>
                          </select>
                        </td>
                        <td className="p-2.5">
                          {row.action === "create_new" ? (
                            <select
                              value={row.targetType}
                              onChange={(e) => updateRowField(row.index, "targetType", e.target.value)}
                              className="text-xs border border-slate-300 px-2 py-1 bg-white rounded-none w-full"
                            >
                              {dynamicTypes.map((dt) => (
                                <option key={dt.code} value={dt.code}>
                                  {dt.name} ({dt.code})
                                </option>
                              ))}
                            </select>
                          ) : row.action === "attach_existing" ? (
                            <select
                              value={row.targetJurisdictionId || ""}
                              onChange={(e) => updateRowField(row.index, "targetJurisdictionId", Number(e.target.value))}
                              className="text-xs border border-slate-300 px-2 py-1 bg-white rounded-none w-full font-bold text-app-accent"
                            >
                              <option value="">-- Select Existing Node --</option>
                              {existingJurisdictions.map((j) => (
                                <option key={j.id} value={j.id}>
                                  {j.name} ({j.type})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-slate-400 italic">Skipped</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-4 bg-slate-100 border-t border-slate-300">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-none"
          >
            Cancel
          </button>

          {rows.length > 0 && (
            <button
              type="button"
              onClick={handleBulkSubmit}
              disabled={isSubmitting}
              className="px-5 py-2 bg-app-dark hover:bg-slate-800 text-white text-xs font-bold rounded-none flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4 text-app-accent" />
              <span>{isSubmitting ? "Importing..." : `Import ${rows.filter((r) => r.action !== "skip").length} Boundaries`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
