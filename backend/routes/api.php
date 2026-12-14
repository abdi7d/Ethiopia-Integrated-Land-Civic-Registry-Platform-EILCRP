<?php

use App\Http\Controllers\Admin\DocumentController;
use App\Http\Controllers\Admin\ServiceCategoryController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\ServiceIntakeFieldController;
use App\Http\Controllers\Admin\ServiceStepController;
use App\Http\Controllers\Admin\StepDocumentController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\ApplicationController as AdminApplicationController;
use App\Http\Controllers\Admin\ApplicationDocumentController as AdminApplicationDocumentController;
use App\Http\Controllers\Admin\ApplicationNoteController;
use App\Http\Controllers\Admin\ApplicationStepController;
use App\Http\Controllers\Admin\HouseRegistration\JurisdictionController;
use App\Http\Controllers\Admin\HouseRegistration\JurisdictionTypeController;
use App\Http\Controllers\Admin\HouseRegistration\JurisdictionChangeOrderController;
use App\Http\Controllers\Admin\HouseRegistration\BoundaryTypeController;
use App\Http\Controllers\Admin\HouseRegistration\RoadController;
use App\Http\Controllers\Admin\HouseRegistration\RoadAssetController;
use App\Http\Controllers\Admin\HouseRegistration\RoadTypeDefinitionController;
use App\Http\Controllers\Admin\HouseRegistration\SpatialController;
use App\Http\Controllers\Admin\HouseRegistration\PropertyUnitController;
use App\Http\Controllers\Admin\HouseRegistration\PersonController;
use App\Http\Controllers\Admin\HouseRegistration\HouseholdController;
use App\Http\Controllers\Admin\HouseRegistration\ResidentRequestController;
use App\Http\Controllers\Admin\HouseRegistration\SecondaryResidentVerificationController;
use App\Http\Controllers\Admin\HouseRegistration\DigitalIdentityController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyCategoryController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyTypeController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyTypeFieldController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyDynamicDataHistoryController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyRegistryStatsController;
use App\Http\Controllers\Admin\PropertyRegistry\PropertyOwnershipController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\EnterpriseController;
use App\Http\Controllers\Admin\EnterpriseOrganizationController;
use App\Http\Controllers\Admin\EnterpriseAssetController;
use App\Http\Controllers\Citizen\ApplicationController as CitizenApplicationController;
use App\Http\Controllers\Citizen\ApplicationDocumentController as CitizenApplicationDocumentController;
use App\Http\Controllers\Admin\SystemSettingController;
use App\Http\Controllers\Api\FaydaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

Route::get('/health', function () {
    try {
        \Illuminate\Support\Facades\DB::connection()->getPdo();
        $db = 'up';
    } catch (\Throwable) {
        $db = 'down';
    }

    return response()->json(['status' => 'ok', 'database' => $db], $db === 'up' ? 200 : 503);
});

// ── Fayda National ID eKYC OIDC Routes ─────────────────────────────────────
Route::get('/fayda/auth-url', [FaydaController::class, 'getAuthUrl']);
Route::post('/fayda/callback', [FaydaController::class, 'callback']);
Route::post('/fayda/verify-direct', [FaydaController::class, 'verifyDirect']);

// ── Public Resident Profile Lookup ─────────────────────────────────────────
Route::get('/admin/persons/lookup-by-resident-id', [\App\Http\Controllers\Admin\HouseRegistration\PersonController::class, 'lookupByResidentId']);
Route::get('/persons/lookup-by-resident-id', [\App\Http\Controllers\Admin\HouseRegistration\PersonController::class, 'lookupByResidentId']);

// Fallback login route for unauthenticated API requests to prevent 500 Route [login] not defined errors
Route::get('/login', function () {
    return response()->json(['message' => 'Unauthenticated.'], 401);
})->name('login');

Route::post('/la/login', [AuthController::class, 'login']);
Route::post('/la/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('/public/properties/{property}/qr-svg', [PropertyController::class, 'qrSvg'])->name('public.properties.qr-svg');

/*
|--------------------------------------------------------------------------
| Property Portal Auth Routes
|--------------------------------------------------------------------------
*/
Route::post('/property-portal/login', [\App\Http\Controllers\PropertyPortal\AuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Public User Auth Routes
|--------------------------------------------------------------------------
*/

Route::prefix('auth')->group(function () {
    // Open endpoints — no authentication required
    Route::post('register', [\App\Http\Controllers\PublicAPI\Auth\AuthController::class, 'register']);
    Route::post('login',    [\App\Http\Controllers\PublicAPI\Auth\AuthController::class, 'login']);

    // Protected endpoints — require valid Sanctum token
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [\App\Http\Controllers\PublicAPI\Auth\AuthController::class, 'logout']);
        Route::get('me',      [\App\Http\Controllers\PublicAPI\Auth\AuthController::class, 'me']);
    });
});

