/**
 * PropertyFormPage — Full-page modular create/edit form for properties.
 *
 * Architecture:
 *   - Modular form subcomponents located in `./components/form/`
 *   - Adheres to AGENTS.md clean code rules & #2b2d42 dark slate charcoal palette
 *   - Schema-driven dynamic attribute rendering
 *   - Dynamic stakeholder & subtype dispatching
 */

import * as React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { RefreshCcw, Save, AlertCircle, Sparkles } from "lucide-react";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import OdaaLoader from "@/components/common/OdaaLoader";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  useCreateProperty,
  useUpdateProperty,
  useProperty,
  useTransitionPropertyStatus,
} from "@/hooks/useProperties";
import {
  usePropertyCategories,
  usePropertyTypeFormSchema,
} from "@/hooks/usePropertyCategories";
import { useJurisdictions } from "@/hooks/useJurisdictions";
import { useRoads } from "@/hooks/useRoads";
import api from "@/api";
import { propertyApi, type Property } from "@/api/properties";
import RegistrationSuccessModal from "../shared/RegistrationSuccessModal";
import { DynamicStakeholderForm, type OwnerData, type OwnerFiles } from "@/components/common/stakeholder";
import { FormSection } from "@/components/common/forms";
import { useTrilingual } from "@/store/useLanguageStore";
import {
  PropertyLocationPanel,
  PropertyStructuralSection,
  DynamicSection,
  UnitsPreviewSection,
  PropertyBoundaryMapSection,
  type UnitRow,
} from "./components/form";

const EMPTY_OWNER: OwnerData = {
  first_name: "",
  middle_name: "",
  last_name: "",
  gender: "",
  date_of_birth: "",
  phone: "",
  fayda_fin: "",
  nationality: "Ethiopian",
  marital_status: "",
  occupation: "",
  blood_group: "",
  disability_status: "none",
  mother_name: "",
  birth_place: "",
  kebele: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  ownership_type: "sole",
  ownership_share: "1",
  title_deed_number: "",
  land_holding_certificate_number: "",
  acquisition_method: "purchase",
  work_email: "",
  employee_id: "",
  designation: "Principal",
  attached_resident_id: "",
  external_kebele_id: "",
  commuter_home_city: "",
  is_local_resident: true,
};

const EMPTY_OWNER_FILES: OwnerFiles = {
  photoFile: null,
  idCardFile: null,
  titleDeedFile: null,
};

interface FormValues {
  jurisdiction_public_id: string;
  road_id: string;
  property_number: string;
  property_type_id: string;
  latitude: string;
  longitude: string;
  land_area_sqm: string;
  total_floors: string;
  basement_floors: string;
  year_of_construction: string;
  structure_type: string;
  physical_condition: string;
  construction_status: string;
  water_utility_id: string;
  electricity_utility_id: string;
}

