# NATIONAL JURISDICTION, BOUNDARY & SPATIAL REFERENCE REGISTRY PLATFORM
## Comprehensive Architecture, Database, GIS, Decoupling Audit & Gap Addendum

> **Document Type:** Read-Only Technical Architecture, Implementation Audit & Comprehensive Gap Addendum  
> **Status:** Fully Audited, Corrected & Verified against Active Codebase  
> **Target System:** Closed National Jurisdiction & Spatial Reference Registry Platform (JSRP)  
> **Audited Repository:** `yanol/house-registration-system` (Laravel 11 Backend + React/TypeScript Frontend)  
> **Auditor:** Antigravity DeepMind Advanced Systems Agent  

---

## Executive Summary

This document delivers an exhaustive, evidence-based architectural audit and gap analysis of the administrative hierarchy, spatial boundaries, road networks, and property registries in this repository. The objective is to establish the complete technical baseline and phased transition plan for transforming the current monolithic domain into a **closed, authoritative National Jurisdiction & Spatial Reference Registry Platform (JSRP)**.

Under this target architecture:
1. The **Jurisdiction Registry** is a centrally operated, closed national service that serves as the single source of truth for administrative hierarchies, dynamic types, legal perimeter boundaries, boundary versions, source provenance, and territorial change orders.
2. External and dependent business systems—including **Road Infrastructure**, **Property & Cadastre Registration**, **Land Administration**, **Citizen Services**, **Tourism**, **Booking**, and **Taxation**—are strictly decoupled from internal jurisdiction tables. They interact exclusively via versioned REST APIs, private client SDKs, signed webhooks, and cursor-based change feeds.
3. Consumer systems **never receive administrative edit screens, dynamic rule configuration tools, draft boundary geometry, or unpublished territorial changes**.
4. No business domain hardcodes administrative level names (e.g., *Region*, *Zone*, *Woreda*, *Kebele*, *Block*). All administrative logic is driven dynamically by central registry rules and the `is_terminal` semantic flag.

---

## Evaluation Legend
- ✅ **Correctly Implemented & Reusable**: Production-grade implementation meeting national registry standards.
- ⚠️ **Partially Implemented / Requires Refactor**: Functional in current monolith, but requires architectural decoupling, atomic versioning, or schema extension.
- ❌ **Missing / Unsafe / Incompatible**: Violates central registry principles, lacks temporal/spatial safety, or risks data corruption upon administrative restructuring.
- 🗑️ **Obsolete / Must Be Staged for Retirement**: Monolithic relics, synthetic fallbacks, or duplicated endpoints scheduled for staged deprecation.

---

# Audit Section 1: Current Domain Inventory

| Domain / Module | Current Responsibility | Direct Table Dependencies | Jurisdiction Dependencies | API / Client Dependencies | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Dynamic Hierarchy Engine** | Dynamic administrative type management, level sequencing, parent-child nesting rules. | `jurisdiction_types`, `jurisdiction_type_rules` | Self-contained | Admin REST API (`/admin/jurisdiction-types`) | ⚠️ Partially Implemented (Missing temporal type history) |
| **Jurisdiction Core** | Administrative unit records, path computation, lifecycle flags, lat/lng coordinates. | `jurisdictions`, `jurisdiction_profiles` | Self-referencing (`parent_id`) | Admin REST API (`/admin/jurisdictions`) | ⚠️ Partially Implemented (Lacks UUID & temporal hierarchy) |
| **Boundary & Versioning** | Legal perimeter GeoJSON/WKT, version numbers, source dataset provenance. | `jurisdiction_boundary_versions`, `jurisdiction_boundary_neighbors` | `jurisdictions.id` (Foreign Key) | `JurisdictionController`, `SpatialService` | ⚠️ Partially Implemented (3.5/5: Bypassed by direct spatial writes) |
| **Spatial Engine (MySQL 8)** | Geometry calculations, WKT conversion, point-in-polygon containment, centroid calculation. | MySQL `ST_Geometry` spatial columns | `jurisdictions`, `blocks`, `roads`, `properties` | `SpatialService`, `SpatialController` | ⚠️ Partially Implemented (Tight coupling to local tables) |
| **Road Infrastructure** | Road registry, dynamic types, network tree, spatial linestrings, multi-jurisdiction crossings. | `roads`, `road_type_definitions`, `road_jurisdiction`, `block_road`, `road_assets` | Direct FK `roads.jurisdiction_id` + pivot `road_jurisdiction` | `RoadController`, `RoadNetworkMap` | ❌ Incompatible (Must decouple to Registry SDK client) |
| **Block / Operational Unit** | Operational parcel clusters, short addressing codes, primary road links, spatial polygons. | `blocks`, `block_road` | Direct FK `blocks.jurisdiction_id` (1:1 with terminal unit) | `BlockController`, `BlockPolygonDrawer` | 🗑️ Staged Retirement (Block is a dynamic terminal jurisdiction) |
| **Property & Cadastre** | Title deeds, house numbers, structural attributes, digital identities, utility ties, dynamic data. | `properties`, `property_types`, `property_type_fields`, `property_units`, `property_ownerships` | Direct FK `properties.block_id` → `blocks.jurisdiction_id` | `PropertyController`, `PropertyRegistrationForm` | ❌ Incompatible (Must consume Jurisdiction SDK & store immutable snapshots) |
| **Citizen & Applications** | Public intake forms, service steps, resident requests, secondary verifications. | `services`, `service_intake_fields`, `applications`, `resident_requests`, `digital_identities` | Scope filtering via `jurisdiction_id` | Citizen Portal API (`/citizen/...`) | ⚠️ Requires Scoped Registry Client |
| **Audit & Forensic Logging** | Immutable mutation records, before/after JSON snapshots, IP/user attribution. | `audit_logs` | Polymorphic `model_type`, `model_id` | `JurisdictionObserver`, `AuditLogController` | ✅ Correctly Implemented & Reusable |

