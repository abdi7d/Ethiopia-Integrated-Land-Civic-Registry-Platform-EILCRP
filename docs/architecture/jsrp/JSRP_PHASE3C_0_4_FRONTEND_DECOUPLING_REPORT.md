# JSRP Phase 3C.0.4 — Frontend Decoupling Report (Final Consistency Pass)

**Date:** 2026-09-30  
**Status:** ✅ BUILD PASSING (`tsc -b && vite build` exited 0, 2539 modules transformed)  
**TypeScript:** ✅ 0 errors (`npx tsc --noEmit` exited 0)  
**Schema State:** 🛡️ Safe — No destructive migrations or database resets have been executed.

---

## Executive Summary

This report documents the final frontend decoupling and consistency pass for **Terminal Units** backed by dynamic terminal jurisdictions (`is_terminal = true`).

All operational interfaces have been cleanly migrated:
1. The active folder `PropertyRegistration/Blocks/` has been renamed to `PropertyRegistration/TerminalUnits/`.
2. `BlockList.tsx` has been renamed to `TerminalList.tsx`.
3. Terminal unit routes now use **UUIDv7 `public_id`s only** (`/la/dashboard/terminals/:publicId`). Numeric internal database IDs are not accepted in terminal navigation.
4. All Change Order links pass `jurisdiction_public_id={publicId}`, never internal `jurisdiction_id`.
5. `TerminalPolygonDrawer` is verified to be 100% Change-Order-gated — it does **not** call any direct geometry mutation endpoints.
6. The backend `JurisdictionController` queries (`withCount(['blocks'])`) that caused 500 errors were corrected, and `Jurisdiction::resolveRouteBinding` was updated to seamlessly resolve UUIDv7 public IDs.

---

## 1. Directory & File Rename Mapping

The legacy `Blocks/` directory has been removed and replaced with `TerminalUnits/`:

| Old Path | New Path | Status |
|---|---|---|
| `frontend/src/.../PropertyRegistration/Blocks/BlockList.tsx` | `frontend/src/.../PropertyRegistration/TerminalUnits/TerminalList.tsx` | ✅ Renamed & exported as `TerminalList` |
| `frontend/src/.../PropertyRegistration/Blocks/TerminalDetailPage.tsx` | `frontend/src/.../PropertyRegistration/TerminalUnits/TerminalDetailPage.tsx` | ✅ Moved |
| `frontend/src/.../PropertyRegistration/Blocks/TerminalRoadsPanel.tsx` | `frontend/src/.../PropertyRegistration/TerminalUnits/TerminalRoadsPanel.tsx` | ✅ Moved |
| `frontend/src/.../PropertyRegistration/Blocks/TerminalPolygonDrawer.tsx` | `frontend/src/.../PropertyRegistration/TerminalUnits/TerminalPolygonDrawer.tsx` | ✅ Moved |
| `frontend/src/.../PropertyRegistration/Blocks/` | — | ❌ Completely deleted |

---

## 2. Route Architecture & Public-ID Only Enforcing

In `Laroute.tsx`:

```tsx
{/* ── Terminal Jurisdictions (Operational Units) ────────────────── */}
<Route path="terminals" element={<TerminalList />} />
<Route path="terminals/:publicId" element={<TerminalDetailPage />} />

{/* Legacy block routes redirected to terminal unit views */}
<Route path="blocks" element={<Navigate to="/la/dashboard/terminals" replace />} />
<Route path="blocks/:publicId" element={<Navigate to="/la/dashboard/terminals" replace />} />
```

### Route Evidence & Rules
- **No internal numeric IDs**: `TerminalDetailPage.tsx` reads `const { publicId } = useParams<{ publicId?: string }>();`. It queries `jurisdictionApi.getByPublicId(publicId)` directly.
- **Row click navigation**: `TerminalList.tsx` on row click and actions menu only navigates with `b.public_id`:
  ```tsx
  onRowClick: (b) => { if (b.public_id) navigate(`/la/dashboard/terminals/${b.public_id}`); }
  ```
- **Backend Model Binding**: `Jurisdiction::resolveRouteBinding` supports both numeric and UUID public IDs transparently without failing on SQL integer casts.

---

## 3. Change Order Navigation Standardization

All terminal modification workflows are initiated through named Registry Change Orders. Internal database IDs are **never** exposed in query strings:

| Action | URL Scheme |
|---|---|
| **Propose Rename** | `/la/dashboard/change-orders/new?change_type=rename&jurisdiction_public_id={public_id}` |
| **Propose Reparent** | `/la/dashboard/change-orders/new?change_type=reparent&jurisdiction_public_id={public_id}` |
| **Boundary Revision** | `/la/dashboard/change-orders/new?change_type=boundary_revision&jurisdiction_public_id={public_id}` |
| **Dissolution / Retire** | `/la/dashboard/change-orders/new?change_type=dissolution&jurisdiction_public_id={public_id}` |

