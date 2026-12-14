# JSRP_PHASE3C_0_CLEAN_DOMAIN_SEPARATION.md
**Phase 3C.0: Destructive Legacy Removal & Clean Domain Separation**
**Architecture Target**: Pure Modular Bounded Contexts (Microservice-Ready)
**Date**: September 28, 2026  
**Status**: APPROVED BLUEPRINT — PROCEEDING TO IMPLEMENTATION  
**Target Environment**: Development / Local / Testing (`APP_ENV=local` or `APP_ENV=testing` only)  

---

## 1. Executive Summary & Pure Bounded Context Architecture

This blueprint establishes the execution plan for **Phase 3C.0: Destructive Legacy Removal and Clean Domain Separation**.

In this development environment, backward-compatibility shims, legacy data preservation, and dual-model synchronization are discarded in favor of achieving the **pure end-state architecture immediately**.

```
┌────────────────────────────────────────────────────────────────────────┐
│                      JURISDICTION REGISTRY MODULE                      │
│  Owns: Types (is_terminal), Hierarchy, Boundaries, Outbox, Published   │
│        REST API, OGC API Features, Public SDK (JurisdictionRegistryClient) │
│  NEW: Spatial Line-Resolution Engine: POST /api/v1/jurisdictions/resolve-line │
│       (GeoJSON only, rate-limited, abuse-guarded, abuse-capped)        │
└──────────────────┬──────────────────────────────────┬──────────────────┘
                   │                                  │
      Public API / │ DTO Client          Public API / │ DTO Client
      (UUIDv7 only)│                     (UUIDv7 only)│
                   ▼                                  ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│             ROAD MODULE              │  │       PROPERTY MODULE        │
│ Owns: Roads, Centerline Geometry,    │  │ Owns: Properties, Units,     │
│       Network Graph, Assets, Traversal│  │       Ownerships, Cadastre,  │
│       Audit History (road_jurisdiction│  │       Property Code Policy,  │
│       as Road-owned cache/history)   │  │       Dedicated Sequence Table│
│ NO Jurisdiction table joins or FKs   │  │ NO Block model or table      │
│ NO boundary table queries (API-only) │  │ NO direct Registry table FKs │
│ Clean Application Assembler Services │  │ Row-locked Sequence Allocator│
└──────────────────────────────────────┘  └──────────────────────────────┘
```

### The Five Non-Negotiable Microservice Guardrails
1. **Registry Owns All Spatial Boundary Operations**: The Road module MUST NOT query `jurisdictions`, `jurisdiction_geometry`, `jurisdiction_boundary_versions`, or `DB::table('jurisdictions')`. Line-to-boundary intersection, spatial classification, and length calculations are owned exclusively by the Jurisdiction Registry and consumed via `POST /api/v1/jurisdictions/resolve-line` (or `JurisdictionRegistryClient::resolveLine()`).
2. **Pure Persistence Eloquent Models**: The `Road` and `Property` Eloquent models remain pure database mapping layers. They do NOT contain client-calling accessors (e.g. no `$road->getPrimaryJurisdictionDto()`). Cross-domain resolution is handled explicitly by application services (e.g. `RoadRegistryContextService`).
3. **The Terminal Jurisdiction Principle**: "Block" is not a special domain, model, table, or runtime code path. It exists only as a dynamically configured `jurisdiction_types` row with `is_terminal = true`. Code checks ONLY `is_terminal = true`, never string literals.
4. **Road-Owned Association Persistence**: The `road_jurisdiction` table is Road-owned cache and audit history. It holds `road_id`, `jurisdiction_public_id`, and snapshot/audit attributes with ZERO Registry table foreign keys or Eloquent relations.
5. **Strict Offline & Mutation Policy**: Snapshots support read-only display and offline view. Mutations (registration, jurisdiction assignment, geometry updates) strictly require live Registry validation. Disconnected mutations are rejected.

---

## 2. Registry-Owned Spatial API: `POST /api/v1/jurisdictions/resolve-line`

The Jurisdiction Registry provides the canonical line-traversal endpoint for any consumer (Road module, utility pipelines, bus routes, external GIS):