### Critical Monolithic Couplings Identified:
1. **`Property` Model Direct Chaining:** `Property` (`app/Models/Property.php#L75-L78`) accesses jurisdiction hierarchy exclusively via `belongsTo(Block::class)`. Address codes (`full_code`) are generated by reading `blocks.full_path_code`.
2. **`Road` Model Direct FK:** `Road` (`app/Models/Road.php#L50-L53`) possesses a mandatory foreign key `jurisdiction_id` referencing `jurisdictions.id`.
3. **`JurisdictionObserver` Auto-Syncing `blocks` Table:** `JurisdictionObserver.php#L106-L134` executes `syncBlockRecord()` whenever a terminal jurisdiction is created or updated, forcibly writing a twin record into the `blocks` table.

---

# Audit Section 2: Actual Database Schema & Field Analysis

### 1. Table: `jurisdictions`
*Migrations: `2026_05_02_000001_create_jurisdictions_table.php`, `2026_07_28_000002_add_boundary_geojson_to_jurisdictions_table.php`, `2026_08_13_000003_add_spatial_geometry_to_jurisdictions.php`*

| Field Name | Data Type | Nullable | Source of Truth | Risk / Architectural Assessment |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` (PK, Auto-inc) | No | Database | ⚠️ **Internal Auto-Increment:** Leaks physical storage ID; lacks globally unique immutable UUID for cross-system federation. |
| `name` | `VARCHAR(255)` | No | User Input | ⚠️ **Mutable Identifier:** Cannot be used as an integration key by external systems. |
| `code` | `VARCHAR(50)` | No | Computed / User | ⚠️ **Mutable Identifier:** Changes when woredas/kebeles are re-sequenced. |
| `type` | `VARCHAR(50)` | No | `jurisdiction_types.code` | ⚠️ **Denormalized Code:** Dynamic in MySQL, but legacy constants exist in `Jurisdiction.php`. |
| `level` | `TINYINT UNSIGNED` | No | `jurisdiction_types.level` | ⚠️ **Current Snapshot:** Represents level in current hierarchy tree, not historical. |
| `parent_id` | `BIGINT UNSIGNED` (FK) | Yes | User Selection | ⚠️ **Single Parent Pointer:** Cannot represent historical parentage before territorial transfers. |
| `full_path` | `VARCHAR(500)` | Yes | System Computed | ⚠️ **Current View Snapshot:** Recalculated on rename/reparent; destroys historical path history. |
| `full_path_code` | `VARCHAR(500)` | Yes | System Computed | ⚠️ **Current View Snapshot:** Used by Property/Block to generate address codes. |
| `boundary_geojson` | `JSON / MEDIUMTEXT` | Yes | GIS Import / Draw | ⚠️ **Mutable Raw Cache:** Overwritten on boundary updates; must be synced to active version. |
| `boundary_wkt` | `LONGTEXT` | Yes | GIS Import / Draw | ⚠️ **Redundant Storage:** WKT string cache; risk of divergence from spatial column. |
| `jurisdiction_geometry` | `GEOMETRY` (SRID 4326) | Yes | MySQL Spatial Engine | ✅ **Authoritative Spatial Column:** Indexed via SPATIAL INDEX for `ST_Contains` / `ST_CoveredBy`. |
| `is_active` | `BOOLEAN` | No | System | ⚠️ **Binary Flag:** Lacks full lifecycle (`draft`, `pending_approval`, `published`, `superseded`, `retired`). |

### 2. Table: `jurisdiction_boundary_versions`
*Migration: `2026_09_18_000001_create_jurisdiction_boundary_versions_table.php`*

| Field Name | Data Type | Nullable | Source of Truth | Assessment |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` (PK) | No | Database | Standard primary key. |
| `jurisdiction_id` | `BIGINT UNSIGNED` (FK) | No | `jurisdictions.id` | Connects version to jurisdiction entity. |
| `version_number` | `INT UNSIGNED` | No | Computed Sequence | Incremental version number (v1, v2, v3). |
| `boundary_geojson` | `JSON` | No | GIS Payload | Canonical normalized WGS84 boundary snapshot. |
| `boundary_wkt` | `LONGTEXT` | Yes | WKT Converter | WKT representation of the version. |
| `source_dataset` | `VARCHAR(255)` | Yes | User / Dataset | Provenance tracking (e.g. `HDX COD-AB 2026`, `Field Survey GPS`). |
| `is_active` | `BOOLEAN` | No | Publishing Workflow | Indicates the currently active legal perimeter. |
| `effective_from` | `TIMESTAMP` | Yes | Legal Proclamation | Legal effective start timestamp. |
| `effective_to` | `TIMESTAMP` | Yes | Legal Proclamation | Legal effective end timestamp (set when superseded). |

---

