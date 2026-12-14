# Enterprise Module: Beginner-Friendly End-to-End Guide

This guide explains how the Enterprise module works in this repository: what its records mean, how a request moves through the application, how access is limited, and how the module uses existing property, road, jurisdiction, map, user, audit, and notification features.

It describes the implementation as it exists today. It does not claim that sample records are real EEU data or that planned features are already implemented.

## 1. The short version

The module keeps two ideas separate:

1. **The enterprise is the registered legal organization.** It has legal and contact information, a registration jurisdiction, a verification lifecycle, and enterprise-level users.
2. **Organizational units describe how that enterprise operates.** An enterprise can have a head office, branches, departments, service centers, substations, depots, or other units. Units are not separate Enterprise records.

Land parcels and equipment are also different:

- A **Property** is an existing land record in the main property registry.
- An **Enterprise property association** records a relationship between the enterprise (or one of its units) and that existing parcel.
- An **Enterprise asset** is equipment, such as a transformer. Its location may refer to a jurisdiction, road, or property, but that does not make the equipment a land parcel or prove land ownership.

### A simple analogy

Think of an enterprise as a company in a government register:

- The **Enterprise record** is the company’s legal file.
- Its **organizational units** are the company’s offices and facilities on an organization chart.
- A **Jurisdiction** is the government area that contains or serves a location.
- A **Road** and a **Property** are existing records in their own registries, referenced rather than copied.
- An **Asset** is an item on the company’s equipment inventory.
- **Permissions** are keys: a user may have a key to the whole company or only to a branch and its descendants.

For example, EEU can be represented as one enterprise, with its verified organizational units below it and equipment linked to the unit responsible for that equipment. This is a generic model; it does not mean the database currently contains authoritative EEU branches or transformer locations.

## 2. What is in the module

### Main records and their relationships

```text
Enterprise
├── enterprise users and representatives
├── supporting documents and verification history
├── enterprise property associations
├── organizational units (a parent/child tree)
│   ├── unit users
│   ├── served jurisdictions
│   ├── property associations
│   └── equipment assets
├── enterprise notifications
└── audit history

Equipment asset ── belongs to ── Enterprise
       ├── optionally assigned to an organizational unit
       ├── references an existing Jurisdiction
       ├── may reference an existing Road
       └── may reference an existing Property
```

The diagram shows the usual relationships, not a rule that every optional link must be filled in.

| Record | What it means |
|---|---|
| `Enterprise` | One registered legal organization. Its `public_id` is a UUID; its human-readable system number is generated as `ENT-...`. |
| `EnterpriseUser` | An existing application user’s enterprise-level role and active/inactive membership. |
| `EnterpriseRepresentative` | A person or named representative of the enterprise. It can optionally link to the existing `Person` registry. |
| `EnterpriseDocument` | Metadata and review state for a supporting file. The storage path is not returned as ordinary model data. |
| `EnterpriseVerification` | A submission/review decision and its checklist, remarks, actors, and dates. Multiple submissions can be retained. |
| `EnterpriseOrganizationalUnit` | A branch, office, department, facility, or similar unit belonging to one enterprise. Units can have parent and child units. |
| `EnterpriseUnitUser` | An existing application user’s role and active/inactive membership in a particular unit. |
| `EnterprisePropertyAssociation` | A dated, typed relationship to an existing `Property`; `organizational_unit_id` is nullable for older or enterprise-wide relationships. |
| `EnterpriseAsset` | A separate equipment inventory record, such as a transformer or substation, with optional location references. |
| `EnterpriseNotification` | An enterprise-specific message for a user, including whether it has been read. |
| `AuditLog` | The application’s shared, immutable audit record. It can identify an Enterprise, unit, or asset as the affected model. |

Important database tables are created by the original Enterprise migration and the organizational-unit/asset migration. The latter adds a nullable unit link to property associations; it does not silently assign existing associations to a newly invented branch.

## 3. Application architecture

The module follows the application’s normal frontend/API/database pattern:

```text
User in the browser
    ↓ React Router page and permission gate
React page → enterprise API helper → authenticated HTTP request
    ↓
Laravel API route (Sanctum authentication)
    ↓
Controller validates input and asks EnterpriseAccess about authorization
    ↓
Eloquent models read/write the shared application database
    ↓
Controller returns the standard API response
    ├── React Query updates or refreshes the page
    ├── AuditLog records important actions
    └── Enterprise notifications are created for supported events
```

