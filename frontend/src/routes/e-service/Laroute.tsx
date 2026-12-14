import { Routes, Route, Navigate } from "react-router-dom";
import LaLogin from "../../E-service/land_administration/LaLogin";
import ProtectedRoute from '../../E-service/land_administration/ProtectedRoute';
import ProtectedPortalRoute from '../../E-service/land_administration/PropertyPortal/ProtectedPortalRoute';
import LaDashboardLayout from "../../E-service/land_administration/LaDashboardLayout";
import LaDashboard from "../../E-service/land_administration/LaDashboard";
import CategoryList from "../../E-service/land_administration/ServiceCategories/CategoryList";
import ServiceList from "../../E-service/land_administration/Services/ServiceList";
import ServiceFormPage from "../../E-service/land_administration/Services/ServiceFormPage";
import ServiceViewPage from "../../E-service/land_administration/Services/ServiceViewPage";
import DocumentList from "../../E-service/land_administration/Documents/DocumentList";
import AdminApplicationList from "../../E-service/land_administration/Applications/AdminApplicationList";
import AdminApplicationDetail from "../../E-service/land_administration/Applications/AdminApplicationDetail";
import ServiceIntakeFields from "../../E-service/land_administration/Services/ServiceIntakeFields";
import JurisdictionList from "../../E-service/land_administration/PropertyRegistration/Jurisdictions/JurisdictionList";
import JurisdictionDetail from "../../E-service/land_administration/PropertyRegistration/Jurisdictions/JurisdictionDetail";
import JurisdictionForm from "../../E-service/land_administration/PropertyRegistration/Jurisdictions/JurisdictionForm";
import MasterCadastralMapPage from "../../E-service/land_administration/PropertyRegistration/Jurisdictions/MasterCadastralMapPage";
import ChangeOrderList from "../../E-service/land_administration/PropertyRegistration/ChangeOrders/ChangeOrderList";
import ChangeOrderCreatePage from "../../E-service/land_administration/PropertyRegistration/ChangeOrders/ChangeOrderCreatePage";
import ChangeOrderDetailPage from "../../E-service/land_administration/PropertyRegistration/ChangeOrders/ChangeOrderDetailPage";
import TerminalList from "../../E-service/land_administration/PropertyRegistration/TerminalUnits/TerminalList";
import TerminalDetailPage from "../../E-service/land_administration/PropertyRegistration/TerminalUnits/TerminalDetailPage";
import RoadList from "../../E-service/land_administration/PropertyRegistration/Roads/RoadList";
import RoadDetailPage from "../../E-service/land_administration/PropertyRegistration/Roads/RoadDetailPage";
import RoadFormPage from "../../E-service/land_administration/PropertyRegistration/Roads/RoadFormPage";
import RoadTypeManager from "../../E-service/land_administration/PropertyRegistration/Roads/RoadTypeManager";
import PropertyList from "../../E-service/land_administration/PropertyRegistration/Properties/PropertyList";
import PropertyDetailPage from "../../E-service/land_administration/PropertyRegistration/Properties/PropertyDetailPage";
import PropertyFormPage from "../../E-service/land_administration/PropertyRegistration/Properties/PropertyFormPage";
import SubtypeFormPage from "../../E-service/land_administration/PropertyRegistration/Properties/SubtypeFormPage";
import CategoryFormPage from "../../E-service/land_administration/PropertyRegistration/Properties/CategoryFormPage";
import SubtypeSchemaPage from "../../E-service/land_administration/PropertyRegistration/Properties/components/SchemaBuilder/SubtypeSchemaPage";
import FieldEditorPage from "../../E-service/land_administration/PropertyRegistration/Properties/components/SchemaBuilder/FieldEditorPage";
import ConfigurationPage from "../../E-service/land_administration/Configuration/ConfigurationPage";