# Audit Section 3: Dynamic Hierarchy Assessment

### Current Hierarchy Engine State:
- **Dynamic Type Definition:** `jurisdiction_types` table defines dynamic types with `level`, `code`, `name`, and `is_terminal`.
- **Dynamic Nesting Validation:** `jurisdiction_type_rules` table defines allowed `parent_type_id` → `child_type_id` relationships.
- **Enforcement:** Enforced in `JurisdictionController.php` during store/update operations.

### Remaining Hardcoding & Leaks:
- **`Jurisdiction.php#L35-L48`**: Still defines static constants `TYPES = ['country', 'region', ...]` and `TERMINAL_TYPES = ['blokii', 'block']`. These must be removed in Phase 1.
- **`syncBlockRecord()`**: `JurisdictionObserver.php` automatically writes to `blocks` table when `is_terminal` is true.

---

# Audit Section 4: Current GIS and Boundary Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                           CURRENT GIS BOUNDARY DATA PIPELINE                                │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Input Sources:                                                                           │
│    • GeoJSON Upload / File Drop (`GeoJsonUploader.tsx`)                                     │
│    • GIS Source Catalog / HDX Datasets (`BoundaryCatalogSelector.tsx`)                      │
│    • Interactive Map Polygon Drawing (`SpatialMapEngine.tsx` + MapLibre GL)                 │
│                                                                                             │
│ 2. Frontend Normalization & Topological Snapping:                                           │
│    • Coordinates normalized strictly to WGS84 `[lng, lat]` (GeoJSON standard)             │
│    • Edge/Vertex snapping via `GisTopologyEngine.ts`                                        │
│                                                                                             │
│ 3. Backend Persistence Paths:                                                               │
│    • Path A (Standard): `JurisdictionController::store()` / `update()`                      │
│      ↳ Writes `boundary_geojson`, converts to WKT, updates `jurisdiction_geometry`          │
│      ↳ Creates record in `jurisdiction_boundary_versions`                                   │
│    • Path B (Direct Spatial Bypass): `SpatialController::updateJurisdictionGeometry()`      │
│      ↳ Writes `jurisdiction_geometry` and `boundary_geojson` directly                       │
│      ↳ ❌ FAILS to create a boundary version record or audit version bump                   │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

# Audit Section 5: Maps and Shared Engine Readiness

- **`SpatialMapEngine.tsx`**: Successfully unified MapLibre GL instance supporting basemap switching (Carto Voyager, Positron, Dark, OpenStreetMap, Esri Satellite, Gebeta Maps).
- **Basemap Switching Continuity**: Layer sources and drawn polygon features are re-attached on `style.load` events to prevent geometry loss during basemap toggling.
- **Master Cadastral Map 360 (`MasterCadastralMapPage.tsx`)**: Integrates real-time administrative boundary rendering, road layers, and operational unit inspections.

---

# Audit Section 6: Road and Property Decoupling Readiness

### Road Module Dependencies:
- Foreign key `roads.jurisdiction_id` references internal auto-increment `jurisdictions.id`.
- `road_jurisdiction` pivot table connects multi-jurisdiction arterial roads.
- **Dynamic Road Types (`road_type_definitions`):** Verified active. `roads.road_type` was migrated from ENUM to `VARCHAR(30)` in migration `2026_08_11_000001_create_road_type_definitions_table.php`, and `StoreRoadRequest.php` validates dynamically against `RoadTypeDefinition::activeCodes()`.

### Property Module Dependencies:
- Foreign key `properties.block_id` references `blocks.id`.
- Address codes (`full_code`) depend on `blocks.full_path_code`.
- Lacks immutable historical `jurisdiction_snapshot` JSON captured at time of registration.

---

# Audit Section 7: Temporal Change and Lineage Readiness

| Operation | Current Support | Target Mechanism |
| :--- | :--- | :--- |
| **Rename** | Overwrites `name` column | Same `jurisdiction_public_id`, new temporal name record |
| **Reclassify Type** | Overwrites `type` / `jurisdiction_type_id` | Same `jurisdiction_public_id`, new temporal type record |
| **Reparent / Transfer** | Overwrites `parent_id` & recalculates paths | Same `jurisdiction_public_id`, new parent edge in `jurisdiction_hierarchy_versions` |
| **Boundary Revision** | Version recorded in `boundary_versions` | Atomic version bump with approval gating |
| **Territorial Merge** | Unsupported | Old IDs retired (`retired_at`), lineage recorded in `jurisdiction_lineage` |
| **Territorial Split** | Unsupported | Old ID retired, child polygons partitioned, lineage recorded |
| **Partial Transfer** | Unsupported | Partition geometry assigned to destination; spatial intersection resolution |

---

# Audit Section 8: API, Security, Integration & Synchronization

- **Current Route Organization:** All jurisdiction and spatial endpoints reside under `/admin/...` protected by internal web sessions and Sanctum authentication (`routes/api.php#L320-L380`).
- **Missing Consumer API:** Lacks `/api/v1/jurisdictions/...` consumer read endpoints with API client tokens, scopes (`jurisdictions:read`, `boundaries:read`), rate limiting, and CORS headers.
- **Missing Synchronization:** Lacks transactional outbox table (`outbox_events`) and cursor-based change reconciliation feed (`/api/v1/changes?since=...`).

---

# Audit Section 9: Existing Auditing and Logs

