import * as React from "react";
import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form";
import { MapPin } from "lucide-react";
import type { PropertyCategory, PropertyTypeFormSchema } from "@/api/propertyCategories";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { Road } from "@/api/roads";
import { FormSection, FormGrid, FormField, FormInput, FormSelect } from "@/components/common/forms";
import { SpatialMapEngine, type SpatialMapEngineMarker } from "@/components/gis";
import { PropertyTypeSelector } from "./PropertyTypeSelector";
import { useTrilingual } from "@/store/useLanguageStore";
import { isPointInPolygon, getGeoJsonCentroid, wktToFeatureGeoJson, parseBoundaryGeoJson, normalizeToFeatureGeoJson } from "@/lib/jurisdictionBoundary";
import { useJurisdictionBoundary } from "@/hooks/useJurisdictionBoundary";
import { useQuery } from "@tanstack/react-query";
import { spatialApi } from "@/api/spatial";

export interface PropertyLocationPanelProps {
  register: UseFormRegister<any>;
  setValue: UseFormSetValue<any>;
  errors: FieldErrors<any>;
  isEdit: boolean;
  categories: PropertyCategory[];
  propertyTypeId: string;
  allTerminalJurisdictions: Array<Jurisdiction | any>;
  selectedTerminal: (Jurisdiction | any) | null;
  availableRoads: Road[];
  formSchema: PropertyTypeFormSchema | null;
  addressPreview: string;
  detectingLocation: boolean;
  handleDetectLocation: () => void;
  hasCoordinates: boolean;
  parsedLat: number | null;
  parsedLng: number | null;
}

