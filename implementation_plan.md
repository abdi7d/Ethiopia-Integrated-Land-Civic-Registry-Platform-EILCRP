# Enterprise Master Implementation Plan: Dynamic Multi-Tiered GIS Cadastre Platform & Boundary Provenance Engine

## 1. Executive Summary: Separation of Source GIS Provenance vs Internal Hierarchy Semantics

The platform is designed as an **extensible, multi-tiered nationwide Ethiopian land administration and cadastre platform**.

A foundational architectural principle governs all spatial data handling:
**Source GIS metadata and Internal System Hierarchy are strictly decoupled.**

* **Source GIS Metadata (The File/Catalog)**: Provides geometry polygons, source administrative labels (e.g. `ADM0`, `ADM1`, `ADM2`, `ADM3`), P-codes, and raw source attributes. These are retained purely as **provenance metadata for legal auditability**.
* **Internal System Hierarchy (The Database & Administrator)**: The database configuration (`jurisdiction_types`, `jurisdiction_type_rules`) and the authorized administrator decide internal names, parent-child relationships, and jurisdiction types. An incoming `ADM1` polygon does not dictate or force an internal `Region` type. The administrator decides how the boundary is attached within the platform's dynamic hierarchy rules.

```mermaid
graph TD
    subgraph S1["1. National GIS Boundary Library / Catalog"]
        ZipUpload["Upload National Dataset\n(e.g., eth_admin_boundaries.geojson.zip - April 2026)"] --> Catalog[("Source GIS Boundary Catalog\n(Indexed Features: Ethiopia, Oromia, Sheger, Gelan, etc.)")]
    end

    subgraph S2["2. Dual Ingestion Pathways (Bulk vs Individual)"]
        Catalog --> PathwayA["Pathway A: Batch Boundary Importer\n(Bulk preview, filter by level/parent, map in batches)"]
        Catalog --> PathwayB["Pathway B: Jurisdiction Form 3-in-1 Picker\n(When creating/editing e.g. 'Oromia' or 'Gelan')"]
    end

    subgraph S3["3. Form Boundary Input Modes"]
        PathwayB --> Mode1["Option 1: 🔍 Select from Uploaded National Catalog\n(Search 'Oromia', preview boundary on satellite, click Assign)"]
        PathwayB --> Mode2["Option 2: 📁 Upload Specific GIS File\n(Upload local municipal .geojson / .kml / .shp)"]
        PathwayB --> Mode3["Option 3: ✏️ Sketch / Digitize on Satellite Basemap\n(Interactive vertex drawing with parent guide)"]
    end

    subgraph S4["4. Canonical Storage & Legal Provenance History"]
        Mode1 --> Save["jurisdictions.boundary_geojson\n(Active Canonical Geometry)"]
        Mode2 --> Save
        Mode3 --> Save
        Save --> VersionHistory[("jurisdiction_boundary_versions Table\n• source_dataset_name (HDX COD-AB 2026-04-17)\n• source_administrative_level & source_feature_id\n• source_properties_json & change_reason")]
    end
```

---

## 2. Mandatory Strict Rules: Zero Fallback Data & Code Cleanliness

### Rule A: Absolute Zero Fallback / Mock Data (NO EXCEPTIONS)
* **Never use fallback strings or mock data anywhere**:
  - ❌ FORBIDDEN: `property.jurisdiction || 'Gelan Sub-City'`, `p?.woreda?.name || 'Gelan City'`, `o.jurisdiction || 'Gelan Sub-city'`, or fake fallback square coordinates.
  - ✅ MANDATORY: If real data does not exist in the database, display explicit, clean UI states: `—`, `"No boundary demarcated"`, or `"Unassigned"`. Never mask missing data with hardcoded mock strings.
* **Logo Exemption (Temporary)**:
  - The static logo asset `/gelan_logo.png` is retained as-is for now, but all other texts, names, affiliations, boundaries, and coordinates MUST be 100% dynamic and live from the database.

### Rule B: Clean Codebase & Complete Removal of Obsolete / Duplicate Files
* **Purge Confusing / Duplicate Implementations**:
  - Delete any legacy duplicate components, temporary re-export stubs (e.g. empty portal stubs), obsolete Nominatim scraping services (`JurisdictionGeocodingService.php`), and unused mock files.
  - All shared UI components MUST import directly from `@/components/common/`.

---

## 3. Database Schema: Boundary Versioning & Provenance (`jurisdiction_boundary_versions`)

To preserve historical legal boundaries and store source GIS provenance attributes:

