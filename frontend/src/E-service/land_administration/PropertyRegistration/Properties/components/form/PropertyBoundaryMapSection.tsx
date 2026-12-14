import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import type { Property } from "@/api/properties";
import { FormSection } from "@/components/common/forms";
import { DropzoneUploader } from "@/components/ui/DropzoneUploader";
import { useTrilingual } from "@/store/useLanguageStore";

export interface PropertyBoundaryMapSectionProps {
  existingProperty?: Property | null;
  boundaryMapFile: File | null;
  sectionNumber: string;
  handleBoundaryFileChange: (file: File) => void;
  setBoundaryMapFile: (file: File | null) => void;
}

export function PropertyBoundaryMapSection({
  existingProperty,
  boundaryMapFile,
  sectionNumber,
  handleBoundaryFileChange,
  setBoundaryMapFile,
}: PropertyBoundaryMapSectionProps) {
  const { t } = useTrilingual();
  return (
    <div className="space-y-4">
      <FormSection title={`${sectionNumber}. ${t("OFFICIAL BOUNDARY SURVEY MAP (PDF / GEOJSON / KML)", "公式 ድንበር ካርታ (PDF / GeoJSON / KML)", "KAARTAA DAANGAA DIRQISIISAA (PDF / GeoJSON / KML)")}`} />

      {existingProperty?.boundary_map_path && !boundaryMapFile && (
        <div className="flex items-center justify-between p-3 border border-emerald-200 bg-emerald-50 text-emerald-950 animate-in zoom-in-95 duration-200 rounded-none">
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 size={16} className="text-app-success shrink-0" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold">{t("Existing boundary map is registered", "ነባር ድንበር ካርታ ተመዝግቧል", "Kaartaan daangaa jiru galmoofame")}</p>
              <a
                href={existingProperty.boundary_map_url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-app-accent font-black hover:underline"
              >
                {t("Download / View Current Map File", "አሁን ያለውን ካርታ ያውርዱ / ይመልከቱ", "Faayilii Kaartaa Ammaa Buufadhu / Ilaali")}
              </a>
            </div>
          </div>
        </div>
      )}

      <DropzoneUploader
        label={t("Upload Boundary Survey Map", "ድንበር ካርታ ያስገቡ", "Kaartaa Daangaa Olkaa'i")}
        accept=".pdf,.kml,.geojson"
        maxSizeMB={10}
        existingFile={boundaryMapFile}
        onFileSelected={(f) => {
          if (f) handleBoundaryFileChange(f);
          else setBoundaryMapFile(null);
        }}
      />
    </div>
  );
}

export default PropertyBoundaryMapSection;