In beginner terms, the frontend is the counter where a user fills in a form; the API is the clerk that checks the request; `EnterpriseAccess` checks the user’s authorization; and the models and migrations define how the records are stored. Hiding a button at the counter is helpful, but it is not the security check—the Laravel endpoint must still enforce access.

### Main code locations

| Area | Responsibility |
|---|---|
| [api.php](../backend/routes/api.php) | Declares the authenticated `/api/admin/enterprises` endpoints. |
| [EnterpriseController.php](../backend/app/Http/Controllers/Admin/EnterpriseController.php) | Enterprise registration, profile, representatives, enterprise users, documents, verification, property links, dashboard, reports, activity, and notifications. |
| [EnterpriseOrganizationController.php](../backend/app/Http/Controllers/Admin/EnterpriseOrganizationController.php) | Organizational-unit tree, unit locations, served jurisdictions, unit users, roads, and unit property links. |
| [EnterpriseAssetController.php](../backend/app/Http/Controllers/Admin/EnterpriseAssetController.php) | Asset listing, creation, updates, location checks, and verification. |
| [EnterpriseAccess.php](../backend/app/Services/EnterpriseAccess.php) | Central role, enterprise, organizational-unit, and jurisdiction authorization rules. |
| [Enterprise.php](../backend/app/Models/Enterprise.php) and the other `Enterprise*.php` models | Eloquent fields and relationships to shared records. |
| [2026_12_07_000001_create_enterprise_module_tables.php](../backend/database/migrations/2026_12_07_000001_create_enterprise_module_tables.php) | Original enterprise, user, representative, document, verification, notification, and property-association tables. |
| [2026_12_08_000001_create_enterprise_organizational_units_and_assets.php](../backend/database/migrations/2026_12_08_000001_create_enterprise_organizational_units_and_assets.php) | Organizational units, unit-user and served-jurisdiction links, equipment assets, and the nullable unit link on property associations. |
| [enterprises.ts](../frontend/src/api/enterprises.ts) | TypeScript record types and the frontend’s HTTP methods for the Enterprise API. |
| [useEnterprises.ts](../frontend/src/hooks/useEnterprises.ts) | React Query hooks for permissions, dashboard, lists, and details. |
| [Laroute.tsx](../frontend/src/routes/e-service/Laroute.tsx) | React Router paths and frontend permission gates. |
| [LaSidebar.tsx](../frontend/src/E-service/land_administration/LaSidebar.tsx) | Enterprise navigation items; each item is associated with a permission. |
| [EnterpriseUi.tsx](../frontend/src/E-service/land_administration/Admin/EnterpriseUi.tsx) | Shared loading, error, empty, status, header, and pagination UI. |

## 4. Enterprise registration and verification

### Creating an enterprise

1. A user opens the Enterprise registration form.
2. The form requests basic, legal, contact, and optional address/coordinate details.
3. The server validates the data and confirms that the selected jurisdiction is an existing published jurisdiction the user can register in (or that the user is a system superadmin).
4. The server generates the `public_id` and `enterprise_number`, saves the record as `draft`, and records who registered it.
5. A non-superadmin registrar is added as an enterprise member using the registration role that allowed the creation.
6. The create action is recorded in the shared audit log.

The enterprise jurisdiction is the organization’s **registration jurisdiction**. It is not automatically the location or operating territory of every branch.

### Adding supporting information

Before submission, an authorized user can:

- Add one or more representatives, optionally linked to an existing Person record.
- Upload supporting documents. Supported document categories include registration certificate, business license, TIN certificate, ownership/authorization, and other. Upload validation accepts PDF/JPG/JPEG/PNG files up to 10 MB.
- Link an existing property using a relationship type (`ownership`, `lease`, `occupancy`, or `other`), optional legal reference, dates, and notes.

An association records the selected relationship; it does not automatically prove or infer ownership. Duplicate active associations of the same type for the same enterprise/property are rejected. Ending an association changes its status and end date rather than erasing its history.

### Submitting and reviewing

