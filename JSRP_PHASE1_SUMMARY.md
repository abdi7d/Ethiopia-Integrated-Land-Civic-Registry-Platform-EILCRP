# JSRP Phase 1: Stabilization & Internal API Boundary Summary

> **Document Type:** Technical Milestone Summary & Developer Reference  
> **Milestone:** Phase 1 (JSRP Core Stabilization inside Laravel Monolith)  
> **Status:** Completed, Backfilled & 100% Verified with Automated Tests  

---

## 1. What Changed in Phase 1

1. **Immutable Public Identifiers (`public_id`):**
   - Added `public_id` (`CHAR(36)` / UUIDv7, unique index) to `jurisdictions` and `jurisdiction_boundary_versions` tables.
   - All existing 35 national jurisdiction records and 33 boundary versions were backfilled with 100% integrity via `php artisan jsrp:backfill-public-ids`.
   - The model `booted()` hook automatically assigns a UUIDv7 on entity creation.

2. **Optimistic Locking & Lifecycle Fields:**
   - Added `revision` (`BIGINT UNSIGNED`, initialized to 1) for concurrency control.
   - Added `lifecycle_status` (`published`, `draft`, `pending_approval`, `superseded`, `retired`).
   - Added `published_at` and `retired_at` legal timestamps.
   - Added `scopePublished($query)` Eloquent scope.

3. **Dynamic Semantics & Removal of Static Constants:**
   - Removed legacy `Jurisdiction::TYPES` and `Jurisdiction::TERMINAL_TYPES` static constants.
   - All administrative type logic is now driven dynamically from the `jurisdiction_types` table and the `is_terminal` flag.
   - Added `Jurisdiction::isTerminal()` and `Jurisdiction::isTerminalType($type)`.

4. **Centralized Atomic Boundary Writes (Bypass Eliminated):**
   - Implemented `SpatialService::persistVersionedBoundary()` with pessimistic row locks (`lockForUpdate`).
   - Refactored `SpatialController::updateJurisdictionGeometry()` to route all writes through the versioned pipeline.
   - Every boundary update atomically supersedes previous versions, creates an immutable `jurisdiction_boundary_versions` record, updates MySQL spatial columns, and increments `revision`.
   - Enhanced containment validation to use `ST_CoveredBy` (allowing shared parent-child edges) and dynamically calculated meter-based snapping tolerances.

5. **Internal Client Contract (`JurisdictionRegistryClient`):**
   - Introduced `App\Contracts\Jurisdiction\JurisdictionRegistryClient` interface and bound it to `InternalJurisdictionRegistryClient` as a singleton in `JurisdictionRegistryServiceProvider`.
   - Created typed DTOs: `JurisdictionDto`, `BoundaryDto`, `ResolutionResult`, `Point`.

6. **Delegated Multi-Tenant Subtree Administration:**
   - Added `scope_root_jurisdiction_public_id` to `users` and `roles` tables.
   - Added `Jurisdiction::isDescendantOf()` recursive ancestor check.
   - Created `EnsureJurisdictionSubtreeAccess` middleware for subtree scoping.

---

## 2. What Did NOT Change (Scope Discipline)

- **Foreign Keys Preserved:** No foreign keys or columns in `roads`, `properties`, `blocks`, or `applications` were dropped or renamed.
- **Zero UI Regression:** Existing Admin UI views, hierarchy trees, spatial map editors, and property registration forms remain 100% functional.
- **Internal Database IDs Retained:** Internal `id` auto-increment integers continue powering local table joins during the transition.

---

## 3. Developer Guide: How to Use `JurisdictionRegistryClient`

Consuming modules (Roads, Properties, Land Administration, Tourism, Booking) must **never write raw SQL queries against `jurisdictions` or `jurisdiction_boundary_versions`**. Instead, inject `JurisdictionRegistryClient`:

```php
namespace App\Services\Property;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Spatial\Point;

class PropertyRegistrationService
{
    public function __construct(
        protected JurisdictionRegistryClient $jurisdictionClient
    ) {}

    public function registerProperty(array $data)
    {
        // 1. Fetch published jurisdiction details
        $jurisdiction = $this->jurisdictionClient->getJurisdiction($data['jurisdiction_public_id']);
        if (!$jurisdiction) {
            throw new \Exception("Invalid or unpublished jurisdiction.");
        }

        // 2. Validate GPS coordinates inside jurisdiction boundary
        $point = Point::fromLatLng($data['latitude'], $data['longitude']);
        $isInside = $this->jurisdictionClient->pointInJurisdiction($point, $jurisdiction->publicId);
        if (!$isInside) {
            throw new \Exception("Property location falls outside {$jurisdiction->name} boundary.");
        }

        // 3. Persist immutable historical registration snapshot
        $snapshot = [
            'jurisdiction_public_id' => $jurisdiction->publicId,
            'jurisdiction_name'      => $jurisdiction->name,
            'type'                   => $jurisdiction->type,
            'revision'               => $jurisdiction->revision,
            'boundary_version_id'    => $jurisdiction->activeBoundaryVersionPublicId,
            'path_nodes'             => $jurisdiction->pathNodes,
            'captured_at'            => now()->toIso8601String(),
        ];

        // Save property record with snapshot...
    }
}
```

---

## 4. Verification & Testing

To run the JSRP Phase 1 test suite:
```bash
php artisan test --filter=JurisdictionRegistryCoreTest
```

To run the complete hierarchy test suite:
```bash
php artisan test --filter=HouseRegistrationHierarchyTest
```

To verify backfill integrity:
```bash
php artisan jsrp:backfill-public-ids --verify
```