- **`AuditLog` Model & `JurisdictionObserver`**: Mutation events capture `old_values` and `new_values` JSON with IP address and user ID attribution.
- **Geometry Stripping:** High-volume GeoJSON coordinates are stripped or summarized in standard audit logs to prevent database exhaustion.

---

# Audit Section 10: Hardcoding and Configuration Leakage

| File Location | Code / String | Classification | Required Handling |
| :--- | :--- | :--- | :--- |
| `app/Models/Jurisdiction.php#L35` | `const TYPES = ['country', ...]` | ❌ Forbidden Hardcode | Remove in Phase 1; read from `jurisdiction_types` table. |
| `app/Models/Jurisdiction.php#L48` | `const TERMINAL_TYPES = ['blokii', 'block']` | ❌ Forbidden Hardcode | Remove in Phase 1; check `jurisdictionType->is_terminal`. |
| `app/Observers/JurisdictionObserver.php#L106` | `syncBlockRecord()` | ❌ Monolithic Coupling | Deprecate in Phase 5; transition consumers to terminal jurisdictions. |
| `database/seeders/GelanHierarchySeeder.php` | `"Gelan"`, `"Sheger"` | Valid Test Seed Data | Retain for local development seeding only. |

---

# Audit Section 11: Data Migration and Backward Compatibility Plan

A non-breaking, 6-phase migration strategy ensures zero downtime:
1. Schema stabilization & public UUIDv7 generation.
2. Temporal hierarchy and lineage table introduction.
3. Published read API and change feed deployment.
4. Webhook publisher with transactional outbox.
5. Road and Property consumer migration to private SDK client.
6. OGC API Features and vector tile caching.

---

# Audit Section 12: Recommended Future Domain Boundaries

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                    CENTRAL JURISDICTION & SPATIAL REFERENCE REGISTRY                        │
│                                                                                             │
│  Owns:                                                                                      │
│  • Dynamic Jurisdiction Types & Allowed Nesting Rules                                       │
│  • Immutable Jurisdiction Identities (`jurisdiction_public_id` UUIDv7)                      │
│  • Temporal Hierarchy Edges (`jurisdiction_hierarchy_versions`)                             │
│  • Territorial Lineage & Change Orders (`jurisdiction_lineage`)                             │
│  • Legal Boundary Geometry & Versions (`jurisdiction_boundary_versions`)                    │
│  • GIS Source Library Staging                                                               │
│  • Transactional Outbox & Webhook Event Publishing                                         │
│                                                                                             │
│  Exposes:                                                                                   │
│  • Versioned Consumer REST API (`/api/v1/jurisdictions/...`)                                │
│  • Change Reconciliation Feed (`/api/v1/changes?since=...`)                                 │
│  • Private SDKs (`@registry/jurisdiction-client`, `registry/jurisdiction-laravel-sdk`)       │
│  • OGC API Features (`/ogc/collections/jurisdictions/items`)                                │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼ (Read-Only Consumer APIs / SDKs)
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                               EXTERNAL CONSUMER DOMAINS                                     │
├───────────────────────────────┬───────────────────────────────┬─────────────────────────────┤
│      PROPERTY & CADASTRE      │      ROAD INFRASTRUCTURE      │      LAND & BOOKING         │
│  • Stores immutable           │  • References                 │  • Scoped hierarchy lookups │
│    `jurisdiction_snapshot`    │    `jurisdiction_public_id`   │  • Point-in-polygon checks  │
│  • Validates coordinates via  │  • Multi-jurisdiction         │  • Dynamic dropdown trees   │
│    SDK point-in-polygon       │    corridor resolution        │  • Webhook cache refresh    │
└───────────────────────────────┴───────────────────────────────┴─────────────────────────────┘
```

---

# Audit Section 13: Audit Corrections & Gap Addendum

### 13.1 Boundary Versioning Maturity Downgrade & Bypass Analysis
* **Initial Report Rating:** `5 / 5`
* **Corrected Rating:** `3.5 / 5` (Reusable foundation, but contains critical bypass routes).
* **Codebase Evidence & Vulnerabilities:**
  1. **Direct Spatial Controller Bypass:** [`SpatialController.php#L411-L448`](file:///c:/Users/User/Desktop/yanol/house-registration-system/backend/app/Http/Controllers/Admin/HouseRegistration/SpatialController.php#L411-L448) (`updateJurisdictionGeometry`) updates `jurisdiction_geometry` and `boundary_geojson` directly via `SpatialService::persistJurisdictionPolygon()` without creating a new record in `jurisdiction_boundary_versions`.
  2. **Race Condition on Version Numbers:** `JurisdictionBoundaryVersion` assigns `version_number = max + 1` without database table locking, risking collision under concurrent updates.
  3. **Non-Atomic Superseding:** When a new active version is created, setting prior versions `is_active = false` and updating `jurisdictions.boundary_geojson` is not wrapped in an isolated database transaction with row locks.
  4. **Approval Workflow Gap:** No permission check currently distinguishes a "Draft Boundary" from an "Approved Legal Boundary Version".