1. An enterprise in `draft` or `rejected` can be submitted. Submission requires at least one active representative.
2. Submission changes the Enterprise status to `pending_verification` and creates a verification-history record with an initial checklist.
3. A user with the enterprise verification permission reviews the application and documents.
4. Approval requires all checklist items to be true, an active representative, at least one official registration/license/TIN identifier, and accepted current supporting documents. A registration certificate is required; a business-license or TIN certificate is also required when the corresponding number is recorded. All current documents must be accepted.
5. Approval changes the Enterprise to `verified`; rejection changes it to `rejected` and requires a rejection reason.
6. A permitted status manager can activate a verified enterprise, suspend or archive an active one, and reactivate a suspended one.

The normal transitions are:

```text
draft ──submit──> pending_verification ──approve──> verified ──activate──> active
  ▲                         │                           │                    │
  │                         └──reject──> rejected       └──archive──> archived
  └──────────── edit and resubmit ────────────────────────────────────────┘
                                                            active ↔ suspended
```

This is a simplified diagram: only the transitions accepted by the controller are allowed. A pending Enterprise cannot be edited; an archived Enterprise cannot be edited. Editing a verified, active, or suspended Enterprise sends it back to verification and clears its previous verification fields. Status changes and decisions are audited.

## 5. Organizational units and locations

An organizational unit belongs to an Enterprise. Its `parent_id` forms the hierarchy; it is not a new Enterprise. Supported unit types include:

- Head office
- Regional branch
- District office
- Department and division
- Service center, substation, depot, facility, or other

Each unit can have an enterprise-unique unit code, name, status, description, contact details, manager links to an existing user/person, effective dates, and optional location information. The unit’s jurisdiction, road, address, and coordinates describe that unit; they do not replace the Enterprise’s legal registration jurisdiction.

### Hierarchy and location checks

- Unit codes are unique within the Enterprise.
- A parent must belong to the same Enterprise and be active when a child is created.
- A head office must be a root unit.
- Moving a unit under itself or one of its descendants is rejected.
- A branch or physical facility must have a primary jurisdiction. A department or division can be non-physical; when its jurisdiction is omitted, creation/update fills it from the parent or the Enterprise jurisdiction.
- Additional served jurisdictions use existing Jurisdiction records.
- A unit’s optional `road_id` must reference an existing Road in its primary jurisdiction.
- Latitude and longitude must be supplied together and must be within valid numeric ranges.
- Closing a unit sets its status to `closed` and an effective end date; active child units must be closed first.

The code currently enforces the root-only head-office rule and the checks above, but it does not define a complete allowed-unit-type matrix (for example, a rules table describing every type that may be a parent of every other type).

## 6. Properties, roads, and equipment assets

### Reusing existing geography and land records

The module refers to shared records rather than cloning them:

- Jurisdictions are referenced by their existing `public_id`.
- Roads are referenced by the existing road record’s ID.
- Properties are referenced by the existing property record’s ID.

A unit may associate an existing property in one of its effective jurisdictions. Enterprise-level property links are constrained to the Enterprise’s registration jurisdiction. The relationship type and legal reference should reflect the evidence available; recording a transformer on a parcel is not the same as recording that the enterprise owns that parcel.

### Equipment is not land

`EnterpriseAsset` is a separate equipment record. The current supported asset types are transformer, substation, generator, switchgear, meter, pole, and other. Each asset has an enterprise-unique asset number, name, type, status, and optional serial number, lifecycle dates, technical details, source, address, coordinates, jurisdiction, road, property, and responsible organizational unit.

Current lifecycle statuses are `unknown`, `planned`, `in_service`, `out_of_service`, `maintenance`, and `retired`. Verification is tracked separately as `unverified`, `verified`, or `needs_review`, with a last-reviewed timestamp. The user interface captures transformer capacity in kVA as a value in `technical_details`; this is not a full electrical network model.

The server checks that:

- The unit, if supplied, belongs to the same Enterprise.
- The chosen jurisdiction is published and in the user’s allowed jurisdiction scope.
- For a unit asset, its jurisdiction is in the unit’s effective jurisdiction set.
- A selected road and property belong to the asset’s selected jurisdiction.
- Coordinates are paired and within range.
- The asset number is unique within the Enterprise.

The database allows an asset to have no organizational unit, but the current asset form expects a manageable unit to be selected before creating an asset. There is no asset-delete endpoint in the current API.

### Maps

The organization and asset pages use the shared `SpatialMapEngine` to show markers when records have coordinates. The map only receives the authorized records returned by the API. For assets, precise coordinates and `technical_details` are returned only to users with the relevant asset-location viewing permission. Coordinate entry is separately guarded by asset-location management permission.