export default function PropertyFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEdit = !!id;

  const prefilledJurisdictionId =
    searchParams.get("jurisdiction_public_id") ?? searchParams.get("jurisdiction_id") ?? "";

  const { data: existingProperty, isLoading: loadingProperty } = useProperty(
    isEdit ? Number(id) : undefined
  );
  const { data: terminalsData } = useJurisdictions({ is_terminal: true, flat: true, per_page: 500 });
  const { data: categories = [] } = usePropertyCategories(true);
  const allTerminalJurisdictions = terminalsData?.data ?? [];

  const createMut = useCreateProperty();
  const updateMut = useUpdateProperty();
  const transitionMut = useTransitionPropertyStatus();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      jurisdiction_public_id: prefilledJurisdictionId,
      road_id: "",
      property_number: "",
      property_type_id: "",
      latitude: "",
      longitude: "",
      land_area_sqm: "",
      total_floors: "",
      basement_floors: "0",
      year_of_construction: "",
      structure_type: "",
      physical_condition: "good",
      construction_status: "completed",
      water_utility_id: "",
      electricity_utility_id: "",
    },
  });

  // Auto-select terminal jurisdiction in form when terminals data arrives or when prefilled ID is provided
  React.useEffect(() => {
    if (prefilledJurisdictionId && allTerminalJurisdictions.length > 0) {
      const match = allTerminalJurisdictions.find(
        (b) =>
          String(b.public_id) === String(prefilledJurisdictionId) ||
          String(b.id) === String(prefilledJurisdictionId) ||
          String((b as any).jurisdiction_id) === String(prefilledJurisdictionId)
      );
      if (match) {
        setValue("jurisdiction_public_id", match.public_id || String(match.id), { shouldValidate: true });
      }
    }
  }, [prefilledJurisdictionId, allTerminalJurisdictions, setValue]);

  const jurisdictionPublicId = watch("jurisdiction_public_id");
  const selectedTerminal = React.useMemo(
    () =>
      allTerminalJurisdictions.find(
        (b) =>
          String(b.public_id) === String(jurisdictionPublicId) ||
          String(b.id) === String(jurisdictionPublicId) ||
          String((b as any).jurisdiction_id) === String(jurisdictionPublicId)
      ) || null,
    [allTerminalJurisdictions, jurisdictionPublicId]
  );

  // Fetch roads scoped to the selected terminal jurisdiction
  const { data: roadsData } = useRoads(
    selectedTerminal?.public_id
      ? {
          jurisdiction_public_id: selectedTerminal.public_id,
          status: "active",
          per_page: 100,
        }
      : selectedTerminal?.id
      ? {
          jurisdiction_id: selectedTerminal.id,
          status: "active",
          per_page: 100,
        }
      : undefined
  );
  const availableRoads = React.useMemo(() => {
    if (Array.isArray(roadsData?.data)) return roadsData.data;
    if (Array.isArray((roadsData as any)?.data?.data)) return (roadsData as any).data.data;
    if (Array.isArray(roadsData)) return roadsData;
    return [];
  }, [roadsData]);

  // Auto-fill road_id from terminal's primary road when terminal changes
  React.useEffect(() => {
    if (selectedTerminal?.road_id && !isEdit) {
      setValue("road_id", String(selectedTerminal.road_id));
    }
  }, [selectedTerminal, isEdit, setValue]);

  const propertyTypeId = watch("property_type_id");
  const propertyNumber = watch("property_number");
  const latitude = watch("latitude");
  const longitude = watch("longitude");

  const parsedLat = React.useMemo(() => {
    const lat = parseFloat(String(latitude));
    return isNaN(lat) || lat < -90 || lat > 90 ? null : lat;
  }, [latitude]);

  const parsedLng = React.useMemo(() => {
    const lng = parseFloat(String(longitude));
    return isNaN(lng) || lng < -180 || lng > 180 ? null : lng;
  }, [longitude]);

  const hasCoordinates = parsedLat !== null && parsedLng !== null;

  // Dynamic data state
  const [dynamicData, setDynamicData] = React.useState<Record<string, unknown>>({});
  const [dynamicFieldErrors, setDynamicFieldErrors] = React.useState<Record<string, string>>({});
  const setDynamicField = (code: string, val: unknown) => {
    setDynamicData((p) => ({ ...p, [code]: val }));
    if (dynamicFieldErrors[code] || dynamicFieldErrors[`dynamic_data.${code}`]) {
      setDynamicFieldErrors((prev) => {
        const next = { ...prev };
        delete next[code];
        delete next[`dynamic_data.${code}`];
        return next;
      });
    }
  };

  // Units preview state
  const [unitRows, setUnitRows] = React.useState<UnitRow[]>([]);

  // Owner registration state — default to ON, ID default to FALSE (Draft Mode)
  const [ownerEnabled, setOwnerEnabled] = React.useState(true);
  const [hasId, setHasId] = React.useState(false);
  const [ownerDataList, setOwnerDataList] = React.useState<OwnerData[]>([
    { ...EMPTY_OWNER },
  ]);
  const [ownerFilesList, setOwnerFilesList] = React.useState<OwnerFiles[]>([
    { ...EMPTY_OWNER_FILES },
  ]);

  // GPS capture state
  const [detectingLocation, setDetectingLocation] = React.useState(false);

  // Boundary survey map upload states
  const [boundaryMapFile, setBoundaryMapFile] = React.useState<File | null>(null);

  // Success modal state
  const [successModalOpen, setSuccessModalOpen] = React.useState(false);
  const [registeredProperty, setRegisteredProperty] = React.useState<Property | null>(null);

  // Geolocation coordinates detection
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setDetectingLocation(true);
    const loadingToast = toast.loading("Capturing precise GPS coordinates from device...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue("latitude", position.coords.latitude.toFixed(7));
        setValue("longitude", position.coords.longitude.toFixed(7));
        toast.dismiss(loadingToast);
        toast.success("GPS coordinates captured successfully!");
        setDetectingLocation(false);
      },
      (error) => {
        toast.dismiss(loadingToast);
        let msg = "Failed to detect location";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "GPS permission was denied by the browser";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = "GPS satellite coordinates are unavailable";
        } else if (error.code === error.TIMEOUT) {
          msg = "Location detection timed out";
        }
        toast.error(msg);
        setDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Boundary survey file drag and drop upload
  const handleBoundaryFileChange = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "geojson", "kml"].includes(ext || "")) {
      toast.error("Unsupported file type! Please upload a PDF, GeoJSON, or KML file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File is too large! Maximum limit is 10MB.");
      return;
    }
    setBoundaryMapFile(file);
    toast.success("Survey map attached!");
  };

  // Sync owner kebele with selected terminal jurisdiction
  React.useEffect(() => {
    if (selectedTerminal && !isEdit) {
      const jur = (selectedTerminal as any).jurisdiction || selectedTerminal;
      const jurName = jur?.name || "";
      setOwnerDataList((prev) =>
        prev.map((od) => ({
          ...od,
          kebele: jurName,
        }))
      );
    }
  }, [selectedTerminal, isEdit]);

  // Load form schema when type selected
  const { data: formSchema } = usePropertyTypeFormSchema(
    propertyTypeId ? Number(propertyTypeId) : undefined
  );

  // Reset unit rows when property type (and thus formSchema) changes
  React.useEffect(() => {
    if (
      formSchema?.type?.supports_units &&
      Array.isArray(formSchema.type.default_units)
    ) {
      setUnitRows(
        formSchema.type.default_units.map((u: any) => ({
          unit_number: u.unit_number ?? "",
          unit_name: u.unit_name ?? "",
          unit_type: u.unit_type ?? "residential",
          floor_number: u.floor_number != null ? String(u.floor_number) : "",
          area_sqm: u.area_sqm != null ? String(u.area_sqm) : "",
          room_count: u.room_count != null ? String(u.room_count) : "",
          bathroom_count: u.bathroom_count != null ? String(u.bathroom_count) : "",
          sub_meter_water: u.sub_meter_water ?? "",
          sub_meter_electricity: u.sub_meter_electricity ?? "",
        }))
      );
    } else {
      setUnitRows([]);
    }

    const isNonRes =
      formSchema?.type?.category?.code &&
      formSchema?.type?.category?.code !== "residential";
    if (isNonRes) {
      setOwnerEnabled(true);
    }
  }, [formSchema]);

  // Populate form when editing
  React.useEffect(() => {
    if (existingProperty && isEdit) {
      setValue(
        "jurisdiction_public_id",
        existingProperty.jurisdiction_public_id ||
          (existingProperty.jurisdiction_snapshot as any)?.public_id ||
          ""
      );
      setValue(
        "road_id",
        existingProperty.road_id ? String(existingProperty.road_id) : ""
      );
      setValue("property_number", String(existingProperty.property_number));
      setValue(
        "property_type_id",
        existingProperty.property_type
          ? String(existingProperty.property_type.id)
          : ""
      );
      setValue(
        "latitude",
        existingProperty.latitude != null ? String(existingProperty.latitude) : ""
      );
      setValue(
        "longitude",
        existingProperty.longitude != null ? String(existingProperty.longitude) : ""
      );
      setValue(
        "land_area_sqm",
        existingProperty.land_area_sqm != null
          ? String(existingProperty.land_area_sqm)
          : ""
      );
      setValue(
        "total_floors",
        existingProperty.total_floors != null
          ? String(existingProperty.total_floors)
          : ""
      );
      setValue(
        "basement_floors",
        existingProperty.basement_floors != null
          ? String(existingProperty.basement_floors)
          : "0"
      );
      setValue(
        "year_of_construction",
        existingProperty.year_of_construction != null
          ? String(existingProperty.year_of_construction)
          : ""
      );
      setValue("structure_type", existingProperty.structure_type ?? "");
      setValue("physical_condition", existingProperty.physical_condition ?? "good");
      setValue("construction_status", existingProperty.construction_status ?? "completed");
      setValue("water_utility_id", existingProperty.water_utility_id ?? "");
      setValue("electricity_utility_id", existingProperty.electricity_utility_id ?? "");
      setDynamicData((existingProperty as any).dynamic_data ?? {});
      if (
        Array.isArray(existingProperty.units) &&
        existingProperty.units.length > 0
      ) {
        setUnitRows(
          existingProperty.units.map((u) => ({
            unit_number: u.unit_number ?? "",
            unit_name: u.unit_name ?? "",
            unit_type: u.unit_type ?? "residential",
            floor_number: u.floor_number != null ? String(u.floor_number) : "",
            area_sqm: u.area_sqm != null ? String(u.area_sqm) : "",
            room_count: u.room_count != null ? String(u.room_count) : "",
            bathroom_count: u.bathroom_count != null ? String(u.bathroom_count) : "",
            sub_meter_water: u.sub_meter_water ?? "",
            sub_meter_electricity: u.sub_meter_electricity ?? "",
          }))
        );
      }
    }
  }, [existingProperty, isEdit, setValue]);

  // Address preview
  const addressPreview = React.useMemo(() => {
    if (!selectedTerminal) return null;
    const num = propertyNumber ? String(propertyNumber).padStart(6, "0") : "XXXXXX";
    const basePath = (selectedTerminal.full_path_code || "").replace(/\//g, "-");
    const terminalCode = selectedTerminal.code || "";

    const segments = basePath.split("-").filter(Boolean);

    if (terminalCode) {
      const lastSegment = segments[segments.length - 1] || "";
      if (
        lastSegment.toUpperCase() !== terminalCode.toUpperCase() &&
        !basePath.toUpperCase().endsWith("-" + terminalCode.toUpperCase())
      ) {
        segments.push(terminalCode);
      }
    }

    const cleanSegments: string[] = [];
    for (const seg of segments) {
      if (
        cleanSegments.length === 0 ||
        cleanSegments[cleanSegments.length - 1].toUpperCase() !== seg.toUpperCase()
      ) {
        cleanSegments.push(seg);
      }
    }

    if (cleanSegments.length === 0 && terminalCode) {
      cleanSegments.push(terminalCode);
    }

    cleanSegments.push(num);
    return cleanSegments.join("-");
  }, [selectedTerminal, propertyNumber]);

  const onSubmit = async (values: FormValues) => {
    if (ownerEnabled) {
      const activeOwners = ownerDataList.filter((o) => o.first_name?.trim?.() ?? "");
      if (activeOwners.length > 0) {
        const firstType = activeOwners[0].ownership_type;
        if (firstType === "joint" || firstType === "co_ownership") {
          const sum = activeOwners.reduce(
            (s, o) => s + parseFloat(o.ownership_share || "0"),
            0
          );
          if (Math.abs(sum - 1.0) > 0.0001) {
            toast.error(
              `Total ownership share for joint owners must sum to exactly 1.0 (currently: ${sum.toFixed(
                2
              )})`
            );
            return;
          }
        }
      }
    }

    const finalDynamicData: Record<string, unknown> = { ...dynamicData };

    // Auto-inject core structural values for matching dynamic attributes
    if (values.land_area_sqm) {
      if (finalDynamicData.total_area_sqm === undefined) finalDynamicData.total_area_sqm = Number(values.land_area_sqm);
      if (finalDynamicData.land_area_sqm === undefined) finalDynamicData.land_area_sqm = Number(values.land_area_sqm);
      if (finalDynamicData.area_sqm === undefined) finalDynamicData.area_sqm = Number(values.land_area_sqm);
    }
    if (values.total_floors) {
      if (finalDynamicData.total_floors === undefined) finalDynamicData.total_floors = Number(values.total_floors);
      if (finalDynamicData.floor_count === undefined) finalDynamicData.floor_count = Number(values.total_floors);
      if (finalDynamicData.number_of_floors === undefined) finalDynamicData.number_of_floors = Number(values.total_floors);
    }
    if (values.year_of_construction) {
      if (finalDynamicData.year_of_construction === undefined) finalDynamicData.year_of_construction = Number(values.year_of_construction);
      if (finalDynamicData.construction_year === undefined) finalDynamicData.construction_year = Number(values.year_of_construction);
    }

    // Validate visible required dynamic fields
    const activeDynamicFields = [
      ...(formSchema?.sections?.flatMap((s) => s.fields ?? []) ?? []),
      ...(formSchema?.unsectioned_fields ?? []),
    ];
    const missingErrors: Record<string, string> = {};
    for (const field of activeDynamicFields) {
      const code = field.field_code;
      // Skip core duplicates that were already injected
      if (["total_area_sqm", "land_area_sqm", "area_sqm", "floor_count", "total_floors", "number_of_floors", "construction_year", "year_of_construction"].includes(code)) {
        continue;
      }
      const val = finalDynamicData[code];
      const str = String(val ?? "").trim();
      const rules = (field.validation_rules as Record<string, any>) || {};

      if (field.is_required) {
        if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
          missingErrors[code] = `${field.label} is required`;
          continue;
        }
      }

      if (str) {
        if (rules.min_length !== undefined && str.length < Number(rules.min_length)) {
          missingErrors[code] = rules.message || `${field.label} must be at least ${rules.min_length} characters`;
          continue;
        }
        if (rules.max_length !== undefined && str.length > Number(rules.max_length)) {
          missingErrors[code] = rules.message || `${field.label} cannot exceed ${rules.max_length} characters`;
          continue;
        }
        if (rules.pattern) {
          try {
            const regex = new RegExp(rules.pattern);
            if (!regex.test(str)) {
              missingErrors[code] = rules.message || `${field.label} format is invalid`;
              continue;
            }
          } catch (e) {
            console.error("Pattern error on field", code, rules.pattern);
          }
        }
        if (field.field_type === "number") {
          const num = Number(str);
          if (isNaN(num)) {
            missingErrors[code] = `${field.label} must be a number`;
            continue;
          }
          if (rules.min !== undefined && num < Number(rules.min)) {
            missingErrors[code] = rules.message || `${field.label} must be at least ${rules.min}`;
            continue;
          }
          if (rules.max !== undefined && num > Number(rules.max)) {
            missingErrors[code] = rules.message || `${field.label} cannot exceed ${rules.max}`;
            continue;
          }
        }
        if (field.field_type === "email") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(str)) {
            missingErrors[code] = rules.message || "Must be a valid email address";
            continue;
          }
        }
      }
    }
    if (Object.keys(missingErrors).length > 0) {
      setDynamicFieldErrors(missingErrors);
      toast.error(`Please correct category specifications: ${Object.values(missingErrors).join(", ")}`);
      return;
    }

    const savingToast = toast.loading("Saving property registry details...");
    try {
      const requiresResident = formSchema?.type?.generates_residency_ledger ?? true;
      const isNonRes = !requiresResident;
      const sharedFields: any = {
        property_type_id: Number(values.property_type_id),
        road_id: values.road_id ? Number(values.road_id) : null,
        property_number: values.property_number
          ? Number(values.property_number)
          : undefined,
        latitude: values.latitude ? Number(values.latitude) : null,
        longitude: values.longitude ? Number(values.longitude) : null,
        land_area_sqm: values.land_area_sqm ? Number(values.land_area_sqm) : null,
        total_floors: values.total_floors ? Number(values.total_floors) : null,
        basement_floors: values.basement_floors
          ? Number(values.basement_floors)
          : 0,
        year_of_construction: values.year_of_construction
          ? Number(values.year_of_construction)
          : null,
        structure_type: values.structure_type || null,
        physical_condition: values.physical_condition || null,
        construction_status: values.construction_status || null,
        water_utility_id: values.water_utility_id || null,
        electricity_utility_id: values.electricity_utility_id || null,
        dynamic_data:
          Object.keys(finalDynamicData).length > 0 ? finalDynamicData : undefined,
        units:
          unitRows.length > 0
            ? unitRows
                .filter((u) => u.unit_number.trim())
                .map((u) => ({
                  unit_number: u.unit_number,
                  unit_name: u.unit_name || null,
                  unit_type: u.unit_type || "residential",
                  floor_number: u.floor_number ? Number(u.floor_number) : null,
                  area_sqm: u.area_sqm ? Number(u.area_sqm) : null,
                  room_count: u.room_count ? Number(u.room_count) : null,
                  bathroom_count: u.bathroom_count
                    ? Number(u.bathroom_count)
                    : null,
                  sub_meter_water: u.sub_meter_water || null,
                  sub_meter_electricity: u.sub_meter_electricity || null,
                  status: "available" as const,
                }))
            : undefined,
        status: isNonRes ? "pending" : "draft",
      };

      if (isEdit) {
        await updateMut.mutateAsync({ id: Number(id), payload: sharedFields });

        if (boundaryMapFile) {
          toast.loading("Uploading new boundary survey map...", {
            id: savingToast,
          });
          await propertyApi.uploadBoundaryMap(Number(id), boundaryMapFile);
        }

        toast.dismiss(savingToast);
        toast.success("Property updated successfully");
        navigate(`/la/dashboard/properties/${id}`);
        return;
      }

      // Create property
      const created = await createMut.mutateAsync({
        ...sharedFields,
        jurisdiction_public_id: values.jurisdiction_public_id || selectedTerminal?.public_id || undefined,
      });

      // Upload boundary survey map if present
      if (boundaryMapFile && created?.id) {
        toast.loading("Uploading boundary survey map...", { id: savingToast });
        await propertyApi.uploadBoundaryMap(created.id, boundaryMapFile);
      }

      // Optionally register owner
      if (ownerEnabled && ownerDataList.some((o) => o.first_name.trim())) {
        try {
          toast.loading("Submitting owner registration profiles...", {
            id: savingToast,
          });
          const formData = new FormData();

          let index = 0;
          ownerDataList.forEach((od, i) => {
            if (!od.first_name.trim()) return;

            const scenario =
              od.residency_scenario ||
              (od.is_local_resident === false
                ? "external_commuter"
                : od.attached_resident_id && od.kebele !== selectedTerminal?.name
                ? "intra_city_resident"
                : "on_site_resident");

            const defaultJurName = selectedTerminal?.name || null;

            const person: Record<string, any> = {
              type: "owner",
              first_name: od.first_name.trim(),
              middle_name: od.middle_name?.trim() || null,
              last_name: od.last_name?.trim() || null,
              gender: od.gender || "male",
              date_of_birth: od.date_of_birth || null,
              phone: od.phone?.trim() || null,
              fayda_fin: od.fayda_fin?.trim() || null,
              nationality: od.nationality?.trim() || "Ethiopian",
              marital_status: od.marital_status || null,
              occupation: od.occupation?.trim() || null,
              blood_group: od.blood_group?.trim() || null,
              disability_status: od.disability_status || "none",
              mother_name: od.mother_name?.trim() || null,
              birth_place: od.birth_place?.trim() || null,
              kebele: od.kebele?.trim() || defaultJurName,
              residency_scenario: scenario,
              emergency_contact_name: od.emergency_contact_name?.trim() || null,
              emergency_contact_phone: od.emergency_contact_phone?.trim() || null,
              ownership_type: isNonRes ? "sole" : od.ownership_type || "sole",
              ownership_share:
                isNonRes || od.ownership_type === "sole" || !od.ownership_type
                  ? "1.0"
                  : od.ownership_share || "1.0",
              title_deed_number: od.title_deed_number?.trim() || null,
              land_holding_certificate_number:
                od.land_holding_certificate_number?.trim() || null,
              acquisition_method: isNonRes
                ? "government_allocation"
                : od.acquisition_method || "purchase",
              work_email: od.work_email?.trim() || null,
              employee_id: od.employee_id?.trim() || null,
              designation: od.designation?.trim() || null,
              is_local_resident: od.is_local_resident !== false ? "yes" : "no",
              attached_resident_id: od.attached_resident_id?.trim() || null,
              external_kebele_id: od.external_kebele_id?.trim() || null,
              commuter_home_city: od.commuter_home_city?.trim() || null,
              has_primary_domicile: od.has_primary_domicile ? "yes" : "no",
              primary_property_id: od.primary_property_id || null,
              primary_property_code: od.primary_property_code || null,
            };

            Object.keys(person).forEach((key) => {
              if (person[key] !== null && person[key] !== undefined && person[key] !== "") {
                formData.append(`persons[${index}][${key}]`, person[key]);
              }
            });

            const files = ownerFilesList[i];
            if (files) {
              if (files.photoFile) {
                formData.append(`persons[${index}][photo]`, files.photoFile);
              }
              if (files.idCardFile) {
                formData.append(`persons[${index}][id_card]`, files.idCardFile);
              }
              if (files.kebeleClearanceFile) {
                formData.append(
                  `persons[${index}][kebele_clearance_doc]`,
                  files.kebeleClearanceFile
                );
                formData.append(
                  `persons[${index}][kebele_id_doc]`,
                  files.kebeleClearanceFile
                );
              }
              if (files.titleDeedFile) {
                formData.append(`persons[${index}][title_deed]`, files.titleDeedFile);
              }
              if (files.maritalStatusFile) {
                formData.append(
                  `persons[${index}][marital_status_doc]`,
                  files.maritalStatusFile
                );
              }
              if (files.ownershipTypeFile) {
                formData.append(
                  `persons[${index}][ownership_type_doc]`,
                  files.ownershipTypeFile
                );
              }
              if (files.acquisitionMethodFile) {
                formData.append(
                  `persons[${index}][acquisition_method_doc]`,
                  files.acquisitionMethodFile
                );
              }
            }
            index++;
          });

          await api.post(
            `/admin/properties/${created.id}/residents/batch`,
            formData,
            {
              headers: { "Content-Type": "multipart/form-data" },
            }
          );

          toast.dismiss(savingToast);
          if (!hasId && !isNonRes) {
            toast.success("Property registered & Added as Draft (awaiting ID)");
          } else {
            toast.success(
              isNonRes
                ? "Property submitted for institutional verification"
                : "Property and owner profiles submitted"
            );
          }
        } catch (err: any) {
          toast.dismiss(savingToast);
          toast.success("Property registered successfully");
          const errorMsg =
            err?.response?.data?.message ||
            (err?.response?.data?.errors
              ? Object.values(err.response.data.errors).flat().join(", ")
              : err?.message || "Failed to submit owner profile");
          console.error("Owner profile creation error:", err);
          toast.error(`Owner profile: ${errorMsg}`);
        }
      } else {
        toast.dismiss(savingToast);
        toast.success("Property registered successfully");
      }

      if (!isEdit) {
        setRegisteredProperty({
          ...created,
          status: !hasId && !isNonRes ? "draft" : created.status,
        });
        setSuccessModalOpen(true);
      } else {
        toast.dismiss(savingToast);
        toast.success("Property updated successfully");
        navigate(`/la/dashboard/properties/${created.id}`);
      }
    } catch (e: any) {
      toast.dismiss(savingToast);
      const backendErrors = e?.response?.data?.errors;
      let msg = e?.response?.data?.message ?? "Failed to save property";
      if (backendErrors && typeof backendErrors === "object") {
        const fieldErrorMap: Record<string, string> = {};
        const errorList: string[] = [];
        Object.entries(backendErrors).forEach(([key, val]) => {
          const text = Array.isArray(val) ? val.join(", ") : String(val);
          const cleanKey = key.replace(/^dynamic_data\./, "");
          fieldErrorMap[cleanKey] = text;
          fieldErrorMap[key] = text;
          errorList.push(text);
        });
        setDynamicFieldErrors((prev) => ({ ...prev, ...fieldErrorMap }));
        if (errorList.length > 0) {
          msg = `${msg}: ${errorList.join(" | ")}`;
        }
      }
      toast.error(msg, { duration: 7000 });
    }
  };

  const { t } = useTrilingual();

  const isPending = createMut.isPending || updateMut.isPending;

  if (isEdit && loadingProperty) {
    return (
      <div className="min-h-[70vh] w-full flex items-center justify-center">
        <OdaaLoader size="lg" message={t("Loading Property Data...", "የይዞታ መረጃ በመጫን ላይ...", "Daataa Qabeenyaa Fe'aa Jira...")} />
      </div>
    );
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Daashboordii"), code: "dash" },
    { label: t("Property Registry", "የይዞታ መዝገብ", "Galmee Qabeenyaa"), code: "registry" },
    { label: t("Properties", "ይዞታዎች", "Qabeenyota"), code: "props" },
    {
      label: isEdit
        ? `${t("Edit", "አሻሽል", "Gulaali")} ${existingProperty?.full_code || `Property #${id}`}`
        : t("Register New Property", "አዲስ ይዞታ መዝግብ", "Qabeenya Haaraa Galmeessi"),
      isLast: true,
    },
  ];

  return (
    <div className="w-full max-w-full space-y-4">
      {/* -- Page header -- */}
      <div className="space-y-3 pb-2 border-b border-slate-100">
        <Breadcrumb
          items={breadcrumbs}
          onBack={() => navigate("/la/dashboard/properties")}
          canBack={true}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div>
            <h1 className="text-[18px] font-black text-app-dark uppercase tracking-wide">
              {isEdit ? t("Edit Property Cadastre Specs", "የይዞታ ካዳስተር መረጃ አሻሽል", "Ibsa Kaadaastara Qabeenyaa Gulaali") : t("Register New Property", "አዲስ ይዞታ መዝግብ", "Qabeenya Haaraa Galmeessi")}
            </h1>
            <p className="text-[11.5px] text-app-muted font-medium">
              {isEdit
                ? `${t("Editing", "በማስተካከል ላይ", "Gulaalamaa Jira")} ${existingProperty?.full_code}`
                : t("Fill in the details to register a new property in the national cadastre registry", "ይዞታውን በብሔራዊ የካዳስተር መዝገብ ውስጥ ለመመዝገብ መረጃውን ይሙሉ", "Oodeeffannoo qabeenyaa galmeessuuf guutaa")}
            </p>
          </div>
        </div>
      </div>

      {/* -- Top Level Validation Error Summary Card -- */}
      {Object.keys(errors).length > 0 && (
        <div className="p-3.5 bg-red-50 border border-red-200 flex gap-3 animate-in fade-in slide-in-from-top-2 duration-300 rounded-none">
          <AlertCircle size={16} className="text-app-accent mt-0.5 shrink-0" />
          <div>
            <p className="text-[12px] font-bold text-red-800">
              {t("Please correct the validation errors below", "እባክዎ ከታች ያሉትን የስህተት ማስታወሻዎች ያስተካክሉ", "Maaloo dogoggoroota armaan gadii sirreessaa")}
            </p>
            <ul className="list-disc list-inside text-[11px] text-red-700/90 mt-1 space-y-0.5">
              {errors.jurisdiction_public_id && <li>{t("Terminal Jurisdiction selection is required.", "ተርሚናል አስተዳደር ክፍል መምረጥ ግዴታ ነው።", "Kutaa xumuraa filachuun dirqama.")}</li>}
              {errors.property_type_id && (
                <li>{t("Property Classification is required.", "የይዞታ ዓይነት መምረጥ ግዴታ ነው።", "Gosa qabeenyaa filachuun dirqama.")}</li>
              )}
              {errors.property_number && (
                <li>{t("Property Number:", "የይዞታ ቁጥር፡", "Lakk Qabeenyaa:")} {errors.property_number.message}</li>
              )}
              {errors.latitude && <li>{t("Latitude:", "ላቲቱድ፡", "Latitude:")} {errors.latitude.message}</li>}
              {errors.longitude && <li>{t("Longitude:", "ሎንጊቱድ፡", "Longitude:")} {errors.longitude.message}</li>}
              {errors.land_area_sqm && (
                <li>{t("Plot area:", "የቦታ ስፋት፡", "Bal'ina lafaa:")} {errors.land_area_sqm.message}</li>
              )}
              {errors.total_floors && (
                <li>{t("Total floors must be a valid non-negative number.", "የፎቆች ብዛት ትክክለኛ ቁጥር መሆን አለበት።", "Baay'inni darii sirrii ta'uu qaba.")}</li>
              )}
              {errors.basement_floors && (
                <li>{t("Basement floors:", "የምድር ቤት ፎቆች፡", "Darii Jalaa:")} {errors.basement_floors.message}</li>
              )}
              {errors.year_of_construction && (
                <li>{t("Year of construction:", "የተገነባበት ዓመት፡", "Bara ijaarsaa:")} {errors.year_of_construction.message}</li>
              )}
              {errors.water_utility_id && (
                <li>{t("Water connection ID:", "የውሃ ቆጣሪ ቁጥር፡", "Lakk Bishaanii:")} {errors.water_utility_id.message}</li>
              )}
              {errors.electricity_utility_id && (
                <li>
                  {t("Electricity account ID:", "የመብራት ቆጣሪ ቁጥር፡", "Lakk Ibsaa:")} {errors.electricity_utility_id.message}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* ── Main Standalone Form ── */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-full">
        {/* ── SECTION 1: PROPERTY CLASSIFICATION & ADMINISTRATIVE LINKAGE ── */}
        <PropertyLocationPanel
          register={register}
          setValue={setValue}
          errors={errors}
          isEdit={isEdit}
          categories={categories}
          propertyTypeId={propertyTypeId}
          allTerminalJurisdictions={allTerminalJurisdictions}
          selectedTerminal={selectedTerminal}
          availableRoads={availableRoads}
          formSchema={formSchema || null}
          addressPreview={addressPreview || ""}
          detectingLocation={detectingLocation}
          handleDetectLocation={handleDetectLocation}
          hasCoordinates={hasCoordinates}
          parsedLat={parsedLat}
          parsedLng={parsedLng}
        />

        {/* ── CONDITIONAL RENDERING: ONLY SHOW SUBSEQUENT SECTIONS WHEN PROPERTY TYPE IS SELECTED ── */}
        {!propertyTypeId ? (
          <div className="bg-slate-50 border border-dashed border-app-muted/40 p-10 text-center space-y-3 rounded-none shadow-2xs">
            <Sparkles size={26} className="text-amber-500 mx-auto" />
            <h4 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
              {t("Select Property Subtype to Load Intake Specifications", "የይዞታ ዝርዝር መስፈርቶችን ለመጫን ንዑስ ዓይነት ይምረጡ", "Ulaagaalee Fiduuf Gosa Qabeenyaa Filadhaa")}
            </h4>
            <p className="text-[12px] text-app-muted max-w-xl mx-auto font-medium">
              {t(
                "Please select a Property Category and Property Subtype in Section 1 above. The intake form will dynamically load only the enabled core cadastre fields and active dynamic attributes configured for that subtype.",
                "እባክዎ ከላይ በክፍል 1 ውስጥ የይዞታ ምድብ እና ንዑስ ዓይነት ይምረጡ። ፎርሙ ለተመረጠው ዓይነት የተፈቀዱትን መስኮች ብቻ በራስ-ሰር ይጭናል።",
                "Maaloo kutaa 1ffaa keessatti ramaddii fi gosa qabeenyaa filadhaa. Foormiin ulaagaalee barbaachisoo qofa ofumaan fida."
              )}
            </p>
          </div>
        ) : (
          <>
            {/* ── SECTION 2: CORE STRUCTURAL & UTILITY DETAILS ── */}
            <PropertyStructuralSection register={register} errors={errors} propertyTypeId={propertyTypeId} />

            {/* ── SECTION 3: PROPERTY-SPECIFIC DYNAMIC ATTRIBUTES ── */}
            {formSchema && (
              <div className="space-y-4">
                <FormSection
                  title={`3. ${t(formSchema?.type?.name || (formSchema as any)?.type_name || "", formSchema?.type?.name_am || undefined, formSchema?.type?.name_om || undefined).toUpperCase()} — ${t("DYNAMIC SPECIFICATIONS", "ተለዋዋጭ መረጃዎች", "IBSI DILBI")}`}
                />

                <div className="space-y-4">
                  {(Array.isArray(formSchema.sections)
                    ? formSchema.sections
                    : []
                  ).map((section) => {
                    const filteredFields = (section.fields || []).filter((f) => {
                      const lbl = (f.label ?? "").toLowerCase().trim();
                      const name = (f.field_code ?? "").toLowerCase().trim();
                      return !(
                        lbl.includes("number of floors") ||
                        lbl.includes("num of floors") ||
                        lbl.includes("total floors") ||
                        lbl === "floors" ||
                        lbl.includes("year of construction") ||
                        lbl.includes("construction year") ||
                        lbl.includes("total area") ||
                        lbl.includes("plot area") ||
                        name === "number_of_floors" ||
                        name === "num_floors" ||
                        name === "total_floors" ||
                        name === "floors" ||
                        name === "year_of_construction" ||
                        name === "construction_year" ||
                        name === "total_area_sqm" ||
                        name === "land_area_sqm"
                      );
                    });
                    return (
                      filteredFields.length > 0 && (
                        <DynamicSection
                          key={section.id}
                          title={section.label}
                          title_am={section.label_am}
                          title_om={section.label_om}
                          fields={filteredFields}
                          dynamicData={dynamicData}
                          setDynamicField={setDynamicField}
                          errors={dynamicFieldErrors}
                        />
                      )
                    );
                  })}
                  {(() => {
                    const unsectioned = Array.isArray(formSchema.unsectioned_fields)
                      ? formSchema.unsectioned_fields
                      : [];
                    const filteredUnsectioned = unsectioned.filter((f) => {
                      const lbl = (f.label ?? "").toLowerCase().trim();
                      const name = (f.field_code ?? "").toLowerCase().trim();
                      return !(
                        lbl.includes("number of floors") ||
                        lbl.includes("num of floors") ||
                        lbl.includes("total floors") ||
                        lbl === "floors" ||
                        lbl.includes("year of construction") ||
                        lbl.includes("construction year") ||
                        lbl.includes("total area") ||
                        lbl.includes("plot area") ||
                        name === "number_of_floors" ||
                        name === "num_floors" ||
                        name === "total_floors" ||
                        name === "floors" ||
                        name === "year_of_construction" ||
                        name === "construction_year" ||
                        name === "total_area_sqm" ||
                        name === "land_area_sqm"
                      );
                    });
                    return (
                      filteredUnsectioned.length > 0 && (
                        <DynamicSection
                          fields={filteredUnsectioned}
                          dynamicData={dynamicData}
                          setDynamicField={setDynamicField}
                          errors={dynamicFieldErrors}
                        />
                      )
                    );
                  })()}
                </div>
              </div>
            )}

            {/* ── SECTION 4: PRIMARY STAKEHOLDER / TITLE OWNER INTAKE ── */}
            {!isEdit && (
              <div className="space-y-4">
                <DynamicStakeholderForm
                  subtypeCode={formSchema?.type?.code || ""}
                  propertyTypeId={propertyTypeId}
                  ownerEnabled={ownerEnabled}
                  setOwnerEnabled={setOwnerEnabled}
                  ownerDataList={ownerDataList}
                  setOwnerDataList={setOwnerDataList}
                  ownerFilesList={ownerFilesList}
                  setOwnerFilesList={setOwnerFilesList}
                  hasId={hasId}
                  setHasId={setHasId}
                  selectedBlock={selectedTerminal}
                  generatesResidencyLedger={formSchema?.type?.generates_residency_ledger ?? true}
                />
              </div>
            )}

            {/* ── SECTION 5: UNITS PREVIEW (when multi-unit supported) ── */}
            {formSchema?.type?.supports_units === true && (
              <div className="space-y-4">
                <FormSection title={`5. ${t("MULTI-UNIT CONFIGURATION & BREAKDOWN", "የክፍሎች ውቅር እና ዝርዝር", "QINDIIFFAMA KUTAALEE GAMOO")}`} />
                <UnitsPreviewSection
                  unitRows={unitRows}
                  setUnitRows={setUnitRows}
                />
              </div>
            )}

            {/* ── SECTION 6: OFFICIAL BOUNDARY SURVEY MAP DROPZONE ── */}
            <PropertyBoundaryMapSection
              existingProperty={existingProperty}
              boundaryMapFile={boundaryMapFile}
              sectionNumber={
                formSchema?.type?.supports_units === true
                  ? "6"
                  : "5"
              }
              handleBoundaryFileChange={handleBoundaryFileChange}
              setBoundaryMapFile={setBoundaryMapFile}
            />
          </>
        )}

        {/* ── In-flow Form Actions ── */}
        <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => navigate("/la/dashboard/properties")}
            className="px-6 py-2.5 text-[11.5px] font-bold text-app-dark bg-slate-100 hover:bg-app-muted/20 transition-colors uppercase tracking-wider rounded-none cursor-pointer"
          >
            {t("Discard Changes", "ለውጦችን ሰርዝ", "Dhiisi")}
          </button>
          <button
            type="submit"
            disabled={isPending || transitionMut.isPending}
            className="flex items-center gap-2 px-8 py-2.5 text-[11.5px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors uppercase tracking-wider rounded-none cursor-pointer disabled:opacity-60 shadow-xs"
          >
            {isPending || transitionMut.isPending ? (
              <RefreshCcw size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            {isPending || transitionMut.isPending
              ? t("Saving...", "በማስቀመጥ ላይ...", "Olkaa'aa Jira...")
              : isEdit
              ? t("Save Changes", "ለውጦችን አስቀምጥ", "Olkaa'i")
              : t("Register Property", "ይዞታውን መዝግብ", "Qabeenya Galmeessi")}
          </button>
        </div>
      </form>

      <RegistrationSuccessModal
        isOpen={successModalOpen}
        onClose={() =>
          navigate(`/la/dashboard/properties/${registeredProperty?.id}`)
        }
        property={registeredProperty}
        ownerData={
          ownerEnabled && ownerDataList[0]?.first_name ? ownerDataList[0] : null
        }
      />
    </div>
  );
}