export function PropertyLocationPanel({
  register,
  setValue,
  errors,
  isEdit,
  categories,
  propertyTypeId,
  allTerminalJurisdictions,
  selectedTerminal,
  availableRoads,
  formSchema,
  addressPreview,
  detectingLocation,
  handleDetectLocation,
  hasCoordinates,
  parsedLat,
  parsedLng,
}: PropertyLocationPanelProps) {
  const { t } = useTrilingual();

  // 1. Authoritative Source of Truth: Query boundary from Jurisdiction Registry API
  const jurBoundaryTargetId = selectedTerminal?.public_id
    ? selectedTerminal.id
    : (selectedTerminal?.jurisdiction_id ?? selectedTerminal?.id);
  const { boundary: jurisdictionBoundary } = useJurisdictionBoundary(jurBoundaryTargetId);

  // 2. Query Terminal Spatial Geometry directly from Spatial API
  const { data: terminalSpatial } = useQuery({
    queryKey: ["jurisdiction-geometry-wkt", selectedTerminal?.id],
    queryFn: () => spatialApi.getJurisdictionGeometry(selectedTerminal!.id),
    enabled: !!selectedTerminal?.id,
    staleTime: 1000 * 60 * 5,
  });

  const effectiveBoundaryGeojson = React.useMemo(() => {
    return (
      selectedTerminal?.boundary_geojson ||
      selectedTerminal?.polygon_geojson ||
      jurisdictionBoundary?.geojson ||
      selectedTerminal?.jurisdiction?.boundary_geojson ||
      null
    );
  }, [jurisdictionBoundary, selectedTerminal]);

  const effectiveBoundaryWkt = React.useMemo(() => {
    return (
      selectedTerminal?.boundary_wkt ||
      terminalSpatial ||
      jurisdictionBoundary?.wkt ||
      selectedTerminal?.jurisdiction?.profile?.boundary_wkt ||
      null
    );
  }, [jurisdictionBoundary, selectedTerminal, terminalSpatial]);

  // Combined canonical GeoJSON feature for polygon rendering and map auto-fit
  const boundaryFeature = React.useMemo(() => {
    if (effectiveBoundaryGeojson) {
      const parsed = parseBoundaryGeoJson(effectiveBoundaryGeojson);
      const normalized = normalizeToFeatureGeoJson(parsed);
      if (normalized) return normalized;
    }
    if (effectiveBoundaryWkt) {
      return wktToFeatureGeoJson(effectiveBoundaryWkt);
    }
    return null;
  }, [effectiveBoundaryGeojson, effectiveBoundaryWkt]);

  const hasBoundary = Boolean(boundaryFeature);

  // Dynamic map center derived from boundary centroid or terminal coordinates (stable during pin clicks)
  const mapCenter = React.useMemo(() => {
    if (boundaryFeature) {
      const c = getGeoJsonCentroid(boundaryFeature as any);
      if (c) return [c.lng, c.lat] as [number, number];
    }
    if (jurisdictionBoundary?.point) return [jurisdictionBoundary.point.lng, jurisdictionBoundary.point.lat] as [number, number];
    if (selectedTerminal?.longitude && selectedTerminal?.latitude) {
      return [Number(selectedTerminal.longitude), Number(selectedTerminal.latitude)] as [number, number];
    }
    if (parsedLat != null && parsedLng != null) return [parsedLng, parsedLat] as [number, number];
    return [38.7578, 8.9806] as [number, number];
  }, [boundaryFeature, jurisdictionBoundary, selectedTerminal, parsedLat, parsedLng]);

  // Live Point-in-Polygon check against authoritative boundary
  const isInsideBoundary = React.useMemo(() => {
    if (!hasBoundary || parsedLat == null || parsedLng == null) return null;
    return isPointInPolygon(
      { lat: parsedLat, lng: parsedLng },
      boundaryFeature || effectiveBoundaryGeojson || effectiveBoundaryWkt
    );
  }, [hasBoundary, parsedLat, parsedLng, boundaryFeature, effectiveBoundaryGeojson, effectiveBoundaryWkt]);

  // Draggable property location pin for SpatialMapEngine
  const mapMarkers = React.useMemo((): SpatialMapEngineMarker[] => {
    if (!hasCoordinates || parsedLat == null || parsedLng == null) return [];
    return [
      {
        id: "property-pin",
        position: [parsedLng, parsedLat],
        draggable: true,
        color: isInsideBoundary === false ? "#ea580c" : "#16a34a",
        label:
          isInsideBoundary === false
            ? t("Outside Unit Boundary", "ከተርሚናል ክልል ውጭ", "Daangaa Kutaa Aladha")
            : t("Pinned Property Location", "የተመረጠ የይዞታ ቦታ", "Bakka Qabeenyaa"),
        size: 26,
        onDragEnd: (coords) => {
          setValue("latitude", coords.lat.toFixed(7), { shouldDirty: true, shouldValidate: true });
          setValue("longitude", coords.lng.toFixed(7), { shouldDirty: true, shouldValidate: true });
        },
      },
    ];
  }, [hasCoordinates, parsedLat, parsedLng, isInsideBoundary, setValue, t]);

  return (
    <div className="space-y-4">
      <FormSection title={`1. ${t("PROPERTY CLASSIFICATION & ADMINISTRATIVE LINKAGE", "የይዞታ ምደባ እና አስተዳደራዊ ትስስር", "RAMADDII QABEENYAA FI BULCHIINSA")}`} />

      {/* Hidden GPS coordinate inputs (automatically populated via map click / auto-detect) */}
      <input type="hidden" {...register("latitude")} />
      <input type="hidden" {...register("longitude")} />

      <FormGrid cols={3}>
        {/* Row 1: Property Classification, Parent Block, Access Road */}
        <FormField label={t("Property Classification", "የይዞታ ምደባ", "Ramaddii Qabeenyaa")} required error={errors.property_type_id?.message as string}>
          <input
            type="hidden"
            {...register("property_type_id", { required: t("Property classification is required", "የይዞታ ምደባ መመረጥ አለበት", "Ramaddii qabeenyaa filachuun dirqama") })}
          />
          <PropertyTypeSelector
            categories={categories}
            value={propertyTypeId}
            onChange={(val) => setValue("property_type_id", val, { shouldValidate: true })}
            error={errors.property_type_id?.message as string}
          />
        </FormField>

        <FormField label={t("Terminal Jurisdiction Unit", "ተርሚናል አስተዳደር ክፍል", "Kutaa Xumuraa Bulchiinsaa")} required error={errors.jurisdiction_public_id?.message as string}>
          <FormSelect
            {...register("jurisdiction_public_id", { required: !isEdit ? t("Terminal jurisdiction is required", "ተርሚናል አስተዳደር ክፍል መመረጥ አለበት", "Kutaa xumuraa filachuun dirqama") : false })}
            disabled={isEdit}
            isError={Boolean(errors.jurisdiction_public_id)}
            aria-label="Terminal Jurisdiction Unit"
          >
            <option value="">
              {allTerminalJurisdictions.length === 0 ? t("-- No Terminal Units Registered --", "-- ምንም የተመዘገበ ተርሚናል ክፍል የለም --", "-- Kutaaleen Xumuraa Hin Galmoofne --") : t("Select Terminal Unit", "ተርሚናል ክፍል ይምረጡ", "Kutaa Xumuraa Filadhaa")}
            </option>
            {allTerminalJurisdictions.map((b) => (
              <option key={b.public_id || b.id} value={b.public_id || b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </FormSelect>
        </FormField>

        <FormField label={t("Access Road", "መግቢያ መንገድ", "Daandii Seensaa")} hint={t("The road this property faces", "ይዞታው የሚዋሰነው መንገድ", "Daandii fuula qabeenyaa")}>
          <FormSelect {...register("road_id")} disabled={!selectedTerminal} aria-label="Access road">
            <option value="">
              {!selectedTerminal
                ? t("Select a terminal unit first", "መጀመሪያ ተርሚናል ክፍል ይምረጡ", "Jalqaba kutaa xumuraa filadhaa")
                : availableRoads.length === 0
                ? t("No roads found", "ምንም መንገድ አልተገኘም", "Daandiin hin argamne")
                : t("No specific road (unassigned)", "የተለየ መንገድ የለም", "Daandii murtaa'e hin qabu")}
            </option>
            {availableRoads.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.road_type ? `(${r.road_type})` : ""} {r.code ? `[${r.code}]` : ""}
              </option>
            ))}
          </FormSelect>
        </FormField>

        {/* Row 2: Property Number, GPS Alignment, Address Code Preview */}
        <FormField
          label={t("Property Number", "የይዞታ ቁጥር", "Lakk Qabeenyaa")}
          error={errors.property_number?.message as string}
          hint={!isEdit ? t("Auto-assigned if blank", "ባዶ ከሆነ በራስ-ሰር ይመደባል", "Homaa hin qabne yoo ta'e ofumaan kennama") : undefined}
        >
          <FormInput
            type="number"
            min={1}
            step={1}
            {...register("property_number", { min: { value: 1, message: t("Must be at least 1", "ቢያንስ 1 መሆን አለበት", "Yoo xiqqaate 1 ta'uu qaba") } })}
            className="font-mono"
            placeholder={isEdit ? "e.g. 42" : t("Auto-assigned", "በራስ-ሰር የሚሰጥ", "Ofumaan Kan Kennamu")}
          />
        </FormField>

        <FormField label={t("GPS Alignment", "የGPS ማስተካከያ", "Qindaa'ina GPS")} hint={hasCoordinates ? `📍 ${parsedLat?.toFixed(6)}, ${parsedLng?.toFixed(6)}` : t("Click map or auto-detect", "ካርታውን ይጫኑ ወይም በራስ-ሰር ያግኙ", "Kaartaa cuqaasaa")}>
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={detectingLocation}
            className="w-full h-[42px] flex items-center justify-center gap-2 px-3 text-[11px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 disabled:opacity-60 transition-colors border-[1.5px] border-app-muted rounded-none uppercase tracking-wider cursor-pointer"
          >
            <MapPin size={12} className={detectingLocation ? "animate-spin text-app-accent" : "text-app-accent"} />
            {detectingLocation ? t("Capturing Precise GPS...", "ትክክለኛ GPS በመያዝ ላይ...", "GPS Qabamaa Jira...") : t("Auto-Detect Location", "አካባቢን በራስ-ሰር አግኝ", "Bakka Ofumaan Argadhu")}
          </button>
        </FormField>

        <FormField label={t("Address Code Preview", "የአድራሻ ቅድመ-ዕይታ", "Durargii Koodii Teessoo")}>
          <div className="h-[42px] bg-app-dark px-3 flex items-center justify-between border-[1.5px] border-app-dark rounded-none">
            <span className="font-mono text-[12px] text-white font-bold tracking-wide truncate">
              {addressPreview || t("Awaiting terminal jurisdiction...", "ተርሚናል አስተዳደር በመጠባበቅ ላይ...", "Kutaa eeggataa...")}
            </span>
            {formSchema?.type?.supports_units && (
              <span className="text-[9px] font-bold uppercase bg-app-accent text-white px-1.5 py-0.5 ml-2 shrink-0">
                {t("Multi-Unit", "ባለብዙ ክፍል", "Kutaa Hedduu")}
              </span>
            )}
          </div>
        </FormField>
      </FormGrid>

      {/* Central SpatialMapEngine GIS Map Canvas */}
      <div className="border-[1.5px] border-app-muted mt-2 relative overflow-hidden shadow-xs">
        <SpatialMapEngine
          context="property-create"
          initialCenter={mapCenter}
          initialZoom={hasCoordinates ? 16 : hasBoundary ? 15 : 13}
          mode="view"
          parentBoundaryGeoJson={boundaryFeature}
          markers={mapMarkers}
          onMapClick={(coords) => {
            setValue("latitude", coords.lat.toFixed(7), { shouldDirty: true, shouldValidate: true });
            setValue("longitude", coords.lng.toFixed(7), { shouldDirty: true, shouldValidate: true });
          }}
          canonicalRoads={availableRoads}
          showCanonicalLayers={true}
          height="h-[480px]"
          showSearchBar={true}
          autoFit={true}
        />

        {/* Map Top Status Pill: Boundary Verification Indicator */}
        {hasBoundary && hasCoordinates && isInsideBoundary !== null && (
          <div className="absolute top-14 left-3 z-20 pointer-events-none">
            {isInsideBoundary ? (
              <div className="bg-emerald-700/95 text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md border border-emerald-500 rounded-none">
                <span>✓</span>
                <span>{t(`Inside ${selectedTerminal?.name || "Unit"} Boundary`, `በ${selectedTerminal?.name || "ተርሚናል"} ክልል ውስጥ ይገኛል`, `Daangaa ${selectedTerminal?.name || "Kutaa"} Keessa Jira`)}</span>
              </div>
            ) : (
              <div className="bg-amber-600/95 text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md border border-amber-400 animate-pulse rounded-none">
                <span>⚠️</span>
                <span>{t(`Outside ${selectedTerminal?.name || "Unit"} Boundary`, `ከ${selectedTerminal?.name || "ተርሚናል"} ክልል ውጭ ነው`, `Daangaa ${selectedTerminal?.name || "Kutaa"} Aladha`)}</span>
              </div>
            )}
          </div>
        )}

        {/* Map Bottom Helper Hint */}
        <div className="absolute bottom-2 left-2 bg-slate-900/90 text-white px-2 py-1 text-[9px] font-bold uppercase select-none pointer-events-none z-10 border border-slate-700">
          {hasCoordinates
            ? t("Drag pin to refine exact location", "ትክክለኛውን ቦታ ለማስተካከል ምልክቱን ይጎትቱ", "Bakka sirrii sirreessuuf mallattoo harkisaa")
            : hasBoundary
            ? t(`Click inside ${selectedTerminal?.name || "unit"} to place property pin`, `ይዞታውን ለማስቀመጥ በ${selectedTerminal?.name || "ተርሚናል"} ውስጥ ካርታውን ይጫኑ`, `Mallattoo qabeenyaa kaa'uuf ${selectedTerminal?.name || "kutaa"} keessa cuqaasaa`)
            : t("Click map to set property location", "የይዞታውን ቦታ ለመምረጥ ካርታውን ይጫኑ", "Bakka qabeenyaa filachuuf kaartaa cuqaasaa")}
        </div>
      </div>
    </div>
  );
}

export default PropertyLocationPanel;