These pages currently show point markers, not jurisdiction-boundary polygons, property boundary layers, road overlays, feeders, or electrical-network topology. The map’s initial center is only a default view; it is not a location recorded for an Enterprise, unit, or asset. No coordinates or boundaries should be invented to make a map look populated.

## 7. Users, roles, and authorization

All Enterprise API routes require Sanctum authentication. The backend then uses `EnterpriseAccess`; the frontend permission route and hidden buttons are a user-interface convenience, not the security boundary.

### Roles

Enterprise roles are stored on Enterprise or unit memberships. They do not assign a user a new global system role. The existing system `superadmin` role is recognized separately.

| Role | Main capabilities in the current permission map |
|---|---|
| `enterprise_administrator` | Broad enterprise, unit, user, property, document, status, report, and asset management, including asset-location management. The separate enterprise-application `verify` permission is assigned to the verification role, not this role. |
| `registration_officer` | Register, edit, and submit enterprises; manage representatives, documents, and property associations; view units/assets and activity. |
| `verification_officer` | Review enterprise applications/documents; view reports and activity; view assets and precise asset locations; verify assets. |
| `data_entry_officer` | Register/edit enterprise information and manage representatives, documents, property associations, and assets; asset-location management and verification are separate permissions. |
| `report_officer` | View the dashboard, records, reports, units, and assets. |
| `auditor` | View the dashboard, records, reports, activity, units, and assets. |

The code returns a permission map for the signed-in user and also returns permissions for a specific Enterprise or unit. Non-superadmin user managers can assign only a limited set of roles (`registration_officer`, `data_entry_officer`, `report_officer`, and `auditor`); superadmins can assign any defined Enterprise role.

### How scope is applied

The existing User model supplies the user’s accessible jurisdiction subtree. `EnterpriseAccess` maps that to jurisdiction public IDs, then checks both jurisdiction and membership/role:

- An Enterprise member is limited to Enterprises in their accessible jurisdiction scope and to active Enterprise membership with a role that grants the requested permission.
- A unit member receives the granted permission for their assigned unit and descendant units, not for sibling branches or arbitrary units.
- Unit and asset queries are further limited to jurisdictions allowed for that user and unit. A unit’s effective jurisdictions include its own primary/served jurisdictions and those inherited from its ancestors.
- A user with enterprise-level permission can see eligible units across that Enterprise, still intersected with their jurisdiction scope.
- A superadmin bypasses these Enterprise membership restrictions.
- There is no explicit per-child “deny” override in the current permission model.

Asset location viewing and editing are separate from ordinary asset access. Unauthorized asset responses omit precise latitude/longitude and technical details; the server also checks location-management permission when coordinates are submitted. Unit coordinates, by contrast, are included in unit responses to users who are already allowed to view those units; they are not redacted by the asset-location permission.

## 8. Frontend pages and navigation

The pages are under the Land Administration area. React Router wraps them in `EnterprisePermissionRoute`, which loads the permission map and redirects users who lack the coarse page permission. The API still performs the authoritative checks for the selected Enterprise, unit, jurisdiction, and action.

| Page | What it is for |
|---|---|
| Dashboard | Counts, registration and verification trends, category/jurisdiction summaries, recent Enterprises, and recent activity. |
| Registry | Searchable, filterable, sortable, paginated Enterprise list. |
| Registration/edit form | Legal, classification, contact, and Enterprise-location fields. New records are drafts. |
| Enterprise profile | Enterprise details, user access and assignment, representatives, supporting documents, verification history, and recent activity. |
| Verification | Paginated pending queue and checklist-based approve/reject workflow. |
| Property Associations | Link existing parcels to an Enterprise using a typed relationship and dates. |
| Organization | Select an Enterprise/unit, browse a hierarchical tree, view unit locations, manage units, associate properties, and manage unit users. |
| Assets | Register equipment, filter the registry, show authorized coordinate markers, update status, and verify assets. |
| Reports | Filter Enterprise registration records and export the same result set as CSV. |
| Activity | Paginated audit entries for the Enterprise and authorized units/assets. |

The frontend uses the shared API client, React Query, shared UI states, and existing map component. Queries are invalidated after successful mutations so lists and profiles refresh. Pages provide loading, error/retry, and empty states.

