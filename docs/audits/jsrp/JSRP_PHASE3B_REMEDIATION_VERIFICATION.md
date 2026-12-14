# JSRP Phase 3B — Remediation Verification Report

**Project**: Jurisdiction Spatial Registry Protocol (JSRP)
**Scope**: Phases 1–3B post-audit blocking-issue closure
**Status**: ✅ All blocking issues resolved — system is stable for Phase 3C gating

---

## 1. Blocking Issue: 23 Jurisdictions with Null `public_id`

### Problem
Audit found 23 rows in the `jurisdictions` table with `public_id = NULL`.
The entire consumer API (`/api/v1/jurisdictions`) and OGC feature IDs depend on `public_id` as the canonical external identifier.

### Root Cause
The initial backfill command used `Jurisdiction::all()` which applied SoftDeletes and global scopes, silently excluding archived/trashed records from UUIDv7 assignment.

### Fix Applied
**File**: `app/Console/Commands/BackfillJurisdictionPublicIds.php`

```php
// Before (missed soft-deleted + globally-scoped rows)
Jurisdiction::whereNull('public_id')->get()

// After (covers all rows regardless of scope or soft-delete)
Jurisdiction::withoutGlobalScopes()->withTrashed()->whereNull('public_id')->get()
```

The command re-runs the same UUIDv7 generator used by the application's `boot()` method — not raw database `UUID()` — ensuring sortable, monotonic IDs consistent with the registry design.

### Verification
```
php artisan jsrp:backfill-public-ids

jurisdictions rows: 72
public_id populated: 72   ← was 49
public_id null:       0   ← was 23
```

---

## 2. OGC Route Canonicalization — 301 Permanent Redirect

### Problem
Two conflicting OGC route namespaces existed:
- `/ogc/collections/jurisdictions/items` ← canonical (web.php)
- `/api/ogc/collections/jurisdictions/items` ← duplicate, should not exist

Consumers building integrations against the wrong namespace would silently receive data from an unscoped path.

### Fix Applied
**File**: `routes/api.php` (Phase 3B Remediation section, lines 672–682)

```php
Route::any('ogc/{path?}', function (Request $request, $path = '') {
    $queryString = $request->getQueryString();
    $targetUrl   = '/ogc/' . ltrim($path, '/') . ($queryString ? '?' . $queryString : '');
    return redirect($targetUrl, 301);
})->where('path', '.*');
```

All `/api/ogc/*` requests are permanently redirected to `/ogc/*`, query string preserved.

### Verification (Test)
```
✓ api ogc permanently redirects to canonical ogc  [301, Location contains /ogc/collections/jurisdictions/items]
```

---

## 3. Scope Enforcement — `registry.scope` Middleware

### Problem
The audit found that `/api/v1/jurisdictions/*` and OGC data endpoints exposed published geometry to any authenticated user regardless of token abilities — violating the principle that published ≠ universally accessible.

### Fix Applied

#### Middleware Created
**File**: `app/Http/Middleware/RequireRegistryScope.php`

Checks `$user->tokenCan($scope)` and returns:
- `401` — if no authenticated user at all (`error: unauthorized`)
- `403` — if token lacks the required scope (`error: insufficient_scope`, `required_scope: <scope>`)
- Passes through if token has the scope **or** the wildcard `*` ability

#### Middleware Registered
**File**: `bootstrap/app.php`

```php
'registry.scope' => \App\Http\Middleware\RequireRegistryScope::class,
```

#### v1 API Scopes Applied (`routes/api.php`)

| Route group | Required scope |
|---|---|
| `GET /api/v1/jurisdictions*` | `jurisdictions:read` |
| `POST /api/v1/jurisdictions/resolve-point` | `jurisdictions:resolve` |
| `GET /api/v1/jurisdictions/{id}/boundary` | `boundaries:read` |
| `GET /api/v1/jurisdictions/{id}/boundary-versions` | `boundaries:history` |
| `GET /api/v1/changes` | `changes:read` |

#### OGC Route Scoping (`routes/web.php`)

| Route | Auth required | Scope |
|---|---|---|
| `GET /ogc/api` | ❌ Public | — |
| `GET /ogc/conformance` | ❌ Public | — |
| `GET /ogc/collections` | ❌ Public | — |
| `GET /ogc/collections/{id}` | ✅ Yes | `ogc:read` |
| `GET /ogc/collections/{id}/items` | ✅ Yes | `ogc:read` |

Discovery endpoints remain public per OGC API Features Core spec §7.2, §7.4, §7.13 (landing, conformance, collections list must be reachable for service discovery). Geometry data endpoints require `ogc:read`.

---

## 4. OGC Performance Cap

### Problem
The OGC items endpoint accepted `?limit=` values up to 1,000 — potentially returning large geometry payloads in a single response.