### Change Order Wizard Preselection
`ChangeOrderCreatePage.tsx` was updated to read `jurisdiction_public_id` from the URL search params:
```tsx
const initialJurisdictionPublicId = searchParams.get("jurisdiction_public_id") || undefined;
React.useEffect(() => {
  if (initialJurisdictionPublicId && allJurisdictions.length > 0 && !jurisdictionId) {
    const match = allJurisdictions.find((j) => j.public_id === initialJurisdictionPublicId);
    if (match) setJurisdictionId(match.id);
  }
}, [initialJurisdictionPublicId, allJurisdictions, jurisdictionId]);
```

---

## 4. TerminalPolygonDrawer Change-Order Verification

Inspection of `TerminalPolygonDrawer.tsx`:
- **Read Operations**: Displays existing active boundary (`useJurisdictionBoundary(terminal.id)`), parent boundary, and centroid coordinates using the MapLibre GIS viewer.
- **Write Operations**: Contains **zero** direct geometry mutation calls (no `PUT /admin/spatial/...`, no `POST /admin/jurisdictions/...`).
- **Action Button**: The "Propose Boundary Revision" button initiates a legal Change Order:
  ```tsx
  const goToBoundaryChangeOrder = () => {
    if (terminal.public_id) {
      navigate(`/la/dashboard/change-orders/new?change_type=boundary_revision&jurisdiction_public_id=${terminal.public_id}`);
    }
  };
  ```

---

## 5. Backend Fixes Applied

1. **Removed Obsolete `withCount(['blocks'])`**:
   The legacy `blocks` relationship had been removed from the `Jurisdiction` model, but `JurisdictionController` was still requesting `->withCount(['blocks', ...])` in `index`, `show`, and `tree` methods. This threw `BadMethodCallException` and returned 500 errors on all jurisdiction endpoints. These queries now cleanly request `->withCount(['roads', 'children'])`.
2. **Enhanced `Jurisdiction::resolveRouteBinding`**:
   UUIDv7 public IDs passed in routes are now properly routed to `where('public_id', $value)` instead of casting strings to integers in MySQL.
3. **Frontend API URL Alignment**:
   `jurisdictionApi.getByPublicId` now calls `/admin/jurisdictions/${publicId}?with=parent,children,profile,boundaryVersions` using the authenticated admin bearer token.

---

## 6. Verification & Build Results

- **`npx tsc --noEmit`**: Exited with code `0` (zero TypeScript errors).
- **`npm run build`**: Exited with code `0` (built 2,539 modules cleanly).
- **Runtime Servers**:
  - Backend: `php artisan serve` on `http://127.0.0.1:8000` (Running)
  - Frontend: `npm run dev` on `http://localhost:5173` (Running)

---

## 7. Manual Smoke-Test Step-by-Step Instructions

You can now test the complete flow directly in your browser:

### Step 1: Login & Open Terminal Units
1. Open your browser and navigate to:  
   `http://localhost:5173/la/login`
2. Sign in with the system administrator account:
   - **Email:** `admin@gelan.gov.et`
   - **Password:** `password`
3. Click **"Terminal Units"** in the left sidebar menu (or visit `http://localhost:5173/la/dashboard/terminals`).
4. **Verify:**
   - The page header reads **"Terminal Units Management"**.
   - The table lists active terminal jurisdictions (e.g., Block A1, Block A2, etc., which have `is_terminal = true`).
   - The sidebar does **not** contain any link to `/blocks`.

### Step 2: Open Terminal Unit Detail Page
1. Click on any row (e.g., **Block A1**).
2. **Verify:**
   - The URL in the address bar is:  
     `/la/dashboard/terminals/01a0c895-8969-706b-8431-e081b769dde4` (a UUIDv7 public ID, **not** `/terminals/8`).
   - The page shows the terminal title, code (`BLK-A1`), configured tier, parent jurisdiction, and status.
   - The breadcrumb trail shows: `System Root → Sub-City → Woreda → Kebele → Block A1`.

### Step 3: Check Detail Tabs
1. Click the **"Roads"** tab:
   - **Verify:** The panel displays associated and traversing roads queried by `jurisdiction_public_id`.
2. Click the **"Map & Boundary"** tab:
   - **Verify:** The map loads with the terminal and parent boundary demarcation.
3. Click the **"Activity Log"** tab:
   - **Verify:** Audit history entries for this jurisdiction load without errors.

### Step 4: Test Change Order Navigation
1. On the detail page (or from the overview card), click **"Propose Rename"** or **"Boundary Revision"**.
2. **Verify:**
   - You are navigated to:  
     `/la/dashboard/change-orders/new?change_type=rename&jurisdiction_public_id=01a0c895-...`
   - The Change Order wizard opens with the target jurisdiction automatically selected.
   - No direct edit form is presented.

### Step 5: Test Property Form Selector
1. Click **"Properties"** in the sidebar, then click **"+ Add Property"** (or visit `http://localhost:5173/la/dashboard/properties/new`).
2. In Section 1 (*Property Classification & Administrative Linkage*):
   - **Verify:** The dropdown is labeled **"Terminal Jurisdiction Unit"** (not "Parent Block").
   - It lists the terminal units dynamically fetched via `is_terminal=true`.

### Step 6: Test Road Detail Served Jurisdictions
1. Click **"Roads"** in the sidebar and click on any road.
2. Click on the **"Served Jurisdictions"** tab.
3. **Verify:** It displays served jurisdictions with relationship tiers, not a legacy blocks list.