### 13.2 Topological Spatial Predicates: `ST_Contains` vs `ST_CoveredBy`
* **Limitation of Strict `ST_Contains()`:** MySQL's `ST_Contains(A, B)` returns `FALSE` if the boundary of child polygon $B$ intersects or shares an outer perimeter segment with parent polygon $A$ (as the boundary of $B$ is not entirely within the *interior* of $A$).
* **Real-World Administrative Requirement:** Sub-cities, woredas, and kebeles frequently share legitimate outer boundary lines with their parent territorial perimeters.
* **Target Spatial Evaluation Standard:**
  1. Use `ST_CoveredBy(child, parent)` as the primary containment predicate (or `ST_Contains(parent, child) OR (ST_Within(child, parent) AND ST_Touches(child, parent))`).
  2. Perform difference validation: `ST_Area(ST_Difference(child, parent)) <= epsilon` to ensure zero child area spills outside the parent.
  3. Reject self-intersecting or invalid geometries via `ST_IsValid(geometry) = 1`.

### 13.3 Dynamic Metric Snapping Tolerance
* **Correction:** Fixed degree snapping (e.g., `0.00015°`) is physically variable across latitudes ($1°$ longitude at the equator $\approx 111.32\text{ km}$, while at $60°$ latitude $\approx 55.8\text{ km}$).
* **Target Standard:** Snapping tolerances must be configured in physical **meters**, converted dynamically based on local latitude ($\Delta\text{lng} = \text{tolerance\_m} / (111320 \times \cos(\text{lat}))$, $\Delta\text{lat} = \text{tolerance\_m} / 110540$):
  - Administrative Jurisdiction Boundaries: $10\text{ meters}$ (GIS mapping scale).
  - Cadastral / Property Boundaries: $0.05\text{ meters}$ ($5\text{ cm}$ survey scale).
  - Road Centerline Connections: $2.0\text{ meters}$.

### 13.4 Staged Non-Destructive Block Migration Plan
The `blocks` table cannot be abruptly deleted without breaking active property registrations. The migration must follow an 8-stage deprecation lifecycle:
```
Phase A: Freeze auto-sync in `JurisdictionObserver::syncBlockRecord()`
Phase B: Inventory all block-only columns (`code`, `block_number`, `boundary_coordinates`, `block_geometry`)
Phase C: Map block operational attributes to terminal jurisdiction profile extensions
Phase D: Implement backward-compatible `Block` Eloquent read adapter pointing to terminal jurisdictions
Phase E: Backfill and reconcile historical block IDs with terminal jurisdiction public IDs
Phase F: Switch Property registration form and API queries to consume the Jurisdiction Registry SDK
Phase G: Freeze write operations on `blocks` table (read-only mode)
Phase H: Archive and drop `blocks` table only after 100% data reconciliation and stakeholder signoff
```

### 13.5 Comprehensive Identifier Architecture
To eliminate naming ambiguity, the system establishes a strict 3-tier identifier standard:

| Identifier Type | Field Name | Format | Usage Scope |
| :--- | :--- | :--- | :--- |
| **Internal Physical ID** | `id` | `BIGINT UNSIGNED` | Internal database indexing, foreign keys, local performance. Never exposed to external APIs. |
| **Immutable Public ID** | `public_id` / `jurisdiction_public_id` | `UUIDv7` (e.g., `018f31d2-7c9a-7d89-...`) | Global external integration key. Immutable across renames, reparenting, merges, and reclassifications. |
| **Human Reference Code** | `code` / `full_path_code` | Alphanumeric (e.g., `GL-01-BK04`) | Display and labeling only. May change dynamically upon administrative re-sequencing. |

### 13.6 Structured Historical Registration Snapshot Schema
When a property, land deed, business license, or booking is registered, the consuming system must persist an immutable structured snapshot:
```json
{
  "jurisdiction_public_id": "018f31d2-c5ea-7d89-a9f1-c746976241e2",
  "jurisdiction_name_at_registration": "Gelan Sub-City",
  "jurisdiction_type_public_id": "018f3199-1e31-7c9a-b171-d0cfa4b11e81",
  "jurisdiction_type_code": "sub_city",
  "hierarchy_revision": 42,
  "boundary_version_public_id": "018f3e03-55ab-7a12-88ef-99011234abcd",
  "path_nodes": [
    { "jurisdiction_public_id": "018f3001-0000-0000-0000-000000000001", "name": "Ethiopia", "level": 0 },
    { "jurisdiction_public_id": "018f3002-0000-0000-0000-000000000002", "name": "Oromia", "level": 1 },
    { "jurisdiction_public_id": "018f3003-0000-0000-0000-000000000003", "name": "Sheger City", "level": 2 },
    { "jurisdiction_public_id": "018f31d2-c5ea-7d89-a9f1-c746976241e2", "name": "Gelan Sub-City", "level": 3 }
  ],
  "captured_at": "2026-09-22T08:30:00Z",
  "registry_event_revision": 108
}
```

### 13.7 Normalized Canonical Geometry vs Raw Source Provenance
To ensure geometric validity without losing legal provenance:
- **`source_properties_json`**: Retains unmodified source attributes, original metadata, and survey headers.
- **`source_geometry_original`**: Preserves the original uploaded file reference, hash checksum, and raw geometry.
- **`boundary_geojson` / `jurisdiction_geometry`**: The approved, normalized, ring-closed WGS84 (SRID 4326) geometry verified by the topological engine.

