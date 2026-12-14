# JSRP Phase 3: Comprehensive Read-Only Domain Audit
## Cross-Domain Inspection of Property, Road, and Dependent Subsystems

> **Audit Type:** Read-Only Technical Inventory & Dependency Mapping  
> **Status:** Completed  
> **Constraint Verification:** Zero code/database mutations performed during this audit.

---

## 1. Executive Summary & Architectural Findings

1. **Tight Coupling between Property and Legacy `blocks` Table**:
   - `properties` table currently has `block_id` (FK) and `road_id` (FK). It does **not** have a direct `jurisdiction_id`, `jurisdiction_public_id`, or `boundary_version_public_id` column.
   - Property registration requires selecting a `Block` (`block_id`), which resolves its administrative path via `$block->jurisdiction`.
   - `PropertyObserver` generates `full_code` by delegating to `PropertyCodeService::generateFullCode($block, $propertyNumber)`.
   - `BlockObserver` contains a dangerous historical mutation side-effect: when `block.full_path_code` changes, it cascades updates to rewrite `property.full_code` on all existing properties.

2. **Road Domain Direct Jurisdiction Coupling**:
   - `roads` table stores `jurisdiction_id` (FK) and relates to jurisdictions via the `road_jurisdiction` pivot table (`sequence`, `is_primary`).
   - `RoadController` builds filter queries via direct SQL joins on `jurisdiction.parent.parent` and `$jurisdiction->subtreeIds()` rather than consuming `JurisdictionRegistryClient`.
   - `roads` also has direct pivot table coupling to `blocks` via `block_road` (`block_id`, `road_id`, `is_primary`).

3. **Absence of Immutable Historical Snapshots**:
   - `properties`, `property_ownerships`, `residents`, and `roads` rely on live joins to resolve their administrative hierarchy.
   - Renaming or reparenting a jurisdiction directly affects current display paths across all legacy records without an immutable `jurisdiction_snapshot` JSON record.

---

## 2. Property Domain Deep-Dive Audit

### 2.1 Database Schema Inventory (`properties` Table)

| Column Name | Type | Nullable | Default | Foreign Key / Index | Description & Coupling |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto-inc | Primary Key | Internal DB identifier. |
| `block_id` | `BIGINT UNSIGNED` | NO | - | FK (`blocks.id`) ON DELETE RESTRICT | **Direct coupling to legacy Block table**. |
| `road_id` | `BIGINT UNSIGNED` | YES | NULL | FK (`roads.id`) ON DELETE SET NULL | Access road this property fronts onto. |
| `property_number` | `INT UNSIGNED` | NO | - | Index with `block_id` | Numeric sequential number inside block. |
| `full_code` | `VARCHAR(100)` | NO | - | Unique Index | Padded string code (e.g. `ET-OR-SH-GL-01-B02-000123`). |
| `property_type_id`| `BIGINT UNSIGNED` | NO | - | FK (`property_types.id`) | Links to dynamic property classification. |
| `is_multi_unit` | `TINYINT(1)` | NO | 0 | - | Flag indicating single vs multi-unit parcel. |
| `status` | `VARCHAR(20)` | NO | `draft` | Index | `PropertyStatus` enum (`draft`, `pending`, `active`, `suspended`, `inactive`). |
| `qr_token` | `CHAR(36)` | NO | - | Unique Index | Permanent UUID for citizen verification. |
| `qr_image_path` | `VARCHAR(255)` | YES | NULL | - | Relative storage path for generated QR code. |
| `latitude` | `DECIMAL(10,7)` | YES | NULL | - | WGS84 latitude coordinate. |
| `longitude` | `DECIMAL(10,7)` | YES | NULL | - | WGS84 longitude coordinate. |
| `land_area_sqm` | `DECIMAL(12,2)` | YES | NULL | - | Surveyed land parcel area in $m^2$. |
| `total_floors` | `INT` | YES | NULL | - | Structural floor count. |
| `basement_floors` | `INT` | YES | 0 | - | Basement floor count. |
| `year_of_construction` | `INT` | YES | NULL | - | Construction year. |
| `structure_type` | `VARCHAR(50)` | YES | NULL | - | Concrete, Masonry, Wood, Steel, etc. |
| `physical_condition`| `VARCHAR(50)` | YES | NULL | - | Good, Fair, Needs Repair, Critical. |
| `construction_status`| `VARCHAR(50)` | YES | NULL | - | Complete, Under Construction, Proposed. |
| `water_utility_id` | `VARCHAR(50)` | YES | NULL | - | Municipal utility account ID. |
| `electricity_utility_id` | `VARCHAR(50)` | YES | NULL | - | Power grid account ID. |
| `boundary_map_path`| `VARCHAR(255)` | YES | NULL | - | Uploaded survey floor plan / boundary document. |
| `dynamic_data` | `JSON` | YES | NULL | - | Schema-driven dynamic custom field attributes. |
| `metadata` | `JSON` | YES | NULL | - | System metadata & operational audit info. |
| `verified_by` | `BIGINT UNSIGNED` | YES | NULL | FK (`users.id`) | Verification officer. |
| `verified_at` | `DATETIME` | YES | NULL | - | Timestamp when verification was completed. |
| `registered_by` | `BIGINT UNSIGNED` | YES | NULL | FK (`users.id`) | Registration officer. |
| `owner_user_id` | `BIGINT UNSIGNED` | YES | NULL | FK (`users.id`) | Portal citizen user account. |
| `primary_membership_id`| `BIGINT UNSIGNED` | YES | NULL | FK (`property_memberships.id`) | Fast-path FK to active primary owner record. |
| `created_at` / `updated_at` | `TIMESTAMP` | YES | NULL | - | Standard timestamps. |
| `deleted_at` | `TIMESTAMP` | YES | NULL | - | Soft delete timestamp. |