/*
|--------------------------------------------------------------------------
| Public Data Routes
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'public'], function () {
    Route::get('service-categories', [\App\Http\Controllers\PublicAPI\ServiceCategoryController::class, 'index']);
    Route::get('services', [\App\Http\Controllers\PublicAPI\ServiceController::class, 'index']);
    Route::get('services/{service:slug}', [\App\Http\Controllers\PublicAPI\ServiceController::class, 'show']);
    Route::get('digital-id/{token}', [\App\Http\Controllers\PublicAPI\DigitalIdVerificationController::class, 'verify']);
});

/*
|--------------------------------------------------------------------------
| Admin Protected Routes
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'admin', 'middleware' => ['auth:sanctum', 'role:superadmin']], function () {

    // ── Service Categories ────────────────────────────────────────────────
    Route::apiResource('service-categories', ServiceCategoryController::class);
    // POST alias for update (multipart/form-data can't use PUT)
    Route::post('service-categories/{service_category}', [ServiceCategoryController::class, 'update']);

    // ── Documents (standalone library) ────────────────────────────────────
    // GET    /admin/documents              → index  (also powers the step wizard search)
    // POST   /admin/documents              → store  (create from library OR from wizard)
    // GET    /admin/documents/{document}   → show
    // PUT    /admin/documents/{document}   → update
    // DELETE /admin/documents/{document}   → destroy
    Route::apiResource('documents', DocumentController::class);

    // ── Services ──────────────────────────────────────────────────────────
    // GET    /admin/services               → index
    // POST   /admin/services               → store  (wizard step 1: create service)
    // GET    /admin/services/{service}     → show   (full detail with steps + documents)
    // PUT    /admin/services/{service}     → update
    // DELETE /admin/services/{service}     → destroy
    Route::apiResource('services', ServiceController::class);

    // ── Service Steps (nested under service) ─────────────────────────────
    // GET    /admin/services/{service}/steps                → index
    // POST   /admin/services/{service}/steps                → store  (wizard: add step)
    // GET    /admin/services/{service}/steps/{step}         → show
    // PUT    /admin/services/{service}/steps/{step}         → update
    // DELETE /admin/services/{service}/steps/{step}         → destroy
    // POST   /admin/services/{service}/steps/reorder        → reorder (drag-and-drop)
    Route::apiResource('services.steps', ServiceStepController::class)
        ->parameters(['steps' => 'step'])
        ->shallow(false);

    Route::post(
        'services/{service}/steps/reorder',
        [ServiceStepController::class, 'reorder']
    );

    // ── Intake Fields (dynamic form fields per service) ───────────────────
    // GET    /admin/services/{service}/intake-fields                    → index
    // POST   /admin/services/{service}/intake-fields                    → store
    // PUT    /admin/services/{service}/intake-fields/{intakeField}      → update
    // DELETE /admin/services/{service}/intake-fields/{intakeField}      → destroy
    // POST   /admin/services/{service}/intake-fields/reorder            → reorder
    Route::get(
        'services/{service}/intake-fields',
        [ServiceIntakeFieldController::class, 'index']
    );
    Route::post(
        'services/{service}/intake-fields',
        [ServiceIntakeFieldController::class, 'store']
    );
    Route::post(
        'services/{service}/intake-fields/reorder',
        [ServiceIntakeFieldController::class, 'reorder']
    );
    Route::put(
        'services/{service}/intake-fields/{intakeField}',
        [ServiceIntakeFieldController::class, 'update']
    );
    Route::delete(
        'services/{service}/intake-fields/{intakeField}',
        [ServiceIntakeFieldController::class, 'destroy']
    );

    // ── Step Documents (attach/detach/update documents on a step) ─────────
    // POST   /admin/services/{service}/steps/{step}/documents                    → attach
    // PUT    /admin/services/{service}/steps/{step}/documents/{document}         → update pivot
    // DELETE /admin/services/{service}/steps/{step}/documents/{document}         → detach
    Route::post(
        'services/{service}/steps/{step}/documents',
        [StepDocumentController::class, 'attach']
    );
    Route::put(
        'services/{service}/steps/{step}/documents/{document}',
        [StepDocumentController::class, 'update']
    );
    Route::delete(
        'services/{service}/steps/{step}/documents/{document}',
        [StepDocumentController::class, 'detach']
    );
});

/*
|--------------------------------------------------------------------------
| Citizen Application Routes
|--------------------------------------------------------------------------
*/

Route::prefix('citizen')->middleware(['auth:sanctum'])->group(function () {

    // ── Dashboard summary (stat cards) ───────────────────────────────────────
    // GET /citizen/dashboard/summary → pre-computed counts for stat cards
    Route::get(
        'dashboard/summary',
        [CitizenApplicationController::class, 'dashboardSummary']
    )->name('citizen.dashboard.summary');

    // ── Apply for a service ───────────────────────────────────────────────
    // GET  /citizen/services/{service}/apply  → create (fetch form data)
    // POST /citizen/services/{service}/apply  → store  (submit application)
    Route::get(
        'services/{service:slug}/apply',
        [CitizenApplicationController::class, 'create']
    )->name('citizen.applications.create');

    Route::post(
        'services/{service:slug}/apply',
        [CitizenApplicationController::class, 'store']
    )->name('citizen.applications.store');

    // ── My applications ───────────────────────────────────────────────────
    // GET /citizen/applications           → index (paginated list)
    // GET /citizen/applications/{id}      → show  (tracking detail)
    Route::get(
        'applications',
        [CitizenApplicationController::class, 'index']
    )->name('citizen.applications.index');

    Route::get(
        'applications/{application}',
        [CitizenApplicationController::class, 'show']
    )->name('citizen.applications.show');

    // ── Document re-upload ────────────────────────────────────────────────
    // POST /citizen/application-documents/{document}/reupload
    Route::match(
        ['POST', 'PUT'],
        'application-documents/{document}/reupload',
        [CitizenApplicationDocumentController::class, 'update']
    )->name('citizen.application-documents.reupload');

    // ── Upload document for a specific step (awaiting_citizen) ────────────
    // POST /citizen/applications/{application}/steps/{step}/documents
    Route::post(
        'applications/{application}/steps/{step}/documents',
        [CitizenApplicationDocumentController::class, 'store']
    )->name('citizen.application-steps.documents.store');
});

