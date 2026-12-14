# JSRP Phase 3C.0.3 — Backend Road & Block Code Decoupling Report

**Date:** September 29, 2026  
**Status:** COMPLETE (Ready for User Review)  
**Execution Stage:** Step 3C.0.3 — Backend Decoupling Only  
**Next Stage:** Step 3C.0.4 (Frontend Refactor) & Step 3C.0.5 (Destructive Drops) — *HELD FOR APPROVAL*

---

## 1. Executive Summary

As part of **Step 3C.0.3**, all backend runtime dependencies on the legacy `Block` entity and direct cross-domain coupling between Road/Property and the Jurisdiction Registry model have been eliminated. Road and Property bounded contexts now interact with the Jurisdiction domain strictly through public contracts: `JurisdictionRegistryClient`, `RoadRegistryContextService`, and `PropertySequenceService`.

All 48 tests across the 6 core domain test suites pass with 100% green status (189 assertions).

---

## 2. Inventory of Deleted Legacy Backend Files

The following 8 legacy Block backend files were permanently removed from the repository:

| Path | Category | Reason for Deletion |
|---|---|---|
| `app/Models/Block.php` | Model | Replaced by terminal Jurisdiction nodes (`level: 5`) and `jurisdiction_public_id`. |
| `app/Observers/BlockObserver.php` | Observer | Obsolete; property and road code generation decoupled from block lifecycle. |
| `app/Services/BlockCodeService.php` | Service | Obsolete; replaced by `PropertyCodeService` and `JurisdictionRegistryClient`. |
| `app/Http/Controllers/Admin/HouseRegistration/BlockController.php` | Controller | Endpoint retired; all hierarchy management centralized in Registry. |
| `app/Http/Requests/Admin/HouseRegistration/Block/StoreBlockRequest.php` | Form Request | Obsolete with `BlockController` removal. |
| `app/Http/Requests/Admin/HouseRegistration/Block/UpdateBlockRequest.php` | Form Request | Obsolete with `BlockController` removal. |
| `app/Http/Resources/BlockResource.php` | Resource | Removed; API consumers use `JurisdictionResource` and `PropertyResource`. |
| `app/Http/Requests/Admin/HouseRegistration/Block/` | Directory | Directory pruned after file removals. |

---

## 3. Retired Routes & API Endpoints

The following routes have been completely removed from `routes/api.php`:

```php
// RETIRED & REMOVED:
Route::apiResource('blocks', BlockController::class);
Route::post('blocks/{block}/roads', ...);
Route::post('spatial/find-block', ...);
Route::post('spatial/validate-property-location', ...);
Route::get('spatial/detect-road-blocks/{road}', ...);
Route::get('spatial/detect-block-roads/{block}', ...);
Route::post('spatial/update-block-geometry/{block}', ...);
Route::get('spatial/block-container-boundary/{block}', ...);
Route::post('spatial/validate-block-boundary-point/{block}', ...);
Route::post('spatial/update-block-centroid/{block}', ...);
Route::get('spatial/block-wkt/{block}', ...);
```

---

## 4. Architectural Decoupling & Bounded Context Enforcement

### 4.1 Property Domain Decoupling
- **Jurisdiction Resolution:** `PropertyController::store()` now resolves terminal jurisdictions exclusively via `JurisdictionRegistryClient::getJurisdiction(public_id)` and records an immutable `jurisdiction_snapshot`.
- **Property Number & Code Generation:** Migrated from `block.properties()->max()` to `PropertySequenceService::allocate(jurisdiction_public_id)` backed by the dedicated `property_jurisdiction_sequences` table. `PropertyCodeService::generateTerminalCode()` formats the terminal code using the DTO.
- **Resource Cleanliness:** `PropertyResource` and `PropertyDetailResource` no longer expose `block_id`, `block`, or `BlockResource` wrappers.
- **Spatial Validation:** Replaced legacy `isPointInBlock()` with `JurisdictionRegistryClient::pointInJurisdiction()`.

### 4.2 Road Domain Decoupling
- **Centerline Resolution Contract:** Integrated `POST /api/v1/jurisdictions/resolve-line` via `RoadRegistryContextService::resolveCenterlineJurisdictions()`.
- **Road-Owned Persistence:** Traversed jurisdictions are synchronized into the Road domain's `road_jurisdiction` table (`RoadJurisdiction` model) storing `jurisdiction_public_id`, `sequence`, and `is_primary`. Road domain has **zero Eloquent relationships or foreign keys** pointing to the `jurisdictions` table.
- **Hydration Layer:** `RoadRegistryContextService::hydrateRoads()` batch-hydrates display metadata (`name`, `full_path`, `type`, `code`, `level`) on roads without coupling the database models.
- **Subtree Filtering:** Road filtering by jurisdiction now queries `JurisdictionRegistryClient::getDescendantPublicIds()` and filters by `jurisdiction_public_id`.

### 4.3 Observer & Hierarchy Cleanup
- **`JurisdictionObserver`:** Removed `syncBlockRecord()`, `syncBlockPrimaryRoad()`, `syncBlockGeometryFromJurisdiction()`, and block cascade deletions.
- **`JurisdictionPathCascadeService`:** Pruned legacy block path synchronization loops.
- **`SystemScope`:** Scopes models by `jurisdiction_public_id` across all queries, with fallback mapping for legacy migration fixtures.

---

## 5. Non-Destructive Decoupling Migration

To allow runtime decoupling without prematurely executing destructive table drops:
- **Migration:** `2026_09_29_000001_make_properties_block_id_nullable.php`
- **Actions:**
  - `properties.block_id`: made `nullable()->default(null)`.
  - `roads.jurisdiction_id`: made `nullable()->default(null)`.
  - `road_jurisdiction.jurisdiction_id`: made `nullable()->default(null)`.
- **Safety:** Preserves all existing table structures and records while removing the database-level constraint forcing new records to supply legacy IDs.

---

## 6. Test Suite Verification Results

Running full Pest test execution against the decoupled backend:

```text
PASS  Tests\Feature\JurisdictionResolveLineTest (25 passed, 101 assertions)
PASS  Tests\Feature\PropertySequenceServiceTest (9 passed, 22 assertions)
PASS  Tests\Feature\PropertyJurisdictionSnapshotTest (3 passed, 12 assertions)
PASS  Tests\Feature\RoadPhaseRTest (5 passed, 29 assertions)
PASS  Tests\Feature\RoadAssetTest (5 passed, 22 assertions)
PASS  Tests\Feature\RoadNetworkMapTest (1 passed, 3 assertions)

Total: 48 passed (189 assertions)
Execution Time: ~29.9s
```

---

## 7. Execution Gate & Next Actions

Per user instructions, execution is **halted immediately** following backend decoupling:
- **No frontend files were deleted or modified** (other than the previous breadcrumb/nav link alignment).
- **No destructive schema drops were executed** (`blocks` and `addresses` tables remain intact until Step 3C.0.5).

### Pending Steps (Awaiting User Approval):
1. **Step 3C.0.4 — Frontend Road & Block Removal**:
   - Delete `frontend/src/E-service/land_administration/PropertyRegistration/Blocks/` and routes.
   - Refactor `RoadFormPage.tsx` and road tables to remove block selector and numeric jurisdiction dropdowns, using Registry search.
2. **Step 3C.0.5 — Destructive Migrations & Reset**:
   - Run `jsrp:reset-clean-domains` or final drops migration removing `blocks` table, `addresses` table, and dropped foreign keys.
