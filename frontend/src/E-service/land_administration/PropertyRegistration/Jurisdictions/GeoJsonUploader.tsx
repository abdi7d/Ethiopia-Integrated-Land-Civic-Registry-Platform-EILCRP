import React from "react";
import { Upload, FileJson, CheckCircle2, AlertCircle, X, Layers, Archive } from "lucide-react";
import JSZip from "jszip";
import { extractBoundaryFromGeoJson, normalizeToFeatureGeoJson } from "@/lib/jurisdictionBoundary";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value?: Record<string, any> | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (geojson: Record<string, any> | null, meta?: { featureCount: number; vertexCount: number; fileName?: string }) => void;
}

interface ZipEntryOption {
  name: string;
  size: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parsedGeoJson: Record<string, any>;
  featureCount: number;
  vertexCount: number;
}

const VALID_TYPES = ["FeatureCollection", "Feature", "Polygon", "MultiPolygon", "GeometryCollection", "Point"];

export interface FeatureOption {
  index: number;
  name: string;
  code?: string;
  parentPath?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  feature: Record<string, any>;
  vertexCount: number;
}

export function getFeatureAttributes(feat: any, idx: number): {
  name: string;
  code?: string;
  parentPath?: string;
} {
  const p = feat.properties || feat.tags || {};

  // 1. Build a normalized lowercase key map for case-insensitive lookup
  const propMap: Record<string, any> = {};
  for (const key of Object.keys(p)) {
    propMap[key.toLowerCase().trim()] = p[key];
  }

  // 2. Candidate keys for Name (ordered by specificity for Ethiopia Admin 3 -> 2 -> 1 -> 0 -> generic)
  const nameKeys = [
    // Admin 3 / Woreda / Sub-City
    "adm3_en", "adm3_name", "adm3_ref", "admin3name_en", "admin3name", "admin3_name",
    "w_name", "woreda_name", "woreda", "w_name_en", "w_name_am", "woreda_en", "woreda_am",
    "woredano", "name_3", "varname_3", "nl_name_3", "subcity", "sub_city", "subcity_name",
    // Admin 2 / Zone
    "adm2_en", "adm2_name", "adm2_ref", "admin2name_en", "admin2name", "admin2_name",
    "zone_name", "z_name", "zone", "zone_en", "zone_am", "name_2", "varname_2",
    // Admin 1 / Region
    "adm1_en", "adm1_name", "adm1_ref", "admin1name_en", "admin1name", "admin1_name",
    "region_name", "r_name", "region", "region_en", "region_am", "name_1", "varname_1",
    // Admin 0 / Country
    "adm0_en", "adm0_name", "admin0name_en", "admin0name", "country", "country_name", "name_0",
    // Generic GIS / GeoBoundaries / OSM / ESRI
    "shapename", "shapegroup", "shape_name", "shape_group",
    "name", "title", "label", "place_name", "display_name", "unit_name", "admin_name", "loc_name"
  ];

  let resolvedName: string | undefined;

  for (const k of nameKeys) {
    const val = propMap[k];
    if (val && typeof val === "string" && val.trim().length > 0 && !val.trim().match(/^[0-9]+$/)) {
      resolvedName = val.trim();
      break;
    }
  }

  // Fallback: search keys containing 'name', 'woreda', 'kebele', 'zone', 'region', 'city'
  if (!resolvedName) {
    for (const [key, val] of Object.entries(propMap)) {
      if (
        (key.includes("name") || key.includes("woreda") || key.includes("zone") || key.includes("region") || key.includes("city") || key.includes("kebele") || key.includes("admin")) &&
        !key.includes("code") && !key.includes("id") && !key.includes("pcode") && !key.includes("date") && !key.includes("iso")
      ) {
        if (val && typeof val === "string" && val.trim().length >= 2 && !val.trim().match(/^[0-9]+$/)) {
          resolvedName = val.trim();
          break;
        }
      }
    }
  }

  // Fallback 2: Any string property (>= 2 chars) that is not a URL, UUID, or ISO date
  if (!resolvedName) {
    for (const [key, val] of Object.entries(propMap)) {
      if (typeof val === "string" && val.trim().length >= 2) {
        const trimmed = val.trim();
        if (!trimmed.startsWith("http") && !trimmed.match(/^\d{4}-\d{2}-\d{2}/) && !trimmed.match(/^[0-9a-f-]{36}$/i)) {
          resolvedName = trimmed;
          break;
        }
      }
    }
  }

  const finalName = resolvedName || `Feature ${idx + 1}`;

  // 3. Resolve Code (PCode, ISO, or ID)
  const codeKeys = [
    "adm3_pcode", "admin3pcode", "w_pcode", "adm3_code",
    "adm2_pcode", "admin2pcode", "z_pcode", "adm2_code",
    "adm1_pcode", "admin1pcode", "r_pcode", "adm1_code",
    "adm0_pcode", "admin0pcode", "adm0_code",
    "shapeiso", "shapeid", "pcode", "code", "iso", "id"
  ];
  let resolvedCode: string | undefined;
  for (const k of codeKeys) {
    const val = propMap[k];
    if (val != null && String(val).trim().length > 0) {
      resolvedCode = String(val).trim();
      break;
    }
  }

  // 4. Resolve Parent Hierarchy Path (e.g. Zone → Region)
  const parentZoneKeys = ["adm2_en", "adm2_name", "admin2name_en", "zone_name", "z_name", "zone", "name_2"];
  const parentRegionKeys = ["adm1_en", "adm1_name", "admin1name_en", "region_name", "r_name", "region", "name_1"];

  let zoneName: string | undefined;
  let regionName: string | undefined;

  for (const k of parentZoneKeys) {
    const val = propMap[k];
    if (val && typeof val === "string" && val.trim() && val.trim().toLowerCase() !== finalName.toLowerCase()) {
      zoneName = val.trim();
      break;
    }
  }

  for (const k of parentRegionKeys) {
    const val = propMap[k];
    if (val && typeof val === "string" && val.trim() && val.trim().toLowerCase() !== finalName.toLowerCase() && val.trim().toLowerCase() !== zoneName?.toLowerCase()) {
      regionName = val.trim();
      break;
    }
  }

  let parentPath: string | undefined;
  if (zoneName && regionName) {
    parentPath = `${zoneName} → ${regionName}`;
  } else if (zoneName) {
    parentPath = zoneName;
  } else if (regionName) {
    parentPath = regionName;
  }

  return {
    name: finalName,
    code: resolvedCode,
    parentPath,
  };
}

