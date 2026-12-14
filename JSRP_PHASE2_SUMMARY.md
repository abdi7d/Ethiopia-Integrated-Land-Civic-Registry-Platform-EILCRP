# JSRP Phase 2: Temporal Hierarchy, Lineage & Change Orders — Technical Summary

## 1. Overview & Architecture

Phase 2 introduces 100-year temporal governance and auditability into the National Jurisdiction & Spatial Reference Registry Platform (JSRP).

All administrative changes (renames, reclassifications, reparenting, merges, and splits) are now associated with atomic **Change Orders** and recorded in **Temporal Hierarchy Versions** and **Lineage Graphs**. The current snapshot columns (`parent_id`, `jurisdiction_type_id`, `name`, `code`, `full_path`, `full_path_code`) on the `jurisdictions` table act as fast materialized caches, while the temporal tables preserve the complete historical timeline.

---

## 2. Temporal Data Model

```
┌────────────────────────────────┐
│   JurisdictionChangeOrder      │
│   (CO-YYYY-NNNN)               │
│   Status: draft -> published   │
└──────────────┬─────────────────┘
               │ 1..*
               ├──► [JurisdictionHierarchyVersion] (effective_from, effective_to, name/path snapshots)
               ├──► [JurisdictionBoundaryVersion]  (boundary geometry revision linkage)
               └──► [JurisdictionLineage]          (predecessor -> successor merge/split graphs)
```

### New Tables & Migrations:
1. `jurisdiction_change_orders`:
   - `public_id` (UUIDv7), `order_number` (`CO-2026-0001`), `change_type`, `status` (`draft`, `pending_approval`, `approved`, `published`, `rejected`, `revoked`).
   - Legal reference number & document URL, proposed effective date, actual effective date, reason, metadata, created_by, approved_by, published_at.
2. `jurisdiction_hierarchy_versions`:
   - `public_id` (UUIDv7), `child_jurisdiction_id`, `parent_jurisdiction_id`, `jurisdiction_type_id`, `change_order_id`.
   - Snapshots: `name_snapshot`, `code_snapshot`, `full_path_snapshot`, `full_path_code_snapshot`.
   - Temporal range: `effective_from` (DATETIME), `effective_to` (DATETIME NULL), `is_active` (boolean), `revision` (integer).
3. `jurisdiction_lineage`:
   - `public_id` (UUIDv7), `predecessor_jurisdiction_id`, `successor_jurisdiction_id`, `relation_type` (`merge`, `split`, `transfer`, `annexation`).
   - `transferred_area_percentage`, `effective_date`, `legal_reference`, `notes`.

---

## 3. Services & Client SDK Integration

### A. `JurisdictionChangeOrderService`
Provides atomic database transaction workflows with optimistic locking:
- `createChangeOrder(array $data): JurisdictionChangeOrder`
- `executeRename(JurisdictionChangeOrder $order, Jurisdiction $jurisdiction, string $newName, ?string $newCode, ?Carbon $effectiveFrom): bool`
- `executeReclassify(JurisdictionChangeOrder $order, Jurisdiction $jurisdiction, JurisdictionType|int $newType, ?Carbon $effectiveFrom): bool`
- `executeReparent(JurisdictionChangeOrder $order, Jurisdiction $jurisdiction, ?Jurisdiction $newParent, ?Carbon $effectiveFrom): bool`
- `executeMerge(JurisdictionChangeOrder $order, array $predecessors, Jurisdiction $successor, ?float $areaPercentage, ?string $notes, ?Carbon $effectiveFrom): bool`
- `executeSplit(JurisdictionChangeOrder $order, Jurisdiction $predecessor, array $successors, array $areaPercentages, ?string $notes, ?Carbon $effectiveFrom): bool`
- `cascadePathUpdates(Jurisdiction $root): void`

### B. `JurisdictionRegistryClient` Interface Extensions
External consumer modules (Properties, Roads, Address Verification) can query historical points in time:
```php
// Retrieve ancestor path as of a specific date (e.g. 2024 before a municipal restructuring)
$ancestors = $registryClient->ancestorsAsOf($jurisdictionPublicId, '2024-01-01');

// Retrieve child jurisdictions active as of a specific date
$children = $registryClient->childrenAsOf($jurisdictionPublicId, '2024-01-01');

// Retrieve single historical snapshot DTO
$dto = $registryClient->hierarchyVersionAsOf($jurisdictionPublicId, '2024-01-01');

// Resolve retired / superseded jurisdictions to their successors via lineage
$resolution = $registryClient->resolveJurisdiction($retiredPublicId, asOf: '2024-01-01');
```

---

## 4. Test Verification Summary

- `JurisdictionTemporalHierarchyTest`: **5 / 5 Passed** (52 assertions)
  - `✓ change order lifecycle state machine`
  - `✓ rename jurisdiction creates hierarchy version and preserves temporal history`
  - `✓ reclassify jurisdiction type preserves temporal record`
  - `✓ reparenting jurisdiction cascades paths and tracks historical parentage`
  - `✓ merge predecessor jurisdictions into successor with lineage`
- `JurisdictionRegistryCoreTest`: **5 / 5 Passed** (31 assertions)
- `HouseRegistrationHierarchyTest`: **28 / 28 Passed** (82 assertions)