### 2.1 API Contract & Abuse Controls
- **Endpoint**: `POST /api/v1/jurisdictions/resolve-line`
- **Required Scopes**: `jurisdictions:resolve` + `boundaries:read`
- **Format**: **GeoJSON LineString ONLY** in v1. Raw WKT is prohibited on the public consumer interface to prevent SQL/WKT injection and enforce OGC standard adherence.
- **Abuse Guards & Limits**:
  - `max_vertices`: Maximum 500 coordinates per request.
  - `max_payload_size`: 256 KB request body limit.
  - `coordinate_validation`: Strict 2D `[lng, lat]` coordinates with numeric ranges ($lng \in [-180, 180]$, $lat \in [-90, 90]$). Rejects 3D/Z/M dimensions.
  - `geographic_extent_limit`: Centerline length capped at 500 km to prevent nation-scale denial-of-service queries.
  - `max_results`: Returns at most 100 traversed jurisdictions; returns `truncated: true` and warning if exceeded.
  - `rate_limiting`: Dedicated spatial rate limit (e.g. 30 requests/minute per client token).
  - `audit_correlation`: Logs `correlation_id`, client IP, user ID, vertex count, and execution duration for administrative workflows.

#### Request Payload
```json
{
  "geometry": {
    "type": "LineString",
    "coordinates": [
      [38.7578, 9.0192],
      [38.7500, 9.0300],
      [38.7400, 9.0400]
    ]
  },
  "as_of": "2026-09-28T00:00:00Z",
  "minimum_traversal_meters": 5.0
}
```

#### Response Payload
```json
{
  "geometry_valid": true,
  "as_of": "2026-09-28T00:00:00Z",
  "road_length_meters": 2210.18,
  "jurisdictions": [
    {
      "jurisdiction_public_id": "019234a5-9f12-78bc-a123-456789abcdef",
      "name": "Bole Sub-City",
      "type_code": "sub_city",
      "level": 4,
      "full_path": "Addis Ababa / Bole Sub-City",
      "registry_revision": 12,
      "sequence": 1,
      "spatial_classification": "traverses_interior",
      "traversed_length_meters": 1340.50
    },
    {
      "jurisdiction_public_id": "019234a6-1234-78bc-b234-567890abcdef",
      "name": "Kirkos Sub-City",
      "type_code": "sub_city",
      "level": 4,
      "full_path": "Addis Ababa / Kirkos Sub-City",
      "registry_revision": 8,
      "sequence": 2,
      "spatial_classification": "traverses_interior",
      "traversed_length_meters": 869.68
    }
  ],
  "warnings": []
}
```

---

## 3. Four-Stage Phased Schema Migrations

Schema mutations are divided into **four separate, testable migrations**:

```
┌───────────────────────────────────────┐
│ Migration A: Pure Road Snapshot/Audit │
└──────────────────┬────────────────────┘
                   ▼
┌───────────────────────────────────────┐
│ Migration B: Property Decoupling      │
│ & property_jurisdiction_sequences     │
└──────────────────┬────────────────────┘
                   ▼
┌───────────────────────────────────────┐
│ Migration C: Drop Road Registry FKs   │
└──────────────────┬────────────────────┘
                   ▼
┌───────────────────────────────────────┐
│ Migration D: Drop Block Tables/Pivots │
└───────────────────────────────────────┘
```

### Migration A: Add Pure Road Snapshot & Audit Fields
*File: `database/migrations/2026_09_29_000001_add_pure_road_registry_fields.php`*
- `roads` table additions:
  - `jurisdiction_snapshot`: `json` (nullable) — Immutable snapshot `{ public_id, name, code, level, type, full_path, revision }`.
  - `jurisdiction_revision`: `unsignedInteger` (nullable) — Registry revision at assignment.
- `road_jurisdiction` table additions (Road-owned cache & audit):
  - `assignment_source`: `string(40)` (default: `'auto_detected'`) — `auto_detected`, `admin_confirmed`, `boundary_following_review`.
  - `spatial_classification`: `string(40)` (default: `'traverses_interior'`) — `traverses_interior`, `boundary_following`.
  - `traversed_length_meters`: `decimal(10, 2)` (default: 0.00).
  - `detected_at`: `timestamp` (nullable).
  - `registry_revision`: `unsignedInteger` (nullable).
  - `archived_at`: `timestamp` (nullable) — Non-destructive historical preservation flag for associations removed during geometry re-computation.