### 13.8 Verification of `roads.road_type` Dynamic Implementation
* **Verification Status:** Fully verified in database schema and requests.
* **Findings:**
  - Migration `2026_08_11_000001_create_road_type_definitions_table.php#L44-L46` successfully converted `roads.road_type` from `ENUM` to `VARCHAR(30)`.
  - Dynamic type configuration is managed in `road_type_definitions` table with `allowed_parent_codes` JSON hierarchy rules.
  - `StoreRoadRequest.php#L22` and `UpdateRoadRequest.php#L22` validate dynamically using `Rule::in(RoadTypeDefinition::activeCodes())`.
  - `RoadController.php#L151` dynamically validates branching rules via `RoadTypeDefinition::allowedParentsFor($type)`.

### 13.9 HDX 2026 GIS Source Library Catalog vs Legal Status
* **Clarification:** Datasets available in `BoundaryCatalogSelector.tsx` (such as Ethiopia HDX COD-AB 2026) are **GIS Source Library staging assets**.
* **Policy:** Importing an HDX boundary creates a `draft` boundary proposal. It does not become active or legally binding until reviewed, topologically validated, and formally approved via a published **Boundary Version**.

### 13.10 API Routing, Security, RBAC Scopes & PII Segregation
To prevent unauthorized access or data leakage, endpoints are strictly partitioned into 4 isolated zones:

```
1. Central Administrative Zone (/admin/...)
   • Middleware: auth:sanctum, role:super_admin|registry_admin
   • Capabilities: Dynamic type configuration, hierarchy rules, boundary editing, change order publication.
   • Access: Central government operators only.

2. Authorized Consumer Read API (/api/v1/...)
   • Middleware: auth:sanctum, scope:jurisdictions:read
   • Endpoints: GET /api/v1/jurisdictions, GET /api/v1/jurisdictions/{id}/resolve, GET /api/v1/changes
   • Access: Registered external ministries, municipal systems, public portals.

3. OGC Geospatial Features API (/ogc/...)
   • Middleware: client_credentials, scope:boundaries:read
   • Endpoints: GET /ogc/collections/jurisdictions/items?bbox=...
   • Access: GIS software (QGIS, ArcGIS, MapLibre viewers).

4. Internal Service Mesh (/internal/...)
   • Middleware: service_signature_verification
   • Access: Internal decoupled microservices.
```
* **Strict PII Mandate:** General jurisdiction APIs **never return parcel ownership, resident names, national IDs, or citizen records**.

---

# Audit Section 14: New Mandatory System Architecture Sections

### 14.1 (A) Concurrency, Race Conditions & Transaction Integrity Audit
1. **Pessimistic Row Locking (`lockForUpdate`):** All boundary version bumps, hierarchy path updates, and change order executions must acquire row locks on affected jurisdiction records within a database transaction (`DB::transaction()`).
2. **Optimistic Locking via Revision Tokens (`revision_id`):** Every mutation increments an integer `revision` on the jurisdiction record. Consumer write and update requests must provide the expected revision number (ETag header `If-Match: "rev_42"`). If the record was modified concurrently, the API rejects the request with `409 Conflict`.
3. **Transactional Outbox Sequence Guarantee:** Outbox events (`outbox_events`) are inserted in the exact same database transaction as the business entity update. An incremental sequence counter (`sequence_number`) per jurisdiction guarantees that webhooks and change feeds are processed in strict chronological order.

### 14.2 (B) Triple-Layer Read Model Architecture
A national legal registry strictly isolates internal drafting from external operational consumption:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                             TRIPLE-LAYER READ MODEL                                         │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Draft / Administrative Model (`status = 'draft' | 'pending_approval'`)                   │
│    • Visible only to Registry administrators inside `/admin/...`.                           │
│    • Allows work-in-progress boundary digitizing and hierarchy reclassification.             │
│                                                                                             │
│ 2. Published / Current Operational Model (`status = 'published'`)                           │
│    • The ONLY model exposed to `/api/v1/...`, consumer SDKs, and OGC endpoints.             │
│    • Reflects legally active boundaries, current paths, and approved types.                 │
│                                                                                             │
│ 3. Historical / As-Of Model (`effective_from <= as_of < effective_to`)                      │
│    • Accessible via `GET /api/v1/jurisdictions/{id}/resolve?as_of=2026-01-10`.              │
│    • Resolves historical legal perimeters, former names, and past parent paths.             │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 14.3 (C) Territorial Change Order Pre-Publication Impact Analysis Engine
Before any administrative change order (Merge, Split, Territorial Transfer, Reparenting) is approved, the registry executes an automated **Impact Assessment Report**:
1. **Descendant Count:** Total child jurisdictions affected down the subtree.
2. **Boundary Validation:** Verifies that partitioned polygons create zero gaps and zero overlaps (`ST_Union` matches original boundary exactly).
3. **Property Impact Audit:**
   - Total registered properties located inside affected territory.
   - Count of properties with GPS coordinates automatically resolvable via spatial point-in-polygon intersection.
   - Count of un-located properties flagged as `requires_review`.
4. **Road Network Impact:** Number of road segments crossing the modified boundary lines.
5. **Subscribed Consumer Webhook Notification Queue:** List of external systems that will receive change notifications upon publication.