// ── His pages (from main) ─────────────────────────────────────────────────────
import ResidentList from "../../E-service/land_administration/PropertyRegistration/Residents/ResidentList";
import ResidentFormPage from "../../E-service/land_administration/PropertyRegistration/Residents/ResidentFormPage";
import ResidentDetailPage from "../../E-service/land_administration/PropertyRegistration/Residents/ResidentDetailPage";
import PersonList from "../../E-service/land_administration/PropertyRegistration/Persons/PersonList";
import PersonDetailEnhanced from "../../E-service/land_administration/PropertyRegistration/Persons/PersonDetailEnhanced";
import HouseholdList from "../../E-service/land_administration/PropertyRegistration/Households/HouseholdList";
import DigitalIdsPage from "../../E-service/land_administration/PropertyRegistration/DigitalIds/DigitalIdsPage";
import AdminDigitalIdDetailView from "../../E-service/land_administration/PropertyRegistration/DigitalIds/DigitalIdDetailView";
import SettingsPage from "../../E-service/land_administration/Settings/SettingsPage";
import UsersRolesPage from "../../E-service/land_administration/Admin/UsersRolesPage";
import EnterprisePermissionRoute from "../../E-service/land_administration/Admin/EnterprisePermissionRoute";
import EnterpriseDashboardPage from "../../E-service/land_administration/Admin/EnterpriseDashboardPage";
import EnterpriseRegistryPage from "../../E-service/land_administration/Admin/EnterpriseRegistryPage";
import EnterpriseRegistrationPage from "../../E-service/land_administration/Admin/EnterpriseRegistrationPage";
import EnterpriseDetailPage from "../../E-service/land_administration/Admin/EnterpriseDetailPage";
import EnterpriseVerificationPage from "../../E-service/land_administration/Admin/EnterpriseVerificationPage";
import EnterprisePropertiesPage from "../../E-service/land_administration/Admin/EnterprisePropertiesPage";
import EnterpriseReportsPage from "../../E-service/land_administration/Admin/EnterpriseReportsPage";
import EnterpriseActivityPage from "../../E-service/land_administration/Admin/EnterpriseActivityPage";
import EnterpriseNotificationsPage from "../../E-service/land_administration/Admin/EnterpriseNotificationsPage";
import EnterpriseOrganizationPage from "../../E-service/land_administration/Admin/EnterpriseOrganizationPage";
import EnterpriseAssetsPage from "../../E-service/land_administration/Admin/EnterpriseAssetsPage";
import EnterpriseAssetDetailPage from "../../E-service/land_administration/Admin/EnterpriseAssetDetailPage";

// ── Your pages (owner registration flow) ─────────────────────────────────────
import UnitResidentRegistration from "../../E-service/land_administration/PropertyRegistration/Properties/UnitResidentRegistration";

// ── Verification & ID Issue ──────────────────────────────────────────────────
import VerificationDashboardAdmin from "../../E-service/land_administration/PropertyRegistration/Verification/VerificationDashboard";
import InstitutionalVerificationDashboard from "../../E-service/land_administration/PropertyRegistration/Verification/InstitutionalVerificationDashboard";

// ── Property Portal ──────────────────────────────────────────────────────────
import PropertyLogin from "../../E-service/land_administration/PropertyPortal/PropertyLogin";
import PropertyPortalDashboard from "../../E-service/land_administration/PropertyPortal/PropertyPortalDashboard";
import PublicIdVerification from "../../E-service/land_administration/Public/PublicIdVerification";
import MobilityAnalyticsDashboard from "../../E-service/land_administration/PropertyRegistration/Analytics/MobilityAnalyticsDashboard";
import ResidentManagementPage from "../../E-service/land_administration/PropertyPortal/Residents/ResidentManagementPage";
import SecondaryResidentForm from "../../E-service/land_administration/PropertyPortal/Residents/SecondaryResidentForm";
import PortalResidentDetailView from "../../E-service/land_administration/PropertyPortal/Residents/ResidentDetailView";
import MemberDetailPage from "../../E-service/land_administration/PropertyPortal/Members/MemberDetailPage";
import DigitalIdListPage from "../../E-service/land_administration/PropertyPortal/DigitalIds/DigitalIdListPage";
import PortalDigitalIdDetailView from "../../E-service/land_administration/PropertyPortal/DigitalIds/DigitalIdDetailView";