export default function GeoJsonUploader({ value, onChange }: Props) {
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [warning, setWarning] = React.useState<string | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [stats, setStats] = React.useState<{ features: number; vertices: number } | null>(null);
  const [zipEntries, setZipEntries] = React.useState<ZipEntryOption[]>([]);
  const [isProcessingZip, setIsProcessingZip] = React.useState(false);
  const [availableFeatures, setAvailableFeatures] = React.useState<FeatureOption[]>([]);
  const [selectedFeatureIdx, setSelectedFeatureIdx] = React.useState<number | "all">(0);
  const [featureSearch, setFeatureSearch] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!value) {
      setFileName(null);
      setStats(null);
      setZipEntries([]);
      setAvailableFeatures([]);
    }
  }, [value]);

  const countVertices = (parsed: any): number => {
    let count = 0;
    const countCoords = (coords: any) => {
      if (!Array.isArray(coords)) return;
      if (coords.length >= 2 && typeof coords[0] === "number" && typeof coords[1] === "number") {
        count++;
        return;
      }
      coords.forEach(countCoords);
    };

    if (parsed?.type === "FeatureCollection" && Array.isArray(parsed.features)) {
      parsed.features.forEach((f: any) => countCoords(f?.geometry?.coordinates));
    } else if (parsed?.geometry?.coordinates) {
      countCoords(parsed.geometry.coordinates);
    } else if (parsed?.coordinates) {
      countCoords(parsed.coordinates);
    }
    return count;
  };

  const parseKmlToGeoJson = (kmlText: string): Record<string, any> => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(kmlText, "text/xml");
    const coordinatesNodes = xmlDoc.getElementsByTagName("coordinates");

    if (coordinatesNodes.length === 0) {
      throw new Error("No <coordinates> elements found in KML file.");
    }

    const polygons: number[][][] = [];
    for (let i = 0; i < coordinatesNodes.length; i++) {
      const text = coordinatesNodes[i].textContent?.trim() || "";
      const tuples = text.split(/\s+/).filter(Boolean);
      const ring: number[][] = [];
      for (const tuple of tuples) {
        const parts = tuple.split(",").map(Number);
        if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
          ring.push([parts[0], parts[1]]); // [lng, lat]
        }
      }
      if (ring.length >= 3) {
        if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) {
          ring.push([...ring[0]]);
        }
        polygons.push(ring);
      }
    }

    if (polygons.length === 0) {
      throw new Error("Could not construct a valid polygon from KML coordinates.");
    }

    return {
      type: "Feature",
      properties: { source: "KML Import" },
      geometry: {
        type: "Polygon",
        coordinates: polygons,
      },
    };
  };

  const applyParsedDataset = (parsed: any, sourceName: string) => {
    const normalized = normalizeToFeatureGeoJson(parsed) || parsed;
    const rawFeatures: any[] = normalized.type === "FeatureCollection" ? normalized.features : [normalized];
    const featOpts: FeatureOption[] = rawFeatures.map((feat: any, idx: number) => {
      const { name, code, parentPath } = getFeatureAttributes(feat, idx);
      const vCount = countVertices(feat);
      return {
        index: idx,
        name,
        code,
        parentPath,
        feature: feat,
        vertexCount: vCount,
      };
    });

    setAvailableFeatures(featOpts);
    setFeatureSearch("");

    if (featOpts.length === 1) {
      // Single feature (e.g. eth_admin0 for Ethiopia)
      const single = featOpts[0];
      setSelectedFeatureIdx(0);
      setFileName(`${sourceName} → ${single.name}`);
      setStats({ features: 1, vertices: single.vertexCount });
      const geom = normalizeToFeatureGeoJson(single.feature) || single.feature;
      onChange(geom, {
        featureCount: 1,
        vertexCount: single.vertexCount,
        fileName: single.name,
      });
    } else {
      // Multi-feature collection (e.g. eth_admin3 with 1,148 woredas)
      const first = featOpts[0];
      setSelectedFeatureIdx(0);
      setFileName(`${sourceName} (${featOpts.length} features)`);
      setStats({ features: 1, vertices: first.vertexCount });
      const geom = normalizeToFeatureGeoJson(first.feature) || first.feature;
      onChange(geom, {
        featureCount: 1,
        vertexCount: first.vertexCount,
        fileName: first.name,
      });
    }
  };

  const handleSelectFeature = (idx: number | "all") => {
    setSelectedFeatureIdx(idx);
    if (idx === "all") {
      // Combine all features into FeatureCollection
      const allGeoJson = {
        type: "FeatureCollection",
        features: availableFeatures.map((f) => normalizeToFeatureGeoJson(f.feature) || f.feature),
      };
      const totalVertices = countVertices(allGeoJson);
      setStats({ features: availableFeatures.length, vertices: totalVertices });
      onChange(allGeoJson, {
        featureCount: availableFeatures.length,
        vertexCount: totalVertices,
        fileName: `All ${availableFeatures.length} Features`,
      });
    } else {
      const selected = availableFeatures[idx];
      if (!selected) return;
      const geom = normalizeToFeatureGeoJson(selected.feature) || selected.feature;
      setStats({ features: 1, vertices: selected.vertexCount });
      onChange(geom, {
        featureCount: 1,
        vertexCount: selected.vertexCount,
        fileName: selected.parentPath ? `${selected.name} (${selected.parentPath})` : selected.name,
      });
    }
  };

  const processFile = async (file: File) => {
    setError(null);
    setWarning(null);
    setZipEntries([]);
    setAvailableFeatures([]);

    const isZip = Boolean(file.name.match(/\.zip$/i));
    const isJson = Boolean(file.name.match(/\.(geojson|json)$/i));
    const isKml = Boolean(file.name.match(/\.(kml|xml)$/i));

    if (!isZip && !isJson && !isKml) {
      setError("Supported formats: .zip, .geojson, .json, .kml");
      return;
    }

    if (file.size > 80 * 1024 * 1024) {
      setError("Max 80 MB allowed");
      return;
    }

    // ── Handle Zip Files ──
    if (isZip) {
      setIsProcessingZip(true);
      try {
        const zip = await JSZip.loadAsync(file);
        const extractedEntries: ZipEntryOption[] = [];

        for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
          if (zipEntry.dir || relativePath.includes("__MACOSX") || relativePath.startsWith("._")) continue;
          
          if (relativePath.match(/\.(geojson|json)$/i)) {
            try {
              const text = await zipEntry.async("string");
              const parsed = JSON.parse(text);
              if (parsed && typeof parsed === "object" && parsed.type && VALID_TYPES.includes(parsed.type)) {
                const normalized = normalizeToFeatureGeoJson(parsed) || parsed;
                const features = normalized.type === "FeatureCollection" ? normalized.features : [normalized];
                const vertices = countVertices(normalized);
                extractedEntries.push({
                  name: relativePath,
                  size: text.length,
                  parsedGeoJson: normalized,
                  featureCount: features?.length || 1,
                  vertexCount: vertices,
                });
              }
            } catch {
              // Ignore non-json files inside zip
            }
          } else if (relativePath.match(/\.(kml|xml)$/i)) {
            try {
              const text = await zipEntry.async("string");
              const parsed = parseKmlToGeoJson(text);
              const normalized = normalizeToFeatureGeoJson(parsed) || parsed;
              const vertices = countVertices(normalized);
              extractedEntries.push({
                name: relativePath,
                size: text.length,
                parsedGeoJson: normalized,
                featureCount: 1,
                vertexCount: vertices,
              });
            } catch {
              // Ignore invalid kml files
            }
          }
        }

        if (extractedEntries.length === 0) {
          throw new Error("No valid .geojson, .json, or .kml boundary layers found inside this zip file.");
        }

        setZipEntries(extractedEntries);

        // Auto-select preferred entry (ADM0 or ADM1 or ADM3)
        const preferred =
          extractedEntries.find((e) => e.name.toLowerCase().includes("adm3")) ||
          extractedEntries.find((e) => e.name.toLowerCase().includes("adm2")) ||
          extractedEntries.find((e) => e.name.toLowerCase().includes("adm1")) ||
          extractedEntries.find((e) => e.name.toLowerCase().includes("adm0")) ||
          extractedEntries[0];

        applyParsedDataset(preferred.parsedGeoJson, preferred.name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to extract and parse GIS zip archive");
        onChange(null);
      } finally {
        setIsProcessingZip(false);
      }
      return;
    }

    // ── Handle Individual GeoJSON / KML Files ──
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        let parsed: Record<string, any>;

        if (isKml) {
          parsed = parseKmlToGeoJson(text);
        } else {
          parsed = JSON.parse(text);
        }

        if (!parsed || typeof parsed !== "object") throw new Error("Not a valid GIS object");
        if (!parsed.type || !VALID_TYPES.includes(parsed.type)) {
          throw new Error(`Unsupported GeoJSON type: ${parsed.type || "unknown"}`);
        }

        applyParsedDataset(parsed, file.name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid GIS file format");
        onChange(null);
      }
    };
    reader.readAsText(file);
  };

  const handleSelectZipEntry = (entry: ZipEntryOption) => {
    applyParsedDataset(entry.parsedGeoJson, entry.name);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFileName(null);
    setError(null);
    setWarning(null);
    setStats(null);
    setZipEntries([]);
    setAvailableFeatures([]);
    onChange(null);
  };

  const filteredFeatures = React.useMemo(() => {
    if (!featureSearch.trim()) return availableFeatures;
    const q = featureSearch.toLowerCase().trim();
    return availableFeatures.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.code && f.code.toLowerCase().includes(q)) ||
        (f.parentPath && f.parentPath.toLowerCase().includes(q))
    );
  }, [availableFeatures, featureSearch]);

  const activeFeature = typeof selectedFeatureIdx === "number" ? availableFeatures[selectedFeatureIdx] : null;

  return (
    <div className="relative w-full font-sans space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept=".zip,.geojson,.json,.kml,.xml,application/zip,application/x-zip-compressed,application/octet-stream"
        className="hidden"
        onChange={handleFileChange}
      />

      {!value ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex flex-col items-center justify-center p-6 border-2 border-dashed cursor-pointer rounded-none transition-all ${
            dragging
              ? "border-app-dark bg-slate-100"
              : "border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-app-muted"
          }`}
        >
          <div className="flex items-center gap-2 text-app-dark mb-1">
            <Upload className="h-5 w-5 text-app-muted" />
            <span className="text-xs font-bold font-sans">
              {isProcessingZip ? "Unzipping & Parsing Archive..." : "Upload GIS Boundary File or ZIP Archive"}
            </span>
          </div>
          <p className="text-[11px] text-app-muted text-center font-sans">
            Drag & drop or click to browse (<code className="font-mono text-[10px]">.zip, .geojson, .json, .kml</code>)
          </p>
          <span className="mt-2 text-[10px] text-slate-400 font-mono">
            Directly accepts HDX COD-AB ZIP or extracted GeoJSON files · Max 80MB
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          {/* File Header Bar */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-300 rounded-none">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 bg-app-dark flex items-center justify-center shrink-0">
                {zipEntries.length > 0 ? <Archive className="h-4 w-4 text-white" /> : <FileJson className="h-4 w-4 text-white" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-app-dark truncate font-sans">
                    {activeFeature
                      ? `Selected Feature: ${activeFeature.name}${activeFeature.parentPath ? ` (${activeFeature.parentPath})` : ""}`
                      : fileName || "Boundary Geometry Loaded"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-app-success font-sans">
                    <CheckCircle2 className="h-3 w-3" /> Validated
                  </span>
                </div>
                {stats && (
                  <div className="text-[10px] text-app-muted flex items-center gap-3 mt-0.5 font-mono">
                    <span>{stats.features} feature(s) active</span>
                    <span>·</span>
                    <span>{stats.vertices.toLocaleString()} boundary vertices</span>
                    {availableFeatures.length > 1 && (
                      <span className="text-app-accent font-bold">
                        (Feature {typeof selectedFeatureIdx === "number" ? selectedFeatureIdx + 1 : "All"} of {availableFeatures.length})
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-slate-400 hover:text-app-accent-dark transition-colors cursor-pointer"
              title="Remove file"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* If zip archive has multiple boundary levels, provide switch pills */}
          {zipEntries.length > 1 && (
            <div className="p-2.5 bg-slate-100 border border-slate-200 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase text-slate-500 mr-1">
                Layers in Archive ({zipEntries.length}):
              </span>
              {zipEntries.map((entry) => {
                const isActive = fileName?.includes(entry.name);
                return (
                  <button
                    key={entry.name}
                    type="button"
                    onClick={() => handleSelectZipEntry(entry)}
                    className={`px-2 py-1 text-[10.5px] font-bold transition-all rounded-none cursor-pointer border ${
                      isActive
                        ? "bg-app-dark text-white border-app-dark shadow-xs"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    <span>{entry.name}</span>
                    <span className="ml-1 text-[9px] font-mono opacity-80">({entry.featureCount} feat)</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* If layer has multiple features, provide instant search and single-feature selector */}
          {availableFeatures.length > 1 && (
            <div className="p-3 bg-white border border-slate-300 rounded-none space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-app-dark flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-app-accent" />
                  Select Specific Jurisdiction Unit ({availableFeatures.length} Available):
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {filteredFeatures.length === availableFeatures.length
                    ? `${availableFeatures.length} administrative units in file`
                    : `Showing ${filteredFeatures.length} of ${availableFeatures.length} matching units`}
                </span>
              </div>

              {/* Instant Search Bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={featureSearch}
                    onChange={(e) => setFeatureSearch(e.target.value)}
                    placeholder="Search by name, zone, region or PCode (e.g. Gelan, Bole, Sheger, Hawassa, ET041604)..."
                    className="w-full text-xs border border-slate-300 pl-3 pr-8 py-2 bg-slate-50 rounded-none focus:outline-none focus:border-app-accent font-sans"
                  />
                  {featureSearch && (
                    <button
                      type="button"
                      onClick={() => setFeatureSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-app-dark"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectFeature("all")}
                  className={`px-3 py-2 text-xs font-bold rounded-none cursor-pointer border whitespace-nowrap ${
                    selectedFeatureIdx === "all"
                      ? "bg-app-dark text-white border-app-dark"
                      : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                  }`}
                >
                  Use All ({availableFeatures.length})
                </button>
              </div>

              {/* Instant Filtered Feature Cards / Grid */}
              <div className="max-h-56 overflow-y-auto no-scrollbar grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 p-1 bg-slate-50 border border-slate-200">
                {filteredFeatures.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-slate-400 font-sans">
                    No jurisdiction unit matches &quot;{featureSearch}&quot;. Try searching another name or PCode.
                  </div>
                ) : (
                  filteredFeatures.slice(0, 60).map((feat) => {
                    const isSelected = selectedFeatureIdx === feat.index;
                    return (
                      <button
                        key={feat.index}
                        type="button"
                        onClick={() => handleSelectFeature(feat.index)}
                        className={`p-2 text-left transition-all rounded-none cursor-pointer border flex flex-col justify-between gap-1 ${
                          isSelected
                            ? "bg-app-accent text-white border-app-accent shadow-xs"
                            : "bg-white text-app-dark border-slate-300 hover:bg-slate-100 hover:border-slate-400"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-xs leading-tight font-sans truncate">
                            {feat.name}
                          </span>
                          {feat.code && (
                            <span className={`text-[9.5px] font-mono px-1 py-0.2 shrink-0 ${
                              isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}>
                              {feat.code}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10px] gap-1 opacity-80">
                          <span className="truncate font-sans">
                            {feat.parentPath || "Unit"}
                          </span>
                          <span className="font-mono text-[9px] shrink-0">
                            {feat.vertexCount.toLocaleString()} pts
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {filteredFeatures.length > 60 && (
                <div className="text-center text-[10.5px] text-slate-500 font-mono">
                  Showing first 60 results. Refine your search term to pinpoint specific units.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-2 flex items-center gap-2 p-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded-none font-sans">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {warning && (
        <div className="mt-2 flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-none font-sans">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}
    </div>
  );
}