### Migration B: Remove Property Block Dependency & Add Sequence Table
*File: `database/migrations/2026_09_29_000002_decouple_properties_from_blocks.php`*
- Create table `property_jurisdiction_sequences`:
  ```sql
  CREATE TABLE property_jurisdiction_sequences (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      jurisdiction_public_id CHAR(36) NOT NULL UNIQUE,
      next_sequence_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
      created_at TIMESTAMP NULL,
      updated_at TIMESTAMP NULL
  );
  ```
- `properties` table additions:
  - `property_sequence_number`: `unsignedInteger` (nullable).
  - `full_code_at_registration`: `string(60)` (nullable, indexed).
- `properties` table removals:
  - Drop foreign key `properties_block_id_foreign`.
  - Drop column `block_id`.
- Uniqueness Constraint:
  - Add composite unique index: `UNIQUE(jurisdiction_public_id, property_sequence_number)`.
- `addresses` table update:
  - Drop column `block_id`.
  - Add `jurisdiction_public_id`: `char(36)` (nullable, indexed).

### Migration C: Remove Road Direct Registry Integer FKs
*File: `database/migrations/2026_09_29_000003_drop_road_direct_registry_foreign_keys.php`*
- `roads` table:
  - Drop foreign key `roads_jurisdiction_id_foreign`.
  - Drop column `jurisdiction_id`.
- `road_jurisdiction` table:
  - Drop foreign key `road_jurisdiction_jurisdiction_id_foreign`.
  - Drop unique index `road_jurisdiction_road_id_jurisdiction_id_unique`.
  - Drop column `jurisdiction_id`.
  - Add unique index: `UNIQUE(road_id, jurisdiction_public_id)`.

### Migration D: Drop Legacy Block Tables & Pivots (After Code Removal)
*File: `database/migrations/2026_09_29_000004_drop_legacy_block_tables.php`*
- Drop table `block_road`.
- Drop table `blocks`.
- Executed ONLY after all backend and frontend runtime references have been deleted and verified.

---

## 4. Concurrency-Safe Property Sequence Generation

### 4.1 Sequence Allocation Pipeline
To guarantee concurrency safety under high load across multiple workers/nodes without race conditions on first registration:

```php
namespace App\Services;

use App\Models\PropertyJurisdictionSequence;
use Illuminate\Support\Facades\DB;

class PropertySequenceAllocator
{
    /**
     * Atomically allocate the next sequential property number for a terminal jurisdiction.
     */
    public function allocate(string $jurisdictionPublicId): int
    {
        return DB::transaction(function () use ($jurisdictionPublicId) {
            // 1. Ensure sequence record exists (handling unique race condition)
            DB::statement("
                INSERT INTO property_jurisdiction_sequences (jurisdiction_public_id, next_sequence_number, created_at, updated_at)
                VALUES (?, 1, NOW(), NOW())
                ON DUPLICATE KEY UPDATE updated_at = NOW()
            ", [$jurisdictionPublicId]);

            // 2. Select with row-level lock
            $row = DB::selectOne("
                SELECT next_sequence_number
                FROM property_jurisdiction_sequences
                WHERE jurisdiction_public_id = ?
                FOR UPDATE
            ", [$jurisdictionPublicId]);

            $allocated = (int) $row->next_sequence_number;

            // 3. Increment for next allocation
            DB::update("
                UPDATE property_jurisdiction_sequences
                SET next_sequence_number = next_sequence_number + 1,
                    updated_at = NOW()
                WHERE jurisdiction_public_id = ?
            ", [$jurisdictionPublicId]);

            return $allocated;
        });
    }
}
```

- Enforces final mathematical uniqueness via:
  $$\text{UNIQUE}(\text{jurisdiction\_public\_id}, \text{property\_sequence\_number})$$
- Formats display code: `{$dto->fullPathCode}-{$formattedSeq}` (e.g. `ET-OR-SH-GL-W01-KB02-000042`), stored permanently in `full_code_at_registration` and `full_code`.

---

## 5. Client Architecture: `InProcessJurisdictionRegistryClient`

### 5.1 Naming and Monolith Boundary
- Interface: `App\Contracts\Jurisdiction\JurisdictionRegistryClient`
- Monolith Implementation: `App\Services\Jurisdiction\InProcessJurisdictionRegistryClient`
  *(Renamed from `DatabaseJurisdictionRegistryClient` to reflect in-process module dispatch rather than raw direct database coupling)*.