#### Missing in Current Schema:
- ❌ `jurisdiction_id` (direct reference).
- ❌ `jurisdiction_public_id` (RFC 9562 UUIDv7).
- ❌ `boundary_version_public_id`.
- ❌ `jurisdiction_snapshot` (`JSON` snapshot storing `path_nodes`, `jurisdiction_name`, `type`, `revision`, `captured_at`).

---

### 2.2 Property Related Tables

1. **`property_units`**:
   - Stores individual apartments, commercial units, or rooms inside a property.
   - Columns: `id`, `property_id`, `unit_number`, `unit_type`, `floor_number`, `area_sqm`, `bedrooms`, `bathrooms`, `status`, `portal_username`, `portal_password`.
2. **`property_ownerships`**:
   - Stores legal deed and title ownership records.
   - Columns: `id`, `property_id`, `unit_id`, `person_id`, `ownership_type` (`sole`, `joint`, `communal`), `ownership_share` (decimal), `title_deed_number`, `land_holding_certificate_number`, `acquisition_date`, `acquisition_method`, `deed_document_path`.
3. **`property_memberships`**:
   - Stakeholder access control (primary owner, co-owner, legal tenant, resident).
   - Columns: `id`, `property_id`, `unit_id`, `person_id`, `membership_type`, `is_primary`, `status`, `started_at`, `ended_at`.
4. **`property_dynamic_data_histories`**:
   - Audit trail of custom field modifications.
   - Columns: `id`, `property_id`, `changed_by`, `schema_version_id`, `old_data` (JSON), `new_data` (JSON), `created_at`.

---

### 2.3 Models, Services & Observers Inventory

| Class / File | Type | Current Behavior & Dependency |
| :--- | :--- | :--- |
| [Property.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Models/Property.php) | Eloquent Model | Relates to `Block` via `belongsTo(Block::class)`. Calls `buildFullCode()` on creation. |
| [PropertyObserver.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Observers/PropertyObserver.php) | Observer | Generates permanent `qr_token` and triggers `buildFullCode()`. Records audit logs. |
| [BlockObserver.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Observers/BlockObserver.php) | Observer | When `block.full_path_code` changes, executes `cascadePathToProperties()` to overwrite `property.full_code`. **(Violation of Historical Snapshot Immutability)**. |
| [PropertyCodeService.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Services/PropertyCodeService.php) | Domain Service | Computes sequential property numbers and builds code strings (`ET-OR-SH-GL-01-B02-000123`) from `Block` and `Jurisdiction`. |
| [PropertyController.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Http/Controllers/Admin/PropertyRegistry/PropertyController.php) | Controller | `store()` enforces `$block = Block::findOrFail($data['block_id'])` and auto-assigns road from block. |

---

### 2.4 Frontend Registration Flow (`PropertyFormPage.tsx`)

- **Component Tree**:
  - `PropertyFormPage.tsx` ➔ `PropertyLocationPanel.tsx` ➔ `PropertyTypeSelector.tsx`.
- **Form State**:
  - Requires user to select a **Parent Block** from dropdown populated by `useBlocks()` hook.
  - Selecting a block fetches related access roads via `block.road_id` or `block_road` pivot.
  - Property coordinates (`latitude`, `longitude`) are captured via GPS geolocation or pin drop on Leaflet map.

---

## 3. Road Domain Deep-Dive Audit