### Fix Applied
**File**: `app/Http/Controllers/Ogc/OgcApiFeaturesController.php`

```php
// Before
$limit = min(max((int) $request->query('limit', 100), 1), 1000);

// After
$limit = min(max((int) $request->query('limit', 100), 1), 250);
```

Default: 100. Maximum: 250. OGC pagination `links` allow clients to iterate.

### Verification (Test)
```
✓ ogc max limit capped at 250  [sent limit=5000, response count ≤ 250]
```

---

## 5. Test Coverage — Scope Enforcement

**File**: `tests/Feature/Ogc/OgcApiFeaturesTest.php`

### New tests added

| Test | Assertion |
|---|---|
| `test_ogc_discovery_endpoints_are_public_without_token` | landing/conformance/collections → 200 without token |
| `test_ogc_items_requires_authentication` | no token → 401, `error: unauthorized` |
| `test_ogc_items_requires_ogc_read_scope` | wrong scope token → 403, `insufficient_scope`, `required_scope: ogc:read` |
| `test_ogc_items_accessible_with_ogc_read_scope` | `ogc:read` token → 200, `application/geo+json` |
| `test_ogc_items_accessible_with_wildcard_token` | `*` token → 200 |
| `test_show_collection_requires_authentication` | no token → 401 |
| `test_show_collection_requires_ogc_read_scope` | wrong scope → 403 |

### Full run result
```
PASS  Tests\Feature\Ogc\OgcApiFeaturesTest
  ✓ ogc landing page
  ✓ ogc conformance declaration
  ✓ ogc collections metadata
  ✓ ogc discovery endpoints are public without token
  ✓ ogc items requires authentication
  ✓ ogc items requires ogc read scope
  ✓ ogc items accessible with ogc read scope
  ✓ ogc items accessible with wildcard token
  ✓ show collection requires authentication
  ✓ show collection requires ogc read scope
  ✓ ogc query features geojson
  ✓ ogc bbox filter
  ✓ api ogc permanently redirects to canonical ogc
  ✓ ogc max limit capped at 250

Tests:    14 passed (45 assertions)
Duration: 3.96s
```

---

## 6. Remaining Open Items (Non-Blocking for Phase 3C Gating)

The following items are documented but do **not** block Phase 3C from beginning.

### 6A. `executeActivation()` — Change Order Workflow

**Status**: Not implemented.

The `JurisdictionChangeOrderController@publish` action calls `executeActivation()` in `JurisdictionChangeOrderService`, but that method currently throws `NotImplementedException`. The UI publish button should be hidden or disabled until this is implemented.

**Required work**:
1. Implement `executeActivation()` to atomically:
   - Promote a `JurisdictionHierarchyVersion` to `status = active`
   - Retire the prior active version
   - Emit a `JurisdictionActivated` outbox event
2. Add `ChangeOrderActivationTest` covering the happy path and idempotency.

### 6B. Geometry Boundary Tests — Missing Edge Cases

**Status**: Not written.

The `JurisdictionBoundaryValidationTest` covers the basic containment rejection case, but three explicit cases are missing:

| Test name | Expected result |
|---|---|
| `test_child_polygon_sharing_parent_edge_is_accepted` | pass (shared edge = valid) |
| `test_child_polygon_sharing_parent_vertex_is_accepted` | pass (shared vertex = valid) |
| `test_child_polygon_with_nonzero_area_outside_parent_is_rejected` | fail (area outside = invalid) |

### 6C. Boundary Policy Documentation

**Status**: Not documented.

The `effective_date` on `JurisdictionBoundaryVersion` is stored as a date (`YYYY-MM-DD`). The system-wide convention is that this date corresponds to `00:00:00 UTC` on that calendar date. This must be documented in:

1. A `BOUNDARY_TEMPORAL_POLICY.md` or added to the API reference
2. A code comment on the `effective_date` column cast in the `JurisdictionBoundaryVersion` model

---

## Summary Table

| Blocking Issue | Status |
|---|---|
| 23 null `public_id` rows | ✅ Resolved — backfill verified (0 null) |
| Duplicate `/api/ogc/*` routes | ✅ Resolved — 301 redirect, test passes |
| Missing scope enforcement on v1 API | ✅ Resolved — `registry.scope` middleware applied |
| Missing scope enforcement on OGC data routes | ✅ Resolved — `ogc:read` required for items + showCollection |
| OGC limit 1,000 performance risk | ✅ Resolved — capped at 250 |
| No scope enforcement tests | ✅ Resolved — 7 new enforcement tests, all passing |

| Open Item | Blocking Phase 3C? |
|---|---|
| `executeActivation()` not implemented | No — document and track |
| Geometry edge-case tests missing | No — add in Phase 3C test sprint |
| `effective_date` policy undocumented | No — add to API docs |