/*
|--------------------------------------------------------------------------
| Admin Application Routes (added to existing admin group)
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'admin', 'middleware' => ['auth:sanctum', 'role:superadmin']], function () {

    // ── Users (officer list for assignment dropdowns) ─────────────────────
    // GET /admin/users?role=superadmin → paginated list of users by role
    Route::get('users', [\App\Http\Controllers\Admin\UserController::class, 'index'])
        ->name('admin.users.index');

    // ── Applications ──────────────────────────────────────────────────────
    // GET  /admin/applications                          → index  (filtered list)
    // GET  /admin/applications/{application}            → show   (full detail)
    // POST /admin/applications/{application}/assign     → assign officer
    // POST /admin/applications/{application}/transition → status transition
    Route::get(
        'applications',
        [AdminApplicationController::class, 'index']
    )->name('admin.applications.index');

    Route::get(
        'applications/{application}',
        [AdminApplicationController::class, 'show']
    )->name('admin.applications.show');

    Route::post(
        'applications/{application}/assign',
        [AdminApplicationController::class, 'assign']
    )->name('admin.applications.assign');

    Route::post(
        'applications/{application}/transition',
        [AdminApplicationController::class, 'transition']
    )->name('admin.applications.transition');

    // ── Document review ───────────────────────────────────────────────────
    // POST /admin/application-documents/{document}/review
    Route::post(
        'application-documents/{document}/review',
        [AdminApplicationDocumentController::class, 'review']
    )->name('admin.application-documents.review');

    // ── Application notes ─────────────────────────────────────────────────
    // POST /admin/applications/{application}/notes
    Route::post(
        'applications/{application}/notes',
        [ApplicationNoteController::class, 'store']
    )->name('admin.applications.notes.store');

    // ── Application steps ─────────────────────────────────────────────────
    // PUT /admin/application-steps/{step}
    Route::put(
        'application-steps/{step}',
        [ApplicationStepController::class, 'update']
    )->name('admin.application-steps.update');
});

/*
|--------------------------------------------------------------------------
| Property Registry Infrastructure Routes (Jurisdictions, Roads, Blocks)
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'admin', 'middleware' => ['auth:sanctum', 'role:superadmin']], function () {

    // ── Jurisdiction Types & Rules ─────────────────────────────────────────
    Route::post('jurisdiction-types/sync-rules', [JurisdictionTypeController::class, 'syncRules']);
    Route::apiResource('jurisdiction-types', JurisdictionTypeController::class);

    // ── Boundary Types & Legal Statuses ───────────────────────────────────
    Route::get('boundary-types', [BoundaryTypeController::class, 'index']);
    Route::post('boundary-types/landmark-types', [BoundaryTypeController::class, 'storeLandmarkType']);
    Route::put('boundary-types/landmark-types/{id}', [BoundaryTypeController::class, 'updateLandmarkType']);
    Route::delete('boundary-types/landmark-types/{id}', [BoundaryTypeController::class, 'destroyLandmarkType']);
    Route::post('boundary-types/legal-statuses', [BoundaryTypeController::class, 'storeLegalStatus']);
    Route::put('boundary-types/legal-statuses/{id}', [BoundaryTypeController::class, 'updateLegalStatus']);
    Route::delete('boundary-types/legal-statuses/{id}', [BoundaryTypeController::class, 'destroyLegalStatus']);

    // ── Jurisdictions ─────────────────────────────────────────────────────
    Route::get('jurisdictions/suggest-code', [JurisdictionController::class, 'suggestCode'])
        ->name('admin.jurisdictions.suggest-code');
    Route::apiResource('jurisdictions', JurisdictionController::class);
    Route::get('jurisdictions/{jurisdiction}/tree', [JurisdictionController::class, 'tree'])
        ->name('admin.jurisdictions.tree');
    Route::get('jurisdictions/{jurisdiction}/stats', [JurisdictionController::class, 'stats'])
        ->name('admin.jurisdictions.stats');
    Route::get('jurisdictions/{jurisdiction}/roads', [JurisdictionController::class, 'roads'])
        ->name('admin.jurisdictions.roads');
    Route::get('jurisdictions/{jurisdiction}/hierarchy-history', [JurisdictionController::class, 'hierarchyHistory'])
        ->name('admin.jurisdictions.hierarchy-history');
    Route::get('jurisdictions/{jurisdiction}/boundary-versions', [JurisdictionController::class, 'boundaryVersions'])
        ->name('admin.jurisdictions.boundary-versions');
    Route::post('jurisdictions/import-boundaries', [JurisdictionController::class, 'importBoundaries'])
        ->name('admin.jurisdictions.import-boundaries');

    // ── Jurisdiction Change Orders (Temporal Registry Workflow) ─────────
    Route::post('jurisdiction-change-orders/preview-impact', [JurisdictionChangeOrderController::class, 'previewImpact'])
        ->name('admin.jurisdiction-change-orders.preview-impact');
    Route::post('jurisdiction-change-orders/{id}/submit', [JurisdictionChangeOrderController::class, 'submit'])
        ->name('admin.jurisdiction-change-orders.submit');
    Route::post('jurisdiction-change-orders/{id}/approve', [JurisdictionChangeOrderController::class, 'approve'])
        ->name('admin.jurisdiction-change-orders.approve');
    Route::post('jurisdiction-change-orders/{id}/publish', [JurisdictionChangeOrderController::class, 'publish'])
        ->name('admin.jurisdiction-change-orders.publish');
    Route::post('jurisdiction-change-orders/{id}/reject', [JurisdictionChangeOrderController::class, 'reject'])
        ->name('admin.jurisdiction-change-orders.reject');
    Route::apiResource('jurisdiction-change-orders', JurisdictionChangeOrderController::class)
        ->names('admin.jurisdiction-change-orders');

    // ── Road Type Definitions ─────────────────────────────────────────────
    Route::apiResource('road-type-definitions', RoadTypeDefinitionController::class);

    // ── Spatial Queries & Geometry Management ─────────────────────────────
    // Auto-detect jurisdictions a road crosses
    Route::post('spatial/roads/{road}/detect-jurisdictions', [SpatialController::class, 'detectRoadJurisdictions']);
    // Update geometry from drawn shapes
    Route::put('spatial/roads/{road}/geometry', [SpatialController::class, 'updateRoadGeometry']);
    Route::put('spatial/jurisdictions/{jurisdiction}/geometry', [SpatialController::class, 'updateJurisdictionGeometry']);
    // Get current geometry as WKT
    Route::get('spatial/jurisdictions/{jurisdiction}/wkt', [SpatialController::class, 'jurisdictionWkt']);

    // ── Roads ─────────────────────────────────────────────────────────────
    Route::post('roads/preview-jurisdictions', [RoadController::class, 'previewJurisdictions']);
    Route::get('roads/parent-candidates', [RoadController::class, 'parentCandidates']);
    Route::get('roads/network-map', [RoadController::class, 'networkMap']);
    Route::post('roads/{road}/jurisdictions', [RoadController::class, 'attachJurisdictions']);
    Route::apiResource('roads.assets', RoadAssetController::class)->scoped();
    Route::apiResource('roads', RoadController::class);

    // ── Residents ─────────────────────────────────────────────────────────
    // Residents routes (explicit to allow both PropertyMembership integer IDs and req-* request IDs)
    Route::get('residents', [\App\Http\Controllers\Admin\HouseRegistration\ResidentController::class, 'index']);
    Route::post('residents', [\App\Http\Controllers\Admin\HouseRegistration\ResidentController::class, 'store']);
    Route::get('residents/{id}', [\App\Http\Controllers\Admin\HouseRegistration\ResidentController::class, 'show']);
    Route::put('residents/{id}', [\App\Http\Controllers\Admin\HouseRegistration\ResidentController::class, 'update']);
    Route::delete('residents/{id}', [\App\Http\Controllers\Admin\HouseRegistration\ResidentController::class, 'destroy']);

    // ── Property Units ───────────────────────────────────────────────────
    Route::get('properties/{property}/units', [PropertyUnitController::class, 'index']);
    Route::post('properties/{property}/units', [PropertyUnitController::class, 'store']);
    Route::get('properties/{property}/units/{propertyUnit}', [PropertyUnitController::class, 'show']);
    Route::put('property-units/{propertyUnit}', [PropertyUnitController::class, 'update']);
    Route::delete('property-units/{propertyUnit}', [PropertyUnitController::class, 'destroy']);

    // ── Persons ──────────────────────────────────────────────────────────
    Route::get('persons/lookup-by-resident-id', [PersonController::class, 'lookupByResidentId']);
    Route::apiResource('persons', PersonController::class);

    // ── Households ───────────────────────────────────────────────────────
    Route::apiResource('households', HouseholdController::class);
    Route::post('households/{household}/verify', [HouseholdController::class, 'verify']);

    // ── Resident Requests ────────────────────────────────────────────────
    Route::get('resident-requests', [ResidentRequestController::class, 'index']);
    Route::post('resident-requests', [ResidentRequestController::class, 'store']);
    Route::get('resident-requests/{residentRequest}', [ResidentRequestController::class, 'show']);
    Route::post('properties/{property}/residents/batch', [\App\Http\Controllers\Admin\HouseRegistration\ResidentRequestController::class, 'storeOwner']);
    Route::post('resident-requests/{residentRequest}/approve', [ResidentRequestController::class, 'approve']);
    Route::post('resident-requests/{residentRequest}/reject', [ResidentRequestController::class, 'reject']);

    // ── Secondary Resident Verification ──────────────────────────────────
    Route::get('secondary-residents/pending', [\App\Http\Controllers\Admin\HouseRegistration\SecondaryResidentVerificationController::class, 'index']);
    Route::get('secondary-residents/{residentRequest}', [\App\Http\Controllers\Admin\HouseRegistration\SecondaryResidentVerificationController::class, 'show']);
    Route::post('secondary-residents/{residentRequest}/approve', [\App\Http\Controllers\Admin\HouseRegistration\SecondaryResidentVerificationController::class, 'approve']);
    Route::post('secondary-residents/{residentRequest}/reject', [\App\Http\Controllers\Admin\HouseRegistration\SecondaryResidentVerificationController::class, 'reject']);

    // ── Verification Dashboard ───────────────────────────────────────────
    Route::get('verification/crosscheck', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'getCrosscheckPending']);
    Route::get('verification/crosscheck/{property}', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'getPropertyDetail']);
    Route::get('properties/{property}/verification', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'getPropertyDetail']);
    Route::post('verification/crosscheck/{property}', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'crosscheckApprove']);
    Route::post('verification/crosscheck/{property}/reject', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'crosscheckReject']);

    // ── Institutional Verification Dashboard ──────────────────────────────
    Route::get('verification/institutional', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'getInstitutionalPending']);
    Route::post('verification/institutional/{property}/approve', [\App\Http\Controllers\Admin\HouseRegistration\VerificationController::class, 'crosscheckInstitutionalApprove']);


    // ── Digital Identities ───────────────────────────────────────────────
    Route::get('digital-identities/lookup/{residentIdNumber}', [DigitalIdentityController::class, 'lookup']);
    Route::get('digital-identities/{digitalIdentity}/preview', [DigitalIdentityController::class, 'preview']);
    Route::get('digital-identities/{digitalIdentity}/card', [DigitalIdentityController::class, 'card']);
    Route::get('digital-identities/{digitalIdentity}/print-template', [DigitalIdentityController::class, 'printTemplate']);
    Route::apiResource('digital-identities', DigitalIdentityController::class);
    Route::post('digital-identities/{digitalIdentity}/revoke', [DigitalIdentityController::class, 'revoke']);
    Route::get('digital-ids/residential', [DigitalIdentityController::class, 'listResidential']);
    Route::get('digital-ids/institutional', [DigitalIdentityController::class, 'listInstitutional']);

    // ── Audit Logs (updated to support Property and PropertyType filtering) ─
    // GET /admin/audit-logs?model_type=Property&model_id=1
    // GET /admin/audit-logs?model_type=PropertyType&model_id=1
    Route::get('audit-logs', [AuditLogController::class, 'index'])
        ->name('admin.audit-logs.index');

    // ── Sprint 7: Reports ──────────────────────────────────────────────────
    Route::get('reports/summary',               [\App\Http\Controllers\Admin\ReportController::class, 'summary']);
    Route::get('reports/properties',            [\App\Http\Controllers\Admin\ReportController::class, 'properties']);
    Route::get('reports/persons',               [\App\Http\Controllers\Admin\ReportController::class, 'persons']);
    Route::get('reports/memberships',           [\App\Http\Controllers\Admin\ReportController::class, 'memberships']);
    Route::get('reports/digital-ids',           [\App\Http\Controllers\Admin\ReportController::class, 'digitalIds']);
    Route::get('reports/verification-activity', [\App\Http\Controllers\Admin\ReportController::class, 'verificationActivity']);

    // ── Sprint 7: Government City Dashboard ────────────────────────────────
    Route::get('government/city-dashboard',     [\App\Http\Controllers\Admin\GovernmentDashboardController::class, 'cityDashboard']);
    Route::get('government/population-segment/{segment}', [\App\Http\Controllers\Admin\GovernmentDashboardController::class, 'populationSegment']);

    // ── Demographic Mobility Commuting Analytics ─────────────────────────
    Route::get('mobility/analytics', [\App\Http\Controllers\Admin\HouseRegistration\MobilityAnalyticsController::class, 'getDemographics']);

    // ── System Settings ───────────────────────────────────────────────────
    Route::get('settings', [SystemSettingController::class, 'index']);
    Route::post('settings', [SystemSettingController::class, 'update']);
    Route::get('settings/system-root', [SystemSettingController::class, 'getSystemRoot']);
    Route::post('settings/system-root', [SystemSettingController::class, 'setSystemRoot']);
});

/*
|--------------------------------------------------------------------------
| Property Registry Routes
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'admin', 'middleware' => ['auth:sanctum', 'role:superadmin']], function () {

    // ── Property Registry Dashboard Stats ─────────────────────────────────
    Route::get('property-registry/stats', [PropertyRegistryStatsController::class, 'index'])
        ->name('admin.property-registry.stats');

    // ── Property Categories ───────────────────────────────────────────────
    Route::get('property-categories', [PropertyCategoryController::class, 'index'])->name('admin.property-categories.index');
    Route::post('property-categories', [PropertyCategoryController::class, 'store'])->name('admin.property-categories.store');
    Route::get('property-categories/{propertyCategory}', [PropertyCategoryController::class, 'show'])->name('admin.property-categories.show');
    Route::put('property-categories/{propertyCategory}', [PropertyCategoryController::class, 'update'])->name('admin.property-categories.update');
    Route::delete('property-categories/{propertyCategory}', [PropertyCategoryController::class, 'destroy'])->name('admin.property-categories.destroy');

    // ── Property Types ────────────────────────────────────────────────────
    Route::get('property-types', [PropertyTypeController::class, 'index'])->name('admin.property-types.index');
    Route::post('property-types', [PropertyTypeController::class, 'store'])->name('admin.property-types.store');
    Route::get('property-types/{propertyType}', [PropertyTypeController::class, 'show'])->name('admin.property-types.show');
    Route::put('property-types/{propertyType}', [PropertyTypeController::class, 'update'])->name('admin.property-types.update');
    Route::delete('property-types/{propertyType}', [PropertyTypeController::class, 'destroy'])->name('admin.property-types.destroy');
    Route::get('property-types/{propertyType}/form-schema', [PropertyTypeController::class, 'formSchema'])->name('admin.property-types.form-schema');
    Route::get('property-types/{propertyType}/full-schema', [PropertyTypeController::class, 'fullSchema'])->name('admin.property-types.full-schema');
    Route::put('property-types/{propertyType}/schema-config', [PropertyTypeController::class, 'updateSchemaConfig'])->name('admin.property-types.schema-config');
    Route::get('property-types/{propertyType}/history', [PropertyTypeController::class, 'history'])->name('admin.property-types.history');

    // ── Property Type Fields ──────────────────────────────────────────────
    Route::get('property-types/{propertyType}/fields', [PropertyTypeFieldController::class, 'index'])->name('admin.property-types.fields.index');
    Route::post('property-types/{propertyType}/fields', [PropertyTypeFieldController::class, 'store'])->name('admin.property-types.fields.store');
    Route::put('property-types/{propertyType}/fields/{field}', [PropertyTypeFieldController::class, 'update'])->name('admin.property-types.fields.update');
    Route::delete('property-types/{propertyType}/fields/{field}', [PropertyTypeFieldController::class, 'destroy'])->name('admin.property-types.fields.destroy');
    Route::get('property-types/{propertyType}/global-library', [PropertyTypeFieldController::class, 'globalLibrary'])->name('admin.property-types.fields.global-library');
    Route::post('property-types/{propertyType}/attach-global-field', [PropertyTypeFieldController::class, 'attachGlobalField'])->name('admin.property-types.fields.attach-global-field');

    // ── Property Type Sections ────────────────────────────────────────────
    Route::get('property-types/{propertyType}/sections', [PropertyTypeFieldController::class, 'sections'])->name('admin.property-types.sections.index');
    Route::post('property-types/{propertyType}/sections', [PropertyTypeFieldController::class, 'storeSection'])->name('admin.property-types.sections.store');

    // ── Properties ────────────────────────────────────────────────────────
    Route::get('properties/{property}/residents', [PropertyController::class, 'residents'])->name('properties.residents');
    Route::get('properties/{property}/qr-svg', [PropertyController::class, 'qrSvg'])->name('admin.properties.qr-svg');
    Route::apiResource('properties', PropertyController::class);
    Route::post('properties/{property}/status', [PropertyController::class, 'updateStatus'])->name('admin.properties.status');
    Route::post('properties/{property}/regenerate-qr', [PropertyController::class, 'regenerateQr'])->name('admin.properties.regenerate-qr');
    Route::post('properties/{property}/boundary-map', [PropertyController::class, 'uploadBoundaryMap'])->name('admin.properties.boundary-map');
    Route::get('properties/{property}/dynamic-data-history', [PropertyDynamicDataHistoryController::class, 'index'])->name('admin.properties.dynamic-data-history');

    // ── Property Ownerships ───────────────────────────────────────────────
    Route::get('properties/{property}/ownerships', [PropertyOwnershipController::class, 'index']);
    Route::post('properties/{property}/ownerships', [PropertyOwnershipController::class, 'store']);
    Route::put('properties/{property}/ownerships/{ownership}', [PropertyOwnershipController::class, 'update']);
    Route::post('properties/{property}/ownerships/{ownership}/revoke', [PropertyOwnershipController::class, 'revoke']);
});

/*
|--------------------------------------------------------------------------
| Enterprise Registry
|--------------------------------------------------------------------------
|
| These routes use Sanctum authentication and EnterpriseAccess authorization.
| Access is scoped by enterprise membership and jurisdiction rather than by
| granting every enterprise user the global superadmin role.
*/
Route::prefix('admin/enterprises')->middleware('auth:sanctum')->group(function () {
    Route::get('permissions', [EnterpriseController::class, 'permissions']);
    Route::get('jurisdictions', [EnterpriseController::class, 'jurisdictions']);
    Route::get('organizational-units/assigned', [EnterpriseOrganizationController::class, 'assignedUnits']);
    Route::get('notifications', [EnterpriseController::class, 'notifications']);
    Route::post('notifications/{notification}/read', [EnterpriseController::class, 'markNotificationRead'])
        ->whereNumber('notification');
    Route::get('dashboard', [EnterpriseController::class, 'dashboard']);
    Route::get('verification', [EnterpriseController::class, 'verificationQueue']);
    Route::get('reports', [EnterpriseController::class, 'reports']);
    Route::get('reports/export', [EnterpriseController::class, 'exportReports']);
    Route::get('properties/search', [EnterpriseController::class, 'propertySearch']);

    Route::get('/', [EnterpriseController::class, 'index']);
    Route::post('/', [EnterpriseController::class, 'store']);

    Route::get('{enterprise}', [EnterpriseController::class, 'show'])->whereNumber('enterprise');
    Route::put('{enterprise}', [EnterpriseController::class, 'update'])->whereNumber('enterprise');
    Route::post('{enterprise}/submit', [EnterpriseController::class, 'submit'])->whereNumber('enterprise');
    Route::post('{enterprise}/status', [EnterpriseController::class, 'status'])->whereNumber('enterprise');
    Route::post('{enterprise}/verification-decision', [EnterpriseController::class, 'decide'])->whereNumber('enterprise');
    Route::get('{enterprise}/activity', [EnterpriseController::class, 'activity'])->whereNumber('enterprise');

    Route::get('{enterprise}/representatives', [EnterpriseController::class, 'representatives'])->whereNumber('enterprise');
    Route::get('{enterprise}/people', [EnterpriseController::class, 'peopleSearch'])->whereNumber('enterprise');
    Route::post('{enterprise}/representatives', [EnterpriseController::class, 'storeRepresentative'])->whereNumber('enterprise');
    Route::put('{enterprise}/representatives/{representative}', [EnterpriseController::class, 'updateRepresentative'])
        ->whereNumber('enterprise')->whereNumber('representative');
    Route::delete('{enterprise}/representatives/{representative}', [EnterpriseController::class, 'deleteRepresentative'])
        ->whereNumber('enterprise')->whereNumber('representative');

    Route::get('{enterprise}/users', [EnterpriseController::class, 'users'])->whereNumber('enterprise');
    Route::post('{enterprise}/users', [EnterpriseController::class, 'assignUser'])->whereNumber('enterprise');
    Route::delete('{enterprise}/users/{membership}', [EnterpriseController::class, 'deactivateUser'])
        ->whereNumber('enterprise')->whereNumber('membership');

    Route::get('{enterprise}/properties', [EnterpriseController::class, 'propertyAssociations'])->whereNumber('enterprise');
    Route::post('{enterprise}/properties', [EnterpriseController::class, 'attachProperty'])->whereNumber('enterprise');
    Route::delete('{enterprise}/properties/{association}', [EnterpriseController::class, 'detachProperty'])
        ->whereNumber('enterprise')->whereNumber('association');

    Route::post('{enterprise}/documents', [EnterpriseController::class, 'uploadDocument'])->whereNumber('enterprise');
    Route::get('{enterprise}/documents/{document}/download', [EnterpriseController::class, 'downloadDocument'])
        ->whereNumber('enterprise')->whereNumber('document');
    Route::post('{enterprise}/documents/{document}/review', [EnterpriseController::class, 'reviewDocument'])
        ->whereNumber('enterprise')->whereNumber('document');

    Route::get('{enterprise}/organizational-units', [EnterpriseOrganizationController::class, 'index'])->whereNumber('enterprise');
    Route::post('{enterprise}/organizational-units', [EnterpriseOrganizationController::class, 'store'])->whereNumber('enterprise');
    Route::get('{enterprise}/organizational-units/{unit}', [EnterpriseOrganizationController::class, 'show'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::put('{enterprise}/organizational-units/{unit}', [EnterpriseOrganizationController::class, 'update'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::delete('{enterprise}/organizational-units/{unit}', [EnterpriseOrganizationController::class, 'close'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::get('{enterprise}/organizational-units/{unit}/properties/search', [EnterpriseOrganizationController::class, 'propertySearch'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::get('{enterprise}/organizational-units/{unit}/roads', [EnterpriseOrganizationController::class, 'roads'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::get('{enterprise}/organizational-units/{unit}/properties', [EnterpriseOrganizationController::class, 'properties'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::post('{enterprise}/organizational-units/{unit}/properties', [EnterpriseOrganizationController::class, 'attachProperty'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::delete('{enterprise}/organizational-units/{unit}/properties/{association}', [EnterpriseOrganizationController::class, 'endPropertyAssociation'])
        ->whereNumber('enterprise')->whereNumber('unit')->whereNumber('association');
    Route::get('{enterprise}/organizational-units/{unit}/users', [EnterpriseOrganizationController::class, 'users'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::post('{enterprise}/organizational-units/{unit}/users', [EnterpriseOrganizationController::class, 'assignUser'])
        ->whereNumber('enterprise')->whereNumber('unit');
    Route::delete('{enterprise}/organizational-units/{unit}/users/{membership}', [EnterpriseOrganizationController::class, 'deactivateUser'])
        ->whereNumber('enterprise')->whereNumber('unit')->whereNumber('membership');

    Route::get('{enterprise}/assets', [EnterpriseAssetController::class, 'index'])->whereNumber('enterprise');
    Route::post('{enterprise}/assets', [EnterpriseAssetController::class, 'store'])->whereNumber('enterprise');
    Route::get('{enterprise}/assets/{asset}', [EnterpriseAssetController::class, 'show'])
        ->whereNumber('enterprise')->whereNumber('asset');
    Route::post('{enterprise}/assets/{asset}/verification', [EnterpriseAssetController::class, 'verify'])
        ->whereNumber('enterprise')->whereNumber('asset');
    Route::put('{enterprise}/assets/{asset}', [EnterpriseAssetController::class, 'update'])
        ->whereNumber('enterprise')->whereNumber('asset');
});

Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('persons/{person}/profile', [\App\Http\Controllers\Admin\HouseRegistration\PersonController::class, 'profile'])
        ->middleware('can:view,person');

    // ── Sprint 7: Property 360 Profile ───────────────────────────────────
    Route::get('admin/properties/{property}/profile', [\App\Http\Controllers\Admin\PropertyRegistry\PropertyProfileController::class, 'show']);

    // ── Sprint 7: Investigation Search ────────────────────────────────────
    Route::get('admin/investigation/search', [\App\Http\Controllers\Admin\InvestigationSearchController::class, 'search']);
    
    // ── Enhanced Person Detail Routes ─────────────────────────────────────
    Route::get('persons/{person}/detail', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'profile']);
    Route::get('admin/persons/{person}/detail', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'profile']);
    Route::get('admin/persons/{person}/profile', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'profile']);
    Route::put('persons/{person}/profile', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'updateProfile']);
    Route::put('admin/persons/{person}/profile', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'updateProfile']);
    Route::post('persons/{person}/flag', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'flag']);
    Route::post('admin/persons/{person}/flag', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'flag']);
    Route::get('persons/stats/overview', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'stats']);
    Route::get('admin/persons/stats/overview', [\App\Http\Controllers\Admin\PropertyRegistry\PersonDetailController::class, 'stats']);

    // ── Sprint 6C: Person Graph API ───────────────────────────────────────
    // GET /api/admin/persons/{person}/graph         → full national citizen graph
    // GET /api/admin/persons/{person}/graph/summary → lightweight counts for list badges
    Route::get('admin/persons/{person}/graph', [\App\Http\Controllers\Admin\PropertyRegistry\PersonGraphController::class, 'show']);
    Route::get('admin/persons/{person}/graph/summary', [\App\Http\Controllers\Admin\PropertyRegistry\PersonGraphController::class, 'summary']);
});

/*
|--------------------------------------------------------------------------
| Property Portal Routes
|--------------------------------------------------------------------------
*/

Route::group(['prefix' => 'property-portal'], function () {
    // Public authentication routes
    Route::post('login', [\App\Http\Controllers\PropertyPortal\AuthController::class, 'login']);
    
    // Current user/property info (public but checks token manually)
    Route::get('me', [\App\Http\Controllers\PropertyPortal\PropertyPortalPropertyController::class, 'dashboard']);

    // Protected property portal routes (require custom property portal auth)
    Route::group(['middleware' => ['property.portal']], function () {
        // Authentication
        Route::post('logout', [\App\Http\Controllers\PropertyPortal\AuthController::class, 'logout']);
        Route::post('change-pin', [\App\Http\Controllers\PropertyPortal\AuthController::class, 'changePIN']);
        
        // Property Management
        Route::get('properties/{property}', [\App\Http\Controllers\PropertyPortal\PropertyPortalPropertyController::class, 'show']);
        Route::get('properties/{property}/summary', [\App\Http\Controllers\PropertyPortal\PropertyPortalPropertyController::class, 'summary']);

        // Standalone Private House Subsystem Routes (Replaced by PropertyPortalPropertyController)
        // Route::get('private-house', [\App\Http\Controllers\PropertyPortal\PrivateHouse\PrivateHousePortalController::class, 'show']);
        // Route::post('private-house/scenario', [\App\Http\Controllers\PropertyPortal\PrivateHouse\PrivateHousePortalController::class, 'updateScenario']);

        // Resident Management
        Route::get('properties/{property}/residents', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'index']);
        Route::get('properties/{property}/residents/{residentRequest}', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'show']);
        Route::post('properties/{property}/residents', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'storeMultiple']);
        Route::delete('properties/{property}/residents/{residentRequest}', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'destroy']);

        // Sprint 6.8: Member detail + request tracking endpoints
        Route::get('properties/{property}/members', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'index']);
        Route::post('properties/{property}/members', [\App\Http\Controllers\PropertyPortal\ResidentController::class, 'storeMultiple']);
        Route::get('properties/{property}/members/{membership}', [\App\Http\Controllers\PropertyPortal\MemberDetailController::class, 'show']);
        Route::get('properties/{property}/requests', [\App\Http\Controllers\PropertyPortal\MemberDetailController::class, 'requests']);

        // Household Management
        Route::get('properties/{property}/household', [\App\Http\Controllers\PropertyPortal\PropertyPortalHouseholdController::class, 'show']);
        Route::put('properties/{property}/household', [\App\Http\Controllers\PropertyPortal\PropertyPortalHouseholdController::class, 'update']);

        // Digital ID Management
        Route::get('properties/{property}/digital-ids', [\App\Http\Controllers\PropertyPortal\PropertyPortalDigitalIdController::class, 'index']);
        Route::get('properties/{property}/digital-ids/{digitalId}', [\App\Http\Controllers\PropertyPortal\PropertyPortalDigitalIdController::class, 'show']);
        Route::get('properties/{property}/digital-ids/{digitalId}/print', [\App\Http\Controllers\PropertyPortal\PropertyPortalDigitalIdController::class, 'print']);

        // Legacy routes (kept for backward compatibility)
        Route::post('residents/request', [\App\Http\Controllers\Admin\HouseRegistration\ResidentRequestController::class, 'store']);
        Route::post('residents/batch', [\App\Http\Controllers\Admin\HouseRegistration\ResidentRequestController::class, 'batchStorePortal']);
    });
});

/*
|--------------------------------------------------------------------------
| Published Registry Consumer API v1 (Phase 3B)
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->group(function () {
    Route::middleware('registry.scope:jurisdictions:read')->group(function () {
        Route::get('jurisdictions', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'index'])->name('api.v1.jurisdictions.index');
        Route::get('jurisdictions/search', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'search'])->name('api.v1.jurisdictions.search');
        Route::get('jurisdictions/{publicId}', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'show'])->name('api.v1.jurisdictions.show');
        Route::get('jurisdictions/{publicId}/children', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'children'])->name('api.v1.jurisdictions.children');
        Route::get('jurisdictions/{publicId}/ancestors', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'ancestors'])->name('api.v1.jurisdictions.ancestors');
        Route::get('jurisdiction-types', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'types'])->name('api.v1.jurisdiction-types.index');
    });

    Route::middleware('registry.scope:jurisdictions:resolve')->group(function () {
        Route::post('jurisdictions/resolve-point', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'resolvePoint'])->name('api.v1.jurisdictions.resolve-point');
        Route::get('jurisdictions/{publicId}/resolve', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'resolve'])->name('api.v1.jurisdictions.resolve');
    });

    // resolve-line requires BOTH jurisdictions:resolve AND boundaries:read (all-of)
    // It also carries a dedicated rate limiter (30 req/min per authenticated client)
    Route::middleware([
        'registry.scope:jurisdictions:resolve,boundaries:read',
        'throttle:registry-resolve-line',
    ])->group(function () {
        Route::post('jurisdictions/resolve-line', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'resolveLine'])->name('api.v1.jurisdictions.resolve-line');
    });

    Route::middleware('registry.scope:boundaries:read')->group(function () {
        Route::get('jurisdictions/{publicId}/boundary', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'boundary'])->name('api.v1.jurisdictions.boundary');
    });

    Route::middleware('registry.scope:boundaries:history')->group(function () {
        Route::get('jurisdictions/{publicId}/boundary-versions', [\App\Http\Controllers\Api\V1\JurisdictionApiController::class, 'boundaryVersions'])->name('api.v1.jurisdictions.boundary-versions');
    });
    
    // Deterministic Outbox Change Feed
    Route::middleware('registry.scope:changes:read')->group(function () {
        Route::get('changes', [\App\Http\Controllers\Api\V1\JurisdictionChangeFeedController::class, 'index'])->name('api.v1.changes.index');
    });
});

/*
|--------------------------------------------------------------------------
| OGC API Features Canonical Redirect (Phase 3B Remediation)
| All OGC routes are canonical at root /ogc/..., not /api/ogc/...
|--------------------------------------------------------------------------
*/
Route::any('ogc/{path?}', function (\Illuminate\Http\Request $request, $path = '') {
    $queryString = $request->getQueryString();
    $targetUrl = '/ogc/' . ltrim($path, '/') . ($queryString ? '?' . $queryString : '');
    return redirect($targetUrl, 301);
})->where('path', '.*');