### 3.1 Database Schema Inventory (`roads` Table)

| Column Name | Type | Nullable | Default | Foreign Key / Index | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto-inc | Primary Key | Internal road ID. |
| `jurisdiction_id` | `BIGINT UNSIGNED` | NO | - | FK (`jurisdictions.id`) ON DELETE RESTRICT | Primary origin jurisdiction. |
| `parent_road_id` | `BIGINT UNSIGNED` | YES | NULL | FK (`roads.id`) ON DELETE SET NULL | Parent arterial road for branching hierarchy. |
| `name` | `VARCHAR(100)` | NO | - | - | Official road name. |
| `code` | `VARCHAR(50)` | YES | NULL | Unique Index | Public road code (e.g. `RD-GL-001`). |
| `road_type` | `VARCHAR(50)` | NO | `local` | Index | `highway`, `arterial`, `collector`, `local`, `avenue`, `ring_road`. |
| `description` | `TEXT` | YES | NULL | - | Road description / notes. |
| `geometry_wkt` | `LONGTEXT` | YES | NULL | - | Textual Well-Known Text LineString. |
| `road_geometry` | `GEOMETRY` | YES | NULL | Spatial Index (SRID 4326) | MySQL 8 native spatial LineString column. |
| `start_latitude` | `DECIMAL(10,7)` | YES | NULL | - | Starting intersection GPS lat. |
| `start_longitude` | `DECIMAL(10,7)` | YES | NULL | - | Starting intersection GPS lng. |
| `end_latitude` | `DECIMAL(10,7)` | YES | NULL | - | Ending intersection GPS lat. |
| `end_longitude` | `DECIMAL(10,7)` | YES | NULL | - | Ending intersection GPS lng. |
| `distance_meters` | `DECIMAL(10,2)` | YES | NULL | - | Total surveyed length in meters. |
| `direction` | `VARCHAR(20)` | YES | `two_way` | - | `one_way_forward`, `one_way_backward`, `two_way`. |
| `is_active` | `TINYINT(1)` | NO | 1 | Index | Active status flag. |

---

### 3.2 Road Pivot Tables

1. **`road_jurisdiction`**:
   - Maps multi-jurisdiction traversal for roads crossing administrative borders.
   - Columns: `id`, `road_id`, `jurisdiction_id`, `sequence` (integer traversal order), `is_primary` (boolean).
2. **`block_road`**:
   - Associates blocks adjacent to or served by a road network.
   - Columns: `id`, `block_id`, `road_id`, `is_primary` (boolean).
3. **`road_assets`**:
   - Street lights, traffic cameras, and storm drains installed along a road.
   - Columns: `id`, `road_id`, `asset_type`, `code`, `latitude`, `longitude`, `condition`, `status`.

---

### 3.3 Models & Services Inventory

| Class / File | Type | Current Behavior & Dependency |
| :--- | :--- | :--- |
| [Road.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Models/Road.php) | Eloquent Model | Relates to `Jurisdiction` via `belongsTo` and `belongsToMany` (`road_jurisdiction`). |
| [RoadController.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Http/Controllers/Admin/HouseRegistration/RoadController.php) | Controller | Direct SQL joins to `jurisdictions`. Filters subtree using `$jurisdiction->subtreeIds()`. |
| [RoadNetworkGraphService.php](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Services/RoadNetworkGraphService.php) | Service | Constructs hierarchical graph nodes (parents, branches, intersections) for network visualization. |

---

## 4. Other Dependent Domains

### 4.1 Citizen Applications & Service Intake (`applications` Table)
- **Schema**: `id`, `tracking_number`, `service_id`, `user_id`, `jurisdiction_id`, `status`, `intake_data` (JSON).
- **Dependency**: Direct FK to `jurisdictions.id`.
- **API Status**: Admin application processing joins directly to `jurisdictions` table to display applicant woreda/kebele.

### 4.2 Digital Identities & Residency Verification (`digital_identities` Table)
- **Schema**: `id`, `person_id`, `property_id`, `residency_record_id`, `property_membership_id`, `digital_id_number`, `qr_code_token`, `card_serial_number`, `status`.
- **Dependency**: Resolves jurisdiction through `$digitalId->property->block->jurisdiction`.

### 4.3 Persons & Central Resident Hub (`persons` Table)
- **Schema**: `id`, `first_name`, `middle_name`, `last_name`, `gender`, `phone`, `fayda_fin`, `date_of_birth`, `nationality`, `birth_place`, `emergency_contact_name`.
- **Dependency**: Central person registry does **not** hardcode a jurisdiction column; residency is decoupled into `residency_records` and `property_memberships`.