### 14.4 (D) Disaster Recovery, Cryptographic Hashing & Legal Evidence Retention
1. **Cryptographic SHA-256 Checksums:** All uploaded GIS source datasets, survey shapefiles, and legal proclamations are hashed upon ingestion and stored in S3/Object Storage with immutable metadata.
2. **Permanent Legal Retention:** No published jurisdiction, boundary version, or hierarchy edge is ever deleted. If dissolved by proclamation, its lifecycle state transitions to `retired` with `retired_at` timestamp.
3. **Automated Database Backup & Point-in-Time Recovery (PITR):** MySQL binary logging enabled with continuous WAL archiving and daily automated restoration verification drills.

### 14.5 (E) Geospatial Accuracy, Survey Provenance & Quality Metadata Standard
Every boundary version captures standardized ISO 19157 data quality attributes:
```json
{
  "capture_method": "gnss_differential_survey",
  "source_crs": "EPSG:20138 (Adindan / UTM zone 38N)",
  "canonical_crs": "EPSG:4326 (WGS84)",
  "horizontal_accuracy_meters": 0.05,
  "survey_date": "2026-08-15",
  "source_organization": "National Geospatial Information Institute",
  "legal_proclamation_number": "Proc. No. 892/2026",
  "confidence_rating": "authoritative_cadastral_grade"
}
```

---

# Audit Section 15: Corrected Maturity Scorecard

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│              NATIONAL JURISDICTION & SPATIAL REFERENCE REGISTRY (JSRP) AUDIT                     │
├───────────────────────────────────────────────────┬─────────────────────────────────────────────┤
│ Domain Area                                       │ Maturity Score & Codebase Status            │
├───────────────────────────────────────────────────┼─────────────────────────────────────────────┤
│ 1. Dynamic Administrative Hierarchy               │ 4 / 5  ✅ (Dynamic types & rules in MySQL)  │
│ 2. Dynamic Terminal Unit Semantics                │ 3 / 5  ⚠️ (Has `is_terminal`; stage Block)  │
│ 3. Spatial Boundary Storage & Engine              │ 4 / 5  ✅ (MySQL 8 SRID 4326 + MapLibre)    │
│ 4. Spatial Containment & Validation               │ 3.5/ 5 ⚠️ (Needs `ST_CoveredBy` & meter tol)│
│ 5. Boundary Versioning & Provenance               │ 3.5/ 5 ⚠️ (Downgraded: bypass routes found) │
│ 6. Temporal Hierarchy History                     │ 1 / 5  ❌ (Missing hierarchy versions)      │
│ 7. Lineage & Territorial Change Orders            │ 0 / 5  ❌ (Missing merge/split/lineage)     │
│ 8. Unified Map Engine Integration                 │ 4 / 5  ✅ (`SpatialMapEngine.tsx` adopted)  │
│ 9. Road Sub-System Decoupling                     │ 2 / 5  ⚠️ (Dynamic types ready, needs SDK)  │
│ 10. Property Sub-System Decoupling                │ 1.5/ 5 ❌ (Direct FK to `blocks.id`)        │
│ 11. Read-Only Public API Readiness                │ 2 / 5  ⚠️ (Internal admin routes only)      │
│ 12. Client SDK & Integration Readiness            │ 1 / 5  ❌ (No standalone SDK client)        │
│ 13. Webhook & Change Feed Synchronization         │ 0 / 5  ❌ (Missing outbox/cursor feed)      │
│ 14. Forensic Audit & Compliance                   │ 4 / 5  ✅ (`AuditLog` engine with IP/user)  │
│ 15. National-Scale Performance                    │ 3 / 5  ⚠️ (Needs vector tiles & bbox limit) │
└───────────────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

# Audit Section 16: Revised Phased Implementation Roadmap (Zero-Code Backlog)

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                               REVISED PHASED IMPLEMENTATION ROADMAP                             │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Phase 0: Governance, Policy Decisions & Architecture Standards                                 │
│   • Formally approve UUIDv7 identifier standard and structured snapshot JSON schema.            │
│   • Adopt `ST_CoveredBy` spatial containment standard and meter-based tolerance policy.          │
│   • Approve 8-stage non-destructive Block deprecation lifecycle.                                │
│   • Establish Registry consumer scoping, rate limiting, and PII segregation rules.             │
│                                                                                                 │
│ Phase 1: Stabilize Current Dynamic Jurisdiction Module                                          │
│   • Eliminate hardcoded `Jurisdiction::TYPES` and `Jurisdiction::TERMINAL_TYPES` constants.     │
│   • Centralize ALL boundary writes through atomic versioned service routines.                   │
│   • Close direct spatial bypass paths (`SpatialController::updateJurisdictionGeometry`).        │
│   • Add `public_id` (UUIDv7) to `jurisdictions` and backfill existing national records.         │
│   • Roads and Properties remain untouched during this phase.                                    │
│                                                                                                 │
│ Phase 2: Registry Temporal Core, Lineage & Change Orders                                        │
│   • Implement `jurisdiction_hierarchy_versions` and `jurisdiction_lineage` tables.              │
│   • Build Change Order workflow (Draft → Impact Analysis → Approval → Publication).            │
│   • Implement optimistic locking (`revision`) and row-locking concurrency controls.             │
│   • Build historical `as_of` temporal resolution engine.                                        │
│                                                                                                 │
│ Phase 3: Published Read API & Integration Foundation                                            │
│   • Deploy published-only consumer endpoints (`GET /api/v1/jurisdictions/...`).                 │
│   • Build cursor-based change reconciliation feed (`GET /api/v1/changes?since=...`).            │
│   • Implement API client credentials, Sanctum scopes, and rate limiters.                        │
│   • Generate OpenAPI 3.1 specification.                                                         │
│                                                                                                 │
│ Phase 4: Transactional Outbox, Webhooks & Private Client SDKs                                   │
│   • Implement `outbox_events` table within core database transactions.                          │
│   • Deploy signed webhook worker with exponential backoff and dead-letter queue.                │
│   • Build private `@registry/jurisdiction-client` (TypeScript) and Laravel SDK package.         │
│                                                                                                 │
│ Phase 5: Consumer Domain Migration (Roads & Properties)                                         │
│   • Add `jurisdiction_snapshot` JSON and `jurisdiction_public_id` to properties table.          │
│   • Refactor Property and Road forms to consume the Registry SDK rather than direct tables.     │
│   • Execute Phase A-H staged migration of `blocks` table to dynamic terminal jurisdictions.     │
│                                                                                                 │
│ Phase 6: GIS Interoperability & Nationwide Delivery                                             │
│   • Expose OGC API Features (`/ogc/collections/jurisdictions/items`).                           │
│   • Implement bbox viewport spatial queries and MapLibre vector tile caching (MVT/PBF).         │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