// ── Admin Secondary Resident Verification ────────────────────────────────────
import VerificationDashboard from "../../E-service/land_administration/Admin/SecondaryResidentVerification/VerificationDashboard";
import RequestDetailView from "../../E-service/land_administration/Admin/SecondaryResidentVerification/RequestDetailView";

// ── Sprint 7: Registry (Person 360, Property 360, Investigation Search, Reports, Audit) ──
import Property360Page from "../../E-service/land_administration/Registry/Property360Page";
import InvestigationSearchPage from "../../E-service/land_administration/Registry/InvestigationSearchPage";
import ReportsPage from "../../E-service/land_administration/Registry/ReportsPage";
import AuditLogPage from "../../E-service/land_administration/Registry/AuditLogPage";
import CityDashboardPage from "../../E-service/land_administration/Registry/CityDashboardPage";
import PopulationSegmentPage from "../../E-service/land_administration/Registry/PopulationSegmentPage";

const Laroute = () => {
  return (
    <Routes>
      <Route path="login" element={<LaLogin />} />
      <Route path="property-login" element={<PropertyLogin />} />
      <Route path="verify/:token" element={<PublicIdVerification />} />
      <Route path="property-portal/public-verify" element={<PublicIdVerification />} />
      <Route path="public-verify" element={<PublicIdVerification />} />

      {/* ── Property Portal Routes (Protected) ──────────────────────────────── */}
      {/*
        Sprint 6E: All category routes map to PropertyPortalDashboard.
        Dashboard reads dashboardType from store to render category-aware UI.
        No more hardcoded 'residential' vs 'institutional' branching.
      */}
      <Route path="property-portal" element={<ProtectedPortalRoute />}>
        {/* Category-aware routes — all serve same dashboard, driven by context */}
        <Route path="residential" element={<PropertyPortalDashboard />} />
        <Route path="educational" element={<PropertyPortalDashboard />} />
        <Route path="commercial" element={<PropertyPortalDashboard />} />
        <Route path="government" element={<PropertyPortalDashboard />} />
        <Route path="healthcare" element={<PropertyPortalDashboard />} />
        <Route path="religious" element={<PropertyPortalDashboard />} />
        <Route path="industrial" element={<PropertyPortalDashboard />} />
        <Route path="agricultural" element={<PropertyPortalDashboard />} />
        <Route path="infrastructure" element={<PropertyPortalDashboard />} />
        {/* Legacy alias — redirects to dashboard */}
        <Route path="institutional" element={<PropertyPortalDashboard />} />
        <Route path="dashboard" element={<PropertyPortalDashboard />} />

        {/* Sprint 6E: 'members' is the generic term — labels come from context */}
        <Route path="members" element={<ResidentManagementPage />} />
        <Route path="members/add" element={<SecondaryResidentForm />} />
        <Route path="members/:membershipId" element={<MemberDetailPage />} />
        {/* Legacy aliases kept for backward compat */}
        <Route path="residents" element={<ResidentManagementPage />} />
        <Route path="residents/add" element={<SecondaryResidentForm />} />
        <Route path="residents/:residentId" element={<PortalResidentDetailView token={null} />} />

        <Route path="digital-ids" element={<DigitalIdListPage />} />
        <Route path="digital-ids/:digitalIdId" element={<PortalDigitalIdDetailView token={null} />} />
        <Route path="register-resident" element={<UnitResidentRegistration />} />
      </Route>

      <Route index element={<Navigate to="dashboard" replace />} />
      <Route
        path="dashboard"
        element={
          <ProtectedRoute>
            <LaDashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<LaDashboard />} />
        <Route path="service-categories" element={<CategoryList />} />
        <Route path="services" element={<ServiceList />} />
        <Route path="services/new" element={<ServiceFormPage />} />
        <Route path="services/:id/view" element={<ServiceViewPage />} />
        <Route path="services/:id/edit" element={<ServiceFormPage />} />
        <Route path="services/:id/intake-fields" element={<ServiceIntakeFields />} />
        <Route path="documents" element={<DocumentList />} />
        <Route path="applications" element={<AdminApplicationList />} />
        <Route path="applications/:id" element={<AdminApplicationDetail />} />
        <Route path="jurisdictions" element={<JurisdictionList />} />
        <Route path="jurisdictions/new" element={<JurisdictionForm />} />
        <Route path="jurisdictions/:id" element={<JurisdictionDetail />} />
        <Route path="jurisdictions/:id/edit" element={<JurisdictionForm />} />
        <Route path="jurisdictions/:id/portal" element={<JurisdictionDetail />} />
        <Route path="change-orders" element={<ChangeOrderList />} />
        <Route path="change-orders/new" element={<ChangeOrderCreatePage />} />
        <Route path="change-orders/:id" element={<ChangeOrderDetailPage />} />
        <Route path="master-map" element={<MasterCadastralMapPage />} />
        <Route path="configuration" element={<ConfigurationPage />} />
        <Route path="boundary-types" element={<ConfigurationPage defaultTab="boundary-types" />} />
        <Route path="roads" element={<RoadList />} />
        <Route path="roads/new" element={<RoadFormPage />} />
        <Route path="roads/:id" element={<RoadDetailPage />} />
        <Route path="roads/:id/edit" element={<RoadFormPage />} />
        <Route path="road-types" element={<RoadTypeManager />} />

        {/* ── Terminal Jurisdictions (Operational Units) ────────────────── */}
        <Route path="terminals" element={<TerminalList />} />
        <Route path="terminals/:publicId" element={<TerminalDetailPage />} />
        {/* Legacy block routes redirected to terminal unit views */}
        <Route path="blocks" element={<Navigate to="/la/dashboard/terminals" replace />} />
        <Route path="blocks/:publicId" element={<Navigate to="/la/dashboard/terminals" replace />} />

        {/* ── Properties & Types ─────────────────────────────────────────── */}
        <Route path="properties" element={<PropertyList />} />
        <Route path="property-types" element={<ConfigurationPage defaultTab="property-types" />} />
        <Route path="property-types/new" element={<SubtypeFormPage />} />
        <Route path="property-types/:id/edit" element={<SubtypeFormPage isEdit={true} />} />
        <Route path="property-categories/new" element={<CategoryFormPage />} />
        <Route path="property-categories/:id/edit" element={<CategoryFormPage isEdit={true} />} />
        <Route path="configuration/property-types/new" element={<SubtypeFormPage />} />
        <Route path="configuration/property-types/:id/edit" element={<SubtypeFormPage isEdit={true} />} />
        <Route path="configuration/property-categories/new" element={<CategoryFormPage />} />
        <Route path="configuration/property-categories/:id/edit" element={<CategoryFormPage isEdit={true} />} />
        <Route path="property-types/:id/fields" element={<SubtypeSchemaPage />} />
        <Route path="property-types/:typeId/fields/new" element={<FieldEditorPage />} />
        <Route path="property-types/:typeId/fields/bulk" element={<FieldEditorPage />} />
        <Route path="property-types/:typeId/fields/:fieldId/edit" element={<FieldEditorPage />} />
        <Route path="configuration/property-types/:id/fields" element={<SubtypeSchemaPage />} />
        <Route path="configuration/property-types/:typeId/fields/new" element={<FieldEditorPage />} />
        <Route path="configuration/property-types/:typeId/fields/bulk" element={<FieldEditorPage />} />
        <Route path="configuration/property-types/:typeId/fields/:fieldId/edit" element={<FieldEditorPage />} />
        <Route path="properties/new" element={<PropertyFormPage />} />
        <Route path="properties/:id" element={<PropertyDetailPage />} />
        <Route path="properties/:id/edit" element={<PropertyFormPage />} />

        {/* ── Owner registration routes (yours) ──────────────────────────── */}
        <Route path="properties/:id/register-resident" element={<UnitResidentRegistration />} />

        {/* ── Resident module (his pages) ─────────────────────────────────── */}
        <Route path="residents" element={<ResidentList />} />
        <Route path="residents/new" element={<ResidentFormPage />} />
        <Route path="residents/:id" element={<ResidentDetailPage />} />
        <Route path="residents/:id/edit" element={<ResidentFormPage />} />
        <Route path="persons" element={<PersonList />} />
        <Route path="persons/:id" element={<PersonDetailEnhanced />} />
        <Route path="households" element={<HouseholdList />} />
        <Route path="digital-ids" element={<DigitalIdsPage />} />
        <Route path="digital-ids/:id" element={<AdminDigitalIdDetailView />} />
        <Route path="digital-identities" element={<DigitalIdsPage />} />
        <Route path="digital-identities/:id" element={<AdminDigitalIdDetailView />} />
        {/* ── Verification & ID Issue ─────────────────────────────────────── */}
        <Route path="verification" element={<VerificationDashboardAdmin />} />
        <Route path="institutional-verification" element={<InstitutionalVerificationDashboard />} />
        <Route path="mobility-analytics" element={<MobilityAnalyticsDashboard />} />

        {/* ── Secondary Resident Verification ─────────────────────────────── */}
        <Route path="secondary-residents" element={<VerificationDashboard />} />
        <Route path="secondary-residents/pending" element={<VerificationDashboard />} />
        <Route path="secondary-residents/:requestId" element={<RequestDetailView token={null} />} />

        {/* ── Sprint 7: Registry Operations ──────────────────────────────── */}
        <Route path="city-dashboard" element={<CityDashboardPage />} />
        <Route path="population/:segment" element={<PopulationSegmentPage />} />
        <Route path="investigation" element={<InvestigationSearchPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="audit-log" element={<AuditLogPage />} />
        <Route path="users" element={<UsersRolesPage />} />

        {/* ── Enterprises ────────────────────────────────────────────────── */}
        <Route path="enterprises" element={<EnterprisePermissionRoute permission="view_dashboard"><EnterpriseDashboardPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/registry" element={<EnterprisePermissionRoute permission="view_records"><EnterpriseRegistryPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/new" element={<EnterprisePermissionRoute permission="register"><EnterpriseRegistrationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/registry/:id" element={<EnterprisePermissionRoute permission="view_records"><EnterpriseDetailPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/registry/:id/edit" element={<EnterprisePermissionRoute permission="edit"><EnterpriseRegistrationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/verification" element={<EnterprisePermissionRoute permission="verify"><EnterpriseVerificationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/users" element={<Navigate to="/la/dashboard/enterprises/registry" replace />} />
        <Route path="enterprises/properties" element={<EnterprisePermissionRoute permission="view_records"><EnterprisePropertiesPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/reports" element={<EnterprisePermissionRoute permission="view_reports"><EnterpriseReportsPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/activity" element={<EnterprisePermissionRoute permission="view_activity"><EnterpriseActivityPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/notifications" element={<EnterprisePermissionRoute permission="view_records"><EnterpriseNotificationsPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/organization/:unitId/users" element={<EnterprisePermissionRoute permission="view_units"><EnterpriseOrganizationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/organization/:unitId" element={<EnterprisePermissionRoute permission="view_units"><EnterpriseOrganizationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/organization/:unitId/edit" element={<EnterprisePermissionRoute permission="view_units"><EnterpriseOrganizationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/organization/create" element={<EnterprisePermissionRoute permission="view_units"><EnterpriseOrganizationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/organization" element={<EnterprisePermissionRoute permission="view_units"><EnterpriseOrganizationPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/assets/:assetId" element={<EnterprisePermissionRoute permission="view_assets"><EnterpriseAssetDetailPage /></EnterprisePermissionRoute>} />
        <Route path="enterprises/assets" element={<EnterprisePermissionRoute permission="view_assets"><EnterpriseAssetsPage /></EnterprisePermissionRoute>} />

        {/* ── Property 360 profile (accessible from property detail tab) ── */}
        <Route path="properties/:id/profile" element={<Property360Page />} />

        {/* ── Aliases ─────────────────────────────────────────────────────── */}
        <Route path="house-owners" element={<PropertyList />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="houses" element={<Navigate to="/la/dashboard/properties" replace />} />
        <Route path="houses/:id" element={<Navigate to="/la/dashboard/properties" replace />} />
      </Route>
    </Routes>
  );
};

export default Laroute;