```sql
CREATE TABLE jurisdiction_boundary_versions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    jurisdiction_id BIGINT UNSIGNED NOT NULL,
    version_number INT UNSIGNED NOT NULL DEFAULT 1,
    boundary_geojson JSON NOT NULL,
    boundary_wkt LONGTEXT NULL,
    centroid_lat DECIMAL(10, 7) NULL,
    centroid_lng DECIMAL(10, 7) NULL,
    area_km2 DECIMAL(12, 4) NULL,
    
    -- Provenance & Source Metadata (Separated from internal semantics)
    source_dataset_name VARCHAR(255) NOT NULL,          -- e.g. "UN OCHA HDX COD-AB"
    source_dataset_version VARCHAR(100) NULL,           -- e.g. "2026-04-17"
    source_administrative_level VARCHAR(50) NULL,      -- e.g. "ADM1", "ADM2", "Cadastral Block"
    source_feature_name VARCHAR(255) NULL,              -- e.g. "Oromia", "Gelan"
    source_parent_path VARCHAR(500) NULL,              -- e.g. "Ethiopia/Oromia"
    source_feature_id VARCHAR(100) NULL,                -- e.g. "ET08", "PCODE_12345"
    source_properties_json JSON NULL,                   -- Raw unmodified attributes from source file
    
    -- Audit & Legal Lifecycle
    validation_status VARCHAR(50) DEFAULT 'verified',   -- "verified", "draft", "superseded"
    is_active BOOLEAN DEFAULT TRUE,
    effective_date DATE NOT NULL,
    superseded_date DATE NULL,
    change_reason VARCHAR(500) NULL,                    -- e.g. "Initial national baseline import", "Municipal rezoning"
    uploaded_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    
    FOREIGN KEY (jurisdiction_id) REFERENCES jurisdictions(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX (jurisdiction_id, is_active),
    INDEX (source_feature_id),
    INDEX (source_administrative_level)
);
```

---

## 4. The 3-in-1 Boundary Assignment Workflow in Jurisdiction Form

When an administrator creates or edits any jurisdiction (e.g. creating **"Oromia"** under Ethiopia, or **"Gelan"** under Sheger City), the form offers **3 intuitive boundary methods**:

```
┌────────────────────────────────────────────────────────────────────────┐
│ Boundary Definition Method:                                            │
│ [🔍 Select from National Catalog] [📁 Upload File] [✏️ Draw on Map]   │
└────────────────────────────────────────────────────────────────────────┘
```

### Method 1: 🔍 Select from Uploaded National Catalog (Quick Assign)
1. The admin uploads the national package once (or selects the pre-loaded April 2026 HDX catalog).
2. Inside the jurisdiction form, they type a search term (e.g. `"Oromia"` or `"Gelan"`).
3. The system filters available catalog features, shows a thumbnail map preview over satellite imagery, and displays:
   * **Source Name**: `Oromia`
   * **Source Level**: `ADM1`
   * **P-Code**: `ET08`
   * **Area**: `~286,612 km²`
4. Clicking **`[Apply Boundary to This Jurisdiction]`** instantly attaches the exact official polygon, computes the centroid, and fills provenance metadata automatically.

### Method 2: 📁 Upload Specific GIS File
* If the user has a specific local municipal boundary (e.g. a newly surveyed `.geojson`, `.kml`, or `.shp` zip), they drop it into the uploader dropzone.

### Method 3: ✏️ Draw / Sketch on Satellite Basemap
* For unmapped Kebeles, Housing Zones, or Blocks, the user sketches the boundary vertices directly over high-res Esri Satellite imagery, with the parent boundary shown as a dashed guide overlay.

---

## 5. Master Cadastral Map 360 (Client Viewer)

A dedicated top-level viewer at **`/la/dashboard/master-map`**:

* **Role**: High-performance visual client viewer and spatial inspector (the database remains the canonical source of truth).
* **System Setting Anchoring**: Pre-centers and fits camera to the active `system_root_jurisdiction_id`.
* **Dynamic Search & Deep Zoom**:
  - Search any jurisdiction (e.g. "Oromia", "Addis Ababa", "Sheger", "Gelan").
  - Smooth camera animation (`map.flyTo()`), glowing perimeter boundary highlight, and dynamic rendering of all subordinate roads, blocks, and properties.
* **Multi-Layer Toggles**:
  - 🗂️ Administrative Boundaries
  - 🛣️ Road Networks (Color-coded arterials, collector streets, local lanes)
  - 🏢 City Blocks
  - 🏠 Surveyed Properties & Parcels with Digital ID status badges
  - 🛰️ Satellite Basemap (Esri High-Res World Imagery vs OSM Streets)

---

## 6. Actionable Implementation Plan

### Phase 1: Database Migration & Backend Boundary Versioning
1. **[NEW MIGRATION] `create_jurisdiction_boundary_versions_table.php`**:
   - Create version history table with source provenance fields (`source_dataset_name`, `source_dataset_version`, `source_administrative_level`, `source_feature_name`, `source_parent_path`, `source_feature_id`, `source_properties_json`).
2. **[`Jurisdiction.php`](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Models/Jurisdiction.php) & [NEW MODEL] `JurisdictionBoundaryVersion.php`**:
   - Establish `hasMany(JurisdictionBoundaryVersion::class)` relation.
   - On boundary mutation, create/update version history records.