---

## 5. API Surface Audit & Classification

### 5.1 Admin Registry Administration (`/api/admin/...`)

| HTTP Method | Route Endpoint | Controller Action | Current Dependency Type |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/properties` | `PropertyController@index` | Direct joins: `block`, `block.jurisdiction`, `road`. |
| `POST` | `/api/admin/properties` | `PropertyController@store` | Requires `block_id`. Queries `Block` directly. |
| `GET` | `/api/admin/properties/{id}` | `PropertyController@show` | Direct joins with units, ownerships, memberships. |
| `PUT` | `/api/admin/properties/{id}` | `PropertyController@update` | Updates property attributes. |
| `GET` | `/api/admin/roads` | `RoadController@index` | Direct joins: `jurisdiction`, `road_jurisdiction`. |
| `POST` | `/api/admin/roads` | `RoadController@store` | Enforces `jurisdiction_id` and syncs `road_jurisdiction`. |
| `GET` | `/api/admin/roads/network-map` | `RoadController@networkMap` | Graph construction with direct jurisdiction filters. |
| `POST` | `/api/admin/jurisdiction-change-orders/preview-impact` | `JurisdictionChangeOrderController@previewImpact` | Computes structured impact using `JurisdictionChangeOrderService`. |

### 5.2 Public / Citizen Portal APIs (`/api/v1/...`)

| HTTP Method | Route Endpoint | Target Consumer | Notes & Current State |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/properties/verify/{qr_token}` | Public Citizen / Inspector | Scans QR to verify property deed & primary owner. |
| `GET` | `/api/v1/jurisdictions` | Public / Consumer | Returns published jurisdiction tree. |
| `GET` | `/api/v1/jurisdictions/{id}` | Public / Consumer | Returns single jurisdiction details. |

---

## 6. Legacy & Dead Code Candidates for Removal

1. **`BlockObserver::cascadePathToProperties()`**:
   - **Issue**: Mutates existing `property.full_code` values whenever a block is modified, violating historical snapshot immutability.
   - **Recommendation**: Deprecate and eliminate cascading code rewrites; historical property address codes must remain frozen as of their registration snapshot.

2. **Legacy `PropertyCodeService::generateFullCode(Block $block, ...)`**:
   - **Issue**: Hardcodes string concatenation formatting expecting `Block` model objects.
   - **Recommendation**: Replace with `PropertyCodeService::generateFromRegistryClient(JurisdictionDto $terminal, ...)` consuming `JurisdictionRegistryClient`.

3. **`PropertyController::index` and `RoadController::index` Raw SQL Subtree Lookups**:
   - **Issue**: Queries `Jurisdiction::where('full_path_code', 'like', ...)` directly inside controllers.
   - **Recommendation**: Consume `$registryClient->getSubtreePublicIds($rootPublicId)` or `$registryClient->getJurisdiction($publicId)`.

4. **Redundant `blocks.road_id` vs `block_road` Pivot Dual-Storage**:
   - **Issue**: Stores primary road on `blocks.road_id` and duplicates it in `block_road.is_primary`.
   - **Recommendation**: Consolidate into single pivot relationship.

---

## 7. Next Step: Phase 3 Implementation Readiness

With this domain audit completed, the Phase 3 implementation roadmap can safely proceed without risking broken joins or unintended side effects:

1. **Phase 3.1: Schema Evolution for `properties`**:
   - Add `jurisdiction_public_id` (`CHAR(36)` / UUIDv7, indexed).
   - Add `boundary_version_public_id` (`CHAR(36)` / UUIDv7, nullable).
   - Add `jurisdiction_snapshot` (`JSON` storing `path_nodes`, `jurisdiction_name`, `type`, `revision`, `captured_at`).
   - Backfill existing properties by resolving their `block->jurisdiction` once into immutable snapshots.
2. **Phase 3.2: Decouple Property Registration to `JurisdictionRegistryClient`**:
   - Refactor `PropertyController@store` and `PropertyFormPage.tsx` to allow selecting terminal jurisdictions directly via Registry API.
3. **Phase 3.3: OGC API Features & Geospatial Distribution**:
   - Implement `GET /api/v1/ogc/collections/jurisdictions/items` (GeoJSON FeatureCollection with `bbox`, `limit`, `as_of`).
4. **Phase 3.4: Event Schemas for Downstream Webhooks**:
   - Define lightweight change event payloads (`jurisdiction.renamed`, `jurisdiction.reparented`, `jurisdiction.boundary.published`, `jurisdiction.merged`, `jurisdiction.split`).