# Audit Section 17: Consolidated Target Model & Delegated Administration Blueprint

### 17.1 Monolith-with-Internal-API-Boundary Posture
The repository retains a unified monorepo deployment, but enforces a strict logical service boundary:
- **National Jurisdiction & Spatial Reference Registry (JSRP Domain):** Owns types, hierarchy rules, identities, boundaries, versions, lineage, change orders, outbox events, `/api/v1` consumer read endpoints, `/ogc` GIS endpoints, and central `/admin` management screens.
- **Business Applications (Roads, Properties, Land, Tourism, Booking, Citizen):** Reside in separate domain namespaces. They **never query jurisdiction tables directly**. All reads and validations execute through the `JurisdictionRegistryClient` contract.

### 17.2 Delegated Subtree Administration & Multi-Tenant RBAC
To support national-to-local administrative delegation (e.g., National Admin → Oromia Region → Sheger City → Gelan Sub-City):
1. **Scope Root Assignment:** Every administrative user/role is assigned a `scope_root_jurisdiction_public_id`.
2. **Subtree Traversal Validation:** Any mutating action (e.g., proposing a boundary, adding a terminal unit, editing child metadata) must pass an automated ancestor check:
   $$\text{isDescendantOf}(\text{target\_jurisdiction}, \text{user.scope\_root})$$
3. **Role Capabilities:** Permissions (e.g., `jurisdiction.create`, `boundary.propose`, `change_order.submit`, `change_order.publish`) are enforced dynamically on the scoped subtree without hardcoded region or city logic.

### 17.3 Internal Client Interface Contract (`JurisdictionRegistryClient`)
```php
namespace App\Contracts\Jurisdiction;

use App\DTOs\Jurisdiction\JurisdictionDto;
use App\DTOs\Jurisdiction\BoundaryDto;
use App\DTOs\Jurisdiction\ResolutionResult;
use App\DTOs\Spatial\Point;

interface JurisdictionRegistryClient
{
    /** Retrieve current approved jurisdiction snapshot by public UUID. */
    public function getJurisdiction(string $publicId): JurisdictionDto;

    /** Retrieve ordered ancestor path from root to current node. */
    public function getAncestors(string $publicId): array;

    /** Retrieve immediate published child jurisdictions. */
    public function getChildren(string $publicId): array;

    /** Retrieve approved boundary GeoJSON for a jurisdiction or specific version. */
    public function getBoundary(string $publicId, ?string $versionId = null): BoundaryDto;

    /** Search approved jurisdictions by text query within an optional subtree. */
    public function searchJurisdictions(string $query, ?string $parentId = null): array;

    /** Resolve jurisdiction as of a historical date or point-in-polygon geometry. */
    public function resolveJurisdiction(
        string $publicId,
        ?string $asOf = null,
        ?Point $point = null
    ): ResolutionResult;

    /** Verify whether a GPS coordinate falls inside a jurisdiction perimeter. */
    public function pointInJurisdiction(Point $point, string $jurisdictionPublicId): bool;
}
```

### 17.4 Universal Data Ownership Matrix

| Data Asset | Authoritative Master | External Consumer Access Mode |
| :--- | :--- | :--- |
| **Jurisdiction Types & Dynamic Rules** | JSRP Registry | Read-only via Registry API / SDK |
| **Administrative Nodes & Hierarchies** | JSRP Registry | Referenced via `jurisdiction_public_id` (UUIDv7) |
| **Boundary Versions & Spatial Polygons** | JSRP Registry | Consumed via `/api/v1/...` and `/ogc/...` |
| **Territorial Change Orders & Lineage** | JSRP Registry | Resolved via `/resolve?as_of=...` endpoints |
| **Road Infrastructure & Networks** | Road Domain | References `admin_jurisdiction_public_id`; crosses resolved via SDK |
| **Properties, Deeds & Cadastre** | Property Domain | References `jurisdiction_public_id` + persists `jurisdiction_snapshot` JSON |
| **Citizen Identities & Applications** | Citizen Domain | Scoped by `jurisdiction_public_id`; JSRP never stores resident PII |
| **Operational Blocks** | Transitional Block Domain | Staged Phase A-H transition to dynamic terminal jurisdictions |