The former standalone Enterprise Users & Representatives page has been consolidated into each Enterprise profile. Its old route redirects to the Enterprise Registry. The notifications page and route exist, but the Enterprise notifications item is intentionally absent from the sidebar. This matches the request to keep that navigation item out until the notification feature is ready.

## 9. API overview

The route group is under `/api/admin/enterprises` and is protected by `auth:sanctum`. Common response formatting comes from the application’s `ApiResponse` trait.

| Endpoint group | Operations |
|---|---|
| Permissions and geography | `GET /permissions`, `GET /jurisdictions`, `GET /organizational-units/assigned` |
| Dashboard and registry | `GET /dashboard`, `GET /`, `POST /`, `GET /{enterprise}`, `PUT /{enterprise}` |
| Workflow | `POST /{enterprise}/submit`, `POST /{enterprise}/status`, `GET /verification`, `POST /{enterprise}/verification-decision` |
| Representatives and people | `GET/POST /{enterprise}/representatives`, `PUT/DELETE /{enterprise}/representatives/{representative}`, `GET /{enterprise}/people` |
| Enterprise users | `GET/POST /{enterprise}/users`, `DELETE /{enterprise}/users/{membership}` |
| Enterprise properties | `GET /properties/search`, `GET/POST /{enterprise}/properties`, `DELETE /{enterprise}/properties/{association}` |
| Documents | `POST /{enterprise}/documents`, `GET /{enterprise}/documents/{document}/download`, `POST /{enterprise}/documents/{document}/review` |
| Organizational units | `GET/POST /{enterprise}/organizational-units`, `GET/PUT/DELETE /{enterprise}/organizational-units/{unit}` |
| Unit properties/roads/users | Unit-scoped `GET`/`POST`/`DELETE` routes for properties and users; `GET` routes for property search and roads. |
| Equipment assets | `GET/POST /{enterprise}/assets`, `GET/PUT /{enterprise}/assets/{asset}`, `POST /{enterprise}/assets/{asset}/verification` |
| Reports and activity | `GET /reports`, `GET /reports/export`, `GET /{enterprise}/activity` |
| Notifications | `GET /notifications`, `POST /notifications/{notification}/read` |

The route definitions and the frontend’s typed request helpers are the sources of truth for request/response details; this table groups them for orientation rather than replacing API documentation.

## 10. Integrations with the rest of the application

- **Authentication and users:** Uses existing `User` records, Sanctum authentication, and the existing `superadmin` role. Enterprise memberships are separate from global roles.
- **Jurisdictions:** Uses the existing jurisdiction registry and published jurisdictions. The Enterprise jurisdiction is for legal registration; each unit or asset can refer to an operational jurisdiction.
- **Properties:** Uses existing cadastral/property records. Enterprise relationships are stored separately and do not duplicate or mutate the legal property record.
- **Roads:** References existing Road records. Equipment and offices do not create roads; utility lines/feeders are not modeled as roads.
- **GIS:** Uses the shared spatial map component and coordinates already stored on Enterprise, unit, asset, or Property records. Current Enterprise unit/asset maps are marker views, not full cadastral map overlays.
- **Audit:** Uses the shared immutable `AuditLog::record(...)` helper. Enterprise, organizational-unit, membership, property-association, document, verification, and asset actions create audit entries where implemented. Audit values for unit and asset location changes record whether coordinates exist rather than copying the precise coordinate values into the snapshot.
- **Documents:** Stores uploaded files on Laravel’s local storage disk with a generated storage filename. Download goes through an authenticated, authorized endpoint.
- **Notifications:** Uses the module’s own `enterprise_notifications` table and endpoints. Current notifications are for supported enterprise registration, document, verification, status, and enterprise-user assignment events. Unit/asset-specific notification events are not currently generated.
- **Reporting:** Dashboard and report queries are constrained by Enterprise access. The report/export API filters Enterprise records by search, status, category, jurisdiction, and date. The current report is not a unit- or asset-level report.

## 11. Data safety and current limitations

### Safe behavior already present