3. **[`JurisdictionController.php`](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Http/Controllers/Admin/HouseRegistration/JurisdictionController.php)**:
   - Remove OSM Nominatim scraping endpoints (`syncBoundary`, `syncAllBoundaries`) and purge `JurisdictionGeocodingService.php`.
   - Add generic boundary catalog endpoints:
     - `POST /admin/jurisdictions/import-boundaries` (Batch import).
     - `GET /admin/jurisdictions/boundary-catalog` (Search & select feature from catalog).
   - Standardize `store()` and `update()` to enforce boundary versioning and dynamic rule validation.

### Phase 2: Frontend 3-in-1 Boundary Selector & Catalog Search
1. **[NEW] `BoundaryCatalogSelector.tsx`**:
   - Searchable catalog selector embedded inside `LocationPicker` and `JurisdictionForm`.
   - Allows searching through uploaded national GIS files by name or level and applying the boundary with 1 click.
2. **[`LocationPicker.tsx`](file:///c:/Users/User/Desktop/yanol/house-registration-system/frontend/src/E-service/land_administration/PropertyRegistration/Jurisdictions/LocationPicker.tsx)**:
   - 3 tabs: **`[Catalog Search]`**, **`[Upload File]`**, **`[Sketch Polygon]`**.
   - High-precision **"Share My Location" / Field GPS** mode for mobile surveyors on-site.
   - Standardize Esri Satellite basemap + OSM Streets toggle.
3. **[`jurisdictionBoundary.ts`](file:///c:/Users/User/Desktop/yanol/house-registration-system/frontend/src/lib/jurisdictionBoundary.ts)**:
   - Delete `generateSyntheticBoundaryGeoJson` (remove fake bounding boxes).
   - Enforce strict `[lng, lat]` coordinate parsing.

### Phase 3: Dedicated "Master Cadastral Map 360"
1. **[NEW] `MasterCadastralMapPage.tsx`** (`/la/dashboard/master-map`):
   - Full-screen high-performance MapLibre 360 canvas.
   - Integrated with `useSystemRoot()` for initial camera bounds.
   - Live Jurisdiction Omnibox Search with smooth camera fly-to and glowing border highlight.
   - Layer switcher: Administrative Boundaries, Road Networks, City Blocks, Properties/Parcels.
2. **Navigation Integration**:
   - Add **`🗺️ Master Cadastral Map`** to the land administration sidebar navigation (`PropertyPortalSidebar.tsx` / `Laroute.tsx`).

### Phase 4: Absolute Zero Fallback Purge across All Modules
1. **Purge Fallback Strings**:
   - Clean all fallback expressions like `|| 'Gelan City'`, `|| 'Gelan Sub-City'`, `|| 'Gelan Kebele 02'` across:
     - `Property360Page.tsx`, `PropertyList.tsx`, `PropertyDetailPage.tsx`, `ResidentList.tsx`, `PersonDetailEnhanced.tsx`, `DigitalIdCard.tsx`, `DigitalIdDetailView.tsx`, `RegistrationSuccessModal.tsx`, `VerificationDashboard.tsx`, `LiveSchemaPreview.tsx`.
   - If a field is empty, show clean neutral UI indicators (`—` or unassigned badges).
2. **Purge Duplicate / Stale Files**:
   - Delete empty/stale stubs (`JurisdictionPortal.tsx`, `PortalEditSlideOver.tsx`).

---

## 7. Verification & Acceptance Testing

### Automated Suite:
```powershell
php artisan test --filter=JurisdictionBlockRoadIntegrityTest
```

### Manual Acceptance Criteria:
1. **Catalog Search & Quick Assignment Test**:
   - Upload national package (`eth_admin_boundaries.geojson.zip`).
   - Create a new jurisdiction "Oromia".
   - Select **"Select from National Catalog"** ➔ Type "Oromia" ➔ Click "Apply Boundary".
   - Verify boundary renders instantly on satellite map and saves with complete provenance attributes.
2. **Master Cadastral Map 360 Test**:
   - Open `/la/dashboard/master-map`.
   - Search for "Oromia" ➔ Camera flies to Oromia polygon and draws glowing highlight.
   - Search for "Addis Ababa" ➔ Camera flies to Addis Ababa polygon.
   - Zoom in to subordinate layers; verify real boundaries render with zero synthetic box distortion.
3. **Boundary Versioning Audit Test**:
   - Update a jurisdiction's boundary with a newer polygon.
   - Verify `boundary_geojson` updates to the active geometry and prior boundary is preserved in `jurisdiction_boundary_versions`.
4. **Field GPS "Share My Location" Test**:
   - Click "Share My Location" on mobile/tablet or browser; verify pin drops accurately at physical GPS coordinates.
5. **Zero Fallback Audit**:
   - Create a brand new property in an unmapped area; verify NO `"Gelan"` or mock text appears anywhere in the UI.