- Future Microservice Implementation: `App\Services\Jurisdiction\HttpJurisdictionRegistryClient`
- Consumer domains (`Road`, `Property`) inject strictly the interface:
  ```php
  public function __construct(
      protected JurisdictionRegistryClient $registryClient
  ) {}
  ```
- Road and Property modules NEVER know whether the client is in-process or over HTTP.

### 5.2 Extractability Verification via `FakeJurisdictionRegistryClient`
- Test fixture: `tests/Support/FakeJurisdictionRegistryClient.php` implementing `JurisdictionRegistryClient`.
- Implements `resolveLine()` using in-memory mock responses.
- `RoadExtractabilityTest` and `PropertyExtractabilityTest` bind the fake client in the service container.
- Verifies that zero SQL queries hit Registry tables (`jurisdictions`, `jurisdiction_geometry`, `jurisdiction_boundary_versions`) from consumer domain operations.

---

## 6. Fortified Safe Development Reset Command

### Command: `php artisan jsrp:reset-clean-domains`

```bash
php artisan jsrp:reset-clean-domains --force-local-reset --confirm-database=houseing
```

### Safety Barriers Implemented
```php
namespace App\Console\Commands;

use Illuminate\Console\Command;

class ResetCleanDomainsCommand extends Command
{
    protected $signature = 'jsrp:reset-clean-domains
                            {--force-local-reset : Explicit confirmation flag required for local reset}
                            {--confirm-database= : Exact name of configured database to confirm destruction}';

    protected $description = 'Safely reset and reseed local development database to the clean domain model';

    public function handle(): int
    {
        $env = config('app.env');
        $dbName = config('database.connections.' . config('database.default') . '.database');
        $dbHost = config('database.connections.' . config('database.default') . '.host');

        // Hard barrier 1: Must be local or testing environment
        if (! in_array($env, ['local', 'testing'], true)) {
            $this->error("CRITICAL: jsrp:reset-clean-domains cannot run in environment '{$env}'!");
            return 1;
        }

        // Hard barrier 2: Must be localhost, 127.0.0.1, ::1, or allowlisted test host
        $allowedHosts = ['localhost', '127.0.0.1', '::1', 'mysql', 'mariadb'];
        if (! in_array(strtolower($dbHost), $allowedHosts, true)) {
            $this->error("CRITICAL: Database host '{$dbHost}' is not a local development host. Aborting!");
            return 1;
        }

        // Hard barrier 3: Reject suspicious production keywords in database name
        $suspiciousKeywords = ['prod', 'production', 'live', 'stage', 'staging'];
        foreach ($suspiciousKeywords as $keyword) {
            if (str_contains(strtolower($dbName), $keyword)) {
                $this->error("CRITICAL: Database name '{$dbName}' contains suspicious keyword '{$keyword}'. Aborting!");
                return 1;
            }
        }

        // Hard barrier 4: Explicit flag required
        if (! $this->option('force-local-reset')) {
            $this->error('Aborted. You must pass --force-local-reset to confirm destructive local reset.');
            return 1;
        }

        // Hard barrier 5: Typed exact database name confirmation
        if ($this->option('confirm-database') !== $dbName) {
            $this->error("Aborted. --confirm-database value does not match configured database '{$dbName}'.");
            return 1;
        }

        $this->warn("=== JSRP SAFE LOCAL RESET ===");
        $this->line("Environment: {$env}");
        $this->line("Host:        {$dbHost}");
        $this->line("Database:    {$dbName}");
        $this->line("Connection:  " . config('database.default'));

        $this->info("Running migrations fresh...");
        $this->call('migrate:fresh', ['--force' => true]);

        $this->info("Seeding pure clean domain data...");
        $this->call('db:seed', ['--class' => 'CleanDomainSeeder', '--force' => true]);

        $this->info("Clean domain reset complete!");
        return 0;
    }
}
```

---

## 7. Implementation Sequence & Checkpoints