- The organizational-unit/asset migration is additive. Existing property associations keep their original meaning with a null organizational-unit link.
- Foreign keys and unique indexes protect important links and identifiers. Unit codes are unique per Enterprise; asset numbers are unique per Enterprise.
- Organizational units use soft deletes in the model; the normal UI/API close action records `closed` status and an effective end date instead of deleting a unit.
- Property relationships are ended by status/date changes, not by deleting the relationship row.
- Coordinates are optional, range-checked, and must be supplied as a pair.
- The asset’s location does not automatically create a Property record or an ownership claim.

### Not implemented or not complete

- No verified public source data for real EEU registration details, branch addresses, contacts, infrastructure, roads, or coordinates is included. The [EnterpriseModuleSeeder.php](../backend/database/seeders/EnterpriseModuleSeeder.php) creates fictional development enterprises. The [EeuDemoEnterpriseSeeder.php](../backend/database/seeders/EeuDemoEnterpriseSeeder.php) creates one explicitly synthetic EEU profile, inactive jurisdiction-linked demo units, five unverified placeholder assets, and associations to the synthetic properties created by [EeuDemoPropertySeeder.php](../backend/database/seeders/EeuDemoPropertySeeder.php). The EEU profile remains a draft and must not be treated as an official registration or verification.
- The maps show point markers when authorized coordinates are present; they do not currently show jurisdiction boundary polygons, road layers, cadastral boundary overlays, or electrical-network topology.
- Unit and asset changes can appear in the shared audit activity, but there is no separate version-history model or merge workflow. Some location-sensitive values are intentionally not copied into audit snapshots.
- Enterprise reports do not currently filter or export by organizational unit or asset type/status.
- Enterprise notifications have a page and API, but the sidebar entry remains hidden and notification generation does not cover organizational-unit and asset events.
- The backend permits an asset without a unit, while the present UI form expects a unit to be selected.
- The unit-type list is extensible, but parent/child compatibility is not defined as a complete domain matrix.
- Non-superadmin role assignment is intentionally narrower than the full role list; a superadmin is required to assign roles such as Enterprise administrator or verification officer through these assignment endpoints.

### Implementation issue to check before relying on unit property linking

The unit property-attachment endpoint currently compares a property’s jurisdiction **public ID** with `User::accessibleJurisdictionIds()`, which returns internal integer jurisdiction IDs. Because these are different identifier formats, a scoped non-superadmin user may be rejected even when the property is in an allowed jurisdiction. The current organizational-unit tests cover hierarchy and access boundaries but do not cover a successful unit-property attachment by a scoped user. This should be corrected and tested before relying on that particular workflow.

## 12. Tests and safe validation

The focused backend feature tests cover Enterprise drafts, duplicate registration references, required representative/document/checklist rules, jurisdiction and role restrictions, unit hierarchy cycles and duplicate codes, asset separation, unit-subtree scoping, location privacy, and asset verification.

From the `backend` directory, the focused commands are:

```text
php artisan test tests/Feature/EnterpriseModuleTest.php
php artisan test tests/Feature/EnterpriseOrganizationTest.php
php artisan test tests/Feature/EnterpriseModuleSeederTest.php
php artisan test tests/Feature/EeuDemoEnterpriseSeederTest.php
```

These tests use database refresh behavior. Confirm the test environment points to an isolated test database before running them; never point test configuration at a production or shared database. The frontend can be checked from the `frontend` directory with:

```text
npm run build
```

The EEU demo seeder can be run from `backend` with `php artisan db:seed --class=Database\\Seeders\\EeuDemoEnterpriseSeeder`. It is environment-gated to local/testing and reuses existing jurisdictions rather than creating fake geography. It deliberately does not mark the enterprise verified or assert real branch locations, contact information, property rights, or assets. Replace its synthetic values only with data supported by authoritative sources before any operational use.

## 13. Glossary

- **Enterprise:** The registered legal organization.
- **Organizational unit:** A branch, department, office, or facility under an Enterprise.
- **Jurisdiction:** An existing government administrative area in the application.
- **Served jurisdiction:** An additional existing jurisdiction a unit operates across.
- **Property:** A land parcel registered in the existing property system.
- **Property association:** A recorded relationship between an Enterprise/unit and a parcel; not automatic proof of ownership.
- **Asset:** A physical equipment record, such as a transformer; not a land parcel.
- **Enterprise role:** A role stored on an Enterprise or unit membership that maps to module permissions.
- **Scope:** The set of Enterprises, units, jurisdictions, or assets a user is allowed to see or change.
- **Audit log:** An immutable record of an important action, including its actor and affected model.