```mermaid
graph TD
    A[Phase 3C.0.1: Registry API resolve-line Endpoint] --> B[Phase 3C.0.2: Concurrency Sequence & Property Refactor]
    B --> C[Phase 3C.0.3: Backend Road & Block Code Decoupling]
    C --> D[Phase 3C.0.4: Frontend Code Purge]
    D --> E[Phase 3C.0.5: Split Migrations A, B, C, D]
    E --> F[Phase 3C.0.6: Fortified Reset Command & Seeder]
    F --> G[Phase 3C.0.7: Extractability & Regression Tests]
    G --> H[Phase 3C.1: Road Domain Implementation]
```

### Execution Steps
1. **Step 3C.0.1 (Registry Line-Resolution API)**:
   - Implement `POST /api/v1/jurisdictions/resolve-line` in `JurisdictionApiController` (GeoJSON only, rate-limited, vertex/extent validation).
   - Implement `resolveLine()` on `JurisdictionRegistryClient` and `InProcessJurisdictionRegistryClient`.
   - Feature tests verifying line resolution, spatial classifications, Haversine length, and abuse rejection.
2. **Step 3C.0.2 (Concurrency-Safe Property Sequence & Decoupling)**:
   - Implement `PropertySequenceAllocator` with `property_jurisdiction_sequences` table.
   - Refactor `PropertyCodeService` to consume `JurisdictionDto` and allocated sequence.
   - Refactor `Property.php`, `StorePropertyRequest.php`, `UpdatePropertyRequest.php` (drop `block_id`, require `jurisdiction_public_id`).
3. **Step 3C.0.3 (Backend Road & Block Code Decoupling)**:
   - Implement `RoadRegistryContextService` (assembler service).
   - Refactor `RoadController.php`, `StoreRoadRequest.php`, `UpdateRoadRequest.php` to use `resolveLine()` via client.
   - Delete `Block.php`, `BlockObserver.php`, `BlockCodeService.php`, `BlockController.php`, `BlockResource.php`, `StoreBlockRequest.php`, `UpdateBlockRequest.php`.
   - Clean Block routes from `routes/api.php` and remove `BlockObserver` from `AppServiceProvider.php`.
   - Update `Address.php` and `SystemScope.php`.
4. **Step 3C.0.4 (Frontend Code Purge)**:
   - Delete Block API clients, hooks, pages, panels, and drawer components.
   - Update `PropertyFormPage.tsx` to select dynamic terminal jurisdiction.
   - Update `RoadFormPage.tsx` and `RoadDetailPage.tsx` to remove Block tabs.
5. **Step 3C.0.5 (Four Split Migrations)**:
   - Apply Migration A (Road snapshot & audit fields).
   - Apply Migration B (Property decoupling, sequences table, durable index).
   - Apply Migration C (Drop Road FKs).
   - Apply Migration D (Drop `block_road` and `blocks` tables).
6. **Step 3C.0.6 (Fortified Reset & Seeding)**:
   - Implement `jsrp:reset-clean-domains` command with 5 safety barriers.
   - Create `CleanDomainSeeder` with dynamic terminal jurisdiction types.
   - Execute `php artisan jsrp:reset-clean-domains --force-local-reset --confirm-database=houseing`.
7. **Step 3C.0.7 (Extractability & Verification Gate)**:
   - Run `RoadExtractabilityTest` and `PropertyExtractabilityTest` with `FakeJurisdictionRegistryClient`.
   - Verify zero SQL queries to Registry tables from consumer modules.

---

## 8. Final Approval Sign-off Gate

| Requirement | Proposed State | Verification Method |
| :--- | :---: | :--- |
| Registry owns spatial line detection | `POST /api/v1/jurisdictions/resolve-line` | GeoJSON only, vertex/length abuse limits, dedicated rate limit |
| Concurrency-safe sequence generation | `property_jurisdiction_sequences` table | Row-locked transaction, concurrent allocation tests |
| Clean client naming | `InProcessJurisdictionRegistryClient` | Zero direct `Database*` naming, interface-driven injection |
| Road-owned persistence | `road_jurisdiction` table | Cache/history only; zero Registry FKs |
| Strict offline policy | Read-only display fallback only | Mutations strictly require live Registry validation |
| Fortified reset safety | 5 barriers (env, host, keyword, flag, typed DB name) | Rejects non-local hosts and suspicious DB names |
| Status | **APPROVED — EXECUTING PHASE 3C.0** | Proceeding to implementation |
