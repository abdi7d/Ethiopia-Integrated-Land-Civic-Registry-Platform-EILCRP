import api from '../api';
import type { PaginatedResponse } from './pagination';
import type { Jurisdiction } from './jurisdictions';

export type EnterpriseStatus =
  | 'draft'
  | 'pending_verification'
  | 'verified'
  | 'active'
  | 'suspended'
  | 'rejected'
  | 'archived';

export type EnterpriseRole =
  | 'enterprise_administrator'
  | 'registration_officer'
  | 'verification_officer'
  | 'data_entry_officer'
  | 'report_officer'
  | 'auditor';

export interface EnterprisePermissions {
  view_dashboard: boolean;
  view_records: boolean;
  register: boolean;
  edit: boolean;
  submit: boolean;
  verify: boolean;
  manage_users: boolean;
  manage_representatives: boolean;
  manage_documents: boolean;
  manage_properties: boolean;
  view_reports: boolean;
  view_activity: boolean;
  manage_status: boolean;
  archive: boolean;
  view_units: boolean;
  manage_units: boolean;
  view_assets: boolean;
  manage_assets: boolean;
  view_asset_locations: boolean;
  manage_asset_locations: boolean;
  verify_assets: boolean;
}

export interface Enterprise {
  id: number;
  public_id: string;
  enterprise_number: string;
  name: string;
  trade_name: string | null;
  registration_number: string | null;
  enterprise_type: string | null;
  business_category: string | null;
  industry: string | null;
  description: string | null;
  business_activities: string | null;
  established_at: string | null;
  registration_date: string | null;
  legal_entity_type: string | null;
  business_license_number: string | null;
  tax_identification_number: string | null;
  registration_authority: string | null;
  legal_status: string | null;
  official_email: string | null;
  phone_number: string | null;
  alternative_phone: string | null;
  website: string | null;
  jurisdiction_public_id: string;
  jurisdiction: { id: number; public_id: string; name: string } | null;
  specific_address: string | null;
  latitude: string | null;
  longitude: string | null;
  status: EnterpriseStatus;
  registered_by: { id: number; name: string } | null;
  verified_by?: { id: number; name: string } | null;
  submitted_at: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
  representatives?: EnterpriseRepresentative[];
  documents?: EnterpriseDocument[];
  verifications?: EnterpriseVerification[];
  property_associations?: EnterprisePropertyAssociation[];
  users?: EnterpriseUserMembership[];
  activity?: EnterpriseActivity[];
  permissions?: Partial<EnterprisePermissions>;
}

export type EnterprisePayload = Pick<Enterprise, 'name' | 'jurisdiction_public_id'> &
  Partial<Omit<Enterprise, 'id' | 'public_id' | 'enterprise_number' | 'name' | 'jurisdiction_public_id' | 'jurisdiction' | 'status' | 'registered_by' | 'verified_by' | 'submitted_at' | 'verified_at' | 'created_at' | 'updated_at'>>;

export interface EnterpriseFilters {
  search?: string;
  status?: EnterpriseStatus;
  business_category?: string;
  jurisdiction_public_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
  sort?: 'name' | 'enterprise_number' | 'status' | 'created_at';
  direction?: 'asc' | 'desc';
}

export interface EnterpriseRepresentative {
  id: number;
  person_id: number | null;
  name: string;
  representative_type: string;
  position: string | null;
  email: string | null;
  phone: string | null;
  ownership_share: string | null;
  is_primary: boolean;
  is_active: boolean;
  linked_person?: { id: number; name: string } | null;
}

export interface EnterpriseDocument {
  id: number;
  document_type: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  status: 'pending' | 'accepted' | 'rejected';
  review_remarks: string | null;
  created_at: string;
}

export interface EnterpriseVerification {
  id: number;
  status: string;
  checklist: Record<string, boolean> | null;
  remarks: string | null;
  rejection_reason: string | null;
  submitted_at: string;
  decided_at: string | null;
  submitted_by?: { id: number; name: string } | null;
  decided_by?: { id: number; name: string } | null;
}

export interface EnterprisePropertyAssociation {
  id: number;
  organizational_unit_id?: number | null;
  property_id: number;
  relationship_type: 'ownership' | 'lease' | 'occupancy' | 'other';
  legal_reference: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: string;
  notes: string | null;
  property?: {
    id: number;
    full_code: string;
    property_number: number;
    status: string;
    jurisdiction?: string | { id: number; public_id: string; name: string } | null;
    latitude: string | null;
    longitude: string | null;
    verified_at?: string | null;
    verification_status?: string;
  } | null;
}

export interface EnterpriseOrganizationalUnit {
  id: number;
  public_id: string;
  enterprise_id: number;
  enterprise_name?: string;
  enterprise_number?: string;
  parent_id: number | null;
  unit_code: string;
  name: string;
  unit_type: string;
  status: 'active' | 'inactive' | 'closed';
  description: string | null;
  email: string | null;
  phone: string | null;
  jurisdiction_public_id: string | null;
  jurisdiction: { public_id: string; name: string; type: string; full_path?: string | null } | null;
  road: { id: number; name: string; road_type: string; code: string | null } | null;
  specific_address: string | null;
  latitude: string | null;
  longitude: string | null;
  effective_from: string | null;
  effective_to: string | null;
  parent: { id: number; name: string; unit_code: string } | null;
  served_jurisdictions: Array<{ public_id: string; name: string; type: string; is_primary: boolean }>;
  permissions: {
    manage_units: boolean;
    manage_users: boolean;
    manage_properties: boolean;
    view_activity: boolean;
    view_assets: boolean;
    manage_assets: boolean;
    view_asset_locations: boolean;
    manage_asset_locations: boolean;
    verify_assets: boolean;
  };
}

export interface EnterpriseOrganizationalUnitPayload {
  parent_id?: number | null;
  unit_code: string;
  name: string;
  unit_type: string;
  status?: EnterpriseOrganizationalUnit['status'];
  description?: string | null;
  email?: string | null;
  phone?: string | null;
  manager_user_id?: number | null;
  manager_person_id?: number | null;
  jurisdiction_public_id?: string | null;
  road_id?: number | null;
  specific_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  effective_from?: string | null;
  effective_to?: string | null;
  served_jurisdiction_public_ids?: string[];
}

export interface EnterpriseAsset {
  id: number;
  public_id: string;
  enterprise_id: number;
  organizational_unit_id: number | null;
  organizational_unit: { id: number; name: string; unit_code: string; unit_type: string } | null;
  asset_number: string;
  asset_type: string;
  name: string;
  status: string;
  serial_number: string | null;
  jurisdiction: { public_id: string; name: string } | null;
  road: { id: number; name: string; code: string | null } | null;
  property: { id: number; full_code: string; property_number: number; status: string } | null;
  specific_address: string | null;
  latitude: string | null;
  longitude: string | null;
  technical_details: Record<string, unknown> | null;
  source_name: string | null;
  source_url: string | null;
  verification_status: string;
  commissioned_at: string | null;
  retired_at: string | null;
}

export interface EnterpriseAssetPayload {
  organizational_unit_id?: number | null;
  asset_number: string;
  asset_type: string;
  name: string;
  status?: string;
  serial_number?: string | null;
  jurisdiction_public_id: string;
  road_id?: number | null;
  property_id?: number | null;
  specific_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  technical_details?: Record<string, unknown> | null;
  source_name?: string | null;
  source_url?: string | null;
  verification_status?: string;
  commissioned_at?: string | null;
  retired_at?: string | null;
}

export interface EnterpriseUserMembership {
  id: number;
  user: { id: number; name: string; email: string; is_active?: boolean } | null;
  role: EnterpriseRole;
  is_active: boolean;
  created_at: string;
}

export interface EnterpriseActivity {
  id: number;
  action: string;
  enterprise_id?: number;
  actor?: string;
  model_id?: number;
  user?: { id: number; name: string } | null;
  created_at: string;
  details?: Record<string, unknown> | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
}

export interface EnterpriseNotification {
  id: number;
  enterprise_id: number;
  enterprise_name: string | null;
  enterprise_number: string | null;
  event_type: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

export interface EnterpriseDashboard {
  totals: {
    registered: number;
    active: number;
    pending: number;
    verified: number;
    suspended: number;
    rejected: number;
    organizational_units: number;
    assets: number;
  };
  by_category: Array<{ label: string; total: number }>;
  by_jurisdiction: Array<{ label: string; total: number }>;
  registration_trend: Array<{ month: string; total: number }>;
  verification_trend: Array<{ month: string; total: number }>;
  recent_enterprises: Enterprise[];
  recent_activity: EnterpriseActivity[];
}

export const enterpriseApi = {
  permissions: async (): Promise<EnterprisePermissions> => {
    const { data } = await api.get('/admin/enterprises/permissions');
    return data.data;
  },
  jurisdictions: async (): Promise<Jurisdiction[]> => {
    const { data } = await api.get('/admin/enterprises/jurisdictions');
    return data.data;
  },
  assignedUnits: async (): Promise<EnterpriseOrganizationalUnit[]> => {
    const { data } = await api.get('/admin/enterprises/organizational-units/assigned');
    return data.data;
  },
  organizationalUnits: async (id: number): Promise<EnterpriseOrganizationalUnit[]> => {
    const { data } = await api.get(`/admin/enterprises/${id}/organizational-units`);
    return data.data;
  },
  createOrganizationalUnit: async (id: number, payload: EnterpriseOrganizationalUnitPayload): Promise<EnterpriseOrganizationalUnit> => {
    const { data } = await api.post(`/admin/enterprises/${id}/organizational-units`, payload);
    return data.data;
  },
  updateOrganizationalUnit: async (id: number, unitId: number, payload: Partial<EnterpriseOrganizationalUnitPayload>) => {
    const { data } = await api.put(`/admin/enterprises/${id}/organizational-units/${unitId}`, payload);
    return data.data as EnterpriseOrganizationalUnit;
  },
  closeOrganizationalUnit: async (id: number, unitId: number) => {
    await api.delete(`/admin/enterprises/${id}/organizational-units/${unitId}`);
  },
  unitProperties: async (id: number, unitId: number): Promise<EnterprisePropertyAssociation[]> => {
    const { data } = await api.get(`/admin/enterprises/${id}/organizational-units/${unitId}/properties`);
    return data.data;
  },
  attachUnitProperty: async (id: number, unitId: number, payload: {
    property_id: number;
    relationship_type: EnterprisePropertyAssociation['relationship_type'];
    legal_reference?: string;
    starts_at?: string;
    ends_at?: string;
    notes?: string;
  }) => {
    const { data } = await api.post(`/admin/enterprises/${id}/organizational-units/${unitId}/properties`, payload);
    return data.data as EnterprisePropertyAssociation;
  },
  endUnitProperty: async (id: number, unitId: number, associationId: number) => {
    await api.delete(`/admin/enterprises/${id}/organizational-units/${unitId}/properties/${associationId}`);
  },
  searchUnitProperties: async (id: number, unitId: number, search: string) => {
    const { data } = await api.get(`/admin/enterprises/${id}/organizational-units/${unitId}/properties/search`, { params: { search } });
    return data.data as Array<{ id: number; full_code: string; property_number: number; status: string; jurisdiction: string | null; road: string | null }>;
  },
  unitRoads: async (id: number, unitId: number) => {
    const { data } = await api.get(`/admin/enterprises/${id}/organizational-units/${unitId}/roads`);
    return data.data as Array<{ id: number; name: string; code: string | null; road_type: string; jurisdiction_public_id: string }>;
  },
  unitUsers: async (id: number, unitId: number) => {
    const { data } = await api.get(`/admin/enterprises/${id}/organizational-units/${unitId}/users`);
    return data.data as {
      members: Array<{ id: number; user: { id: number; name: string; email: string } | null; role: EnterpriseRole; is_active: boolean }>;
      available_users: Array<{ id: number; name: string; email: string }>;
      assignable_roles: EnterpriseRole[];
    };
  },
  assignUnitUser: async (id: number, unitId: number, user_id: number, role: EnterpriseRole) => {
    const { data } = await api.post(`/admin/enterprises/${id}/organizational-units/${unitId}/users`, { user_id, role });
    return data.data;
  },
  deactivateUnitUser: async (id: number, unitId: number, membershipId: number) => {
    await api.delete(`/admin/enterprises/${id}/organizational-units/${unitId}/users/${membershipId}`);
  },
  assets: async (id: number, filters: { search?: string; asset_type?: string; status?: string; organizational_unit_id?: number; page?: number; per_page?: number } = {}): Promise<PaginatedResponse<EnterpriseAsset>> => {
    const { data } = await api.get(`/admin/enterprises/${id}/assets`, { params: filters });
    return { data: data.data, meta: data.meta };
  },
  asset: async (id: number, assetId: number): Promise<EnterpriseAsset> => {
    const { data } = await api.get(`/admin/enterprises/${id}/assets/${assetId}`);
    return data.data as EnterpriseAsset;
  },
  createAsset: async (id: number, payload: EnterpriseAssetPayload) => {
    const { data } = await api.post(`/admin/enterprises/${id}/assets`, payload);
    return data.data as EnterpriseAsset;
  },
  updateAsset: async (id: number, assetId: number, payload: Partial<EnterpriseAssetPayload>) => {
    const { data } = await api.put(`/admin/enterprises/${id}/assets/${assetId}`, payload);
    return data.data as EnterpriseAsset;
  },
  verifyAsset: async (id: number, assetId: number, verification_status: 'verified' | 'needs_review') => {
    const { data } = await api.post(`/admin/enterprises/${id}/assets/${assetId}/verification`, { verification_status });
    return data.data as EnterpriseAsset;
  },
  dashboard: async (): Promise<EnterpriseDashboard> => {
    const { data } = await api.get('/admin/enterprises/dashboard');
    return data.data;
  },
  list: async (filters: EnterpriseFilters = {}): Promise<PaginatedResponse<Enterprise>> => {
    const { data } = await api.get('/admin/enterprises', { params: filters });
    return { data: data.data, meta: data.meta };
  },
  show: async (id: number): Promise<Enterprise> => {
    const { data } = await api.get(`/admin/enterprises/${id}`);
    return data.data;
  },
  create: async (payload: EnterprisePayload): Promise<Enterprise> => {
    const { data } = await api.post('/admin/enterprises', payload);
    return data.data;
  },
  update: async (id: number, payload: EnterprisePayload): Promise<Enterprise> => {
    const { data } = await api.put(`/admin/enterprises/${id}`, payload);
    return data.data;
  },
  submit: async (id: number): Promise<Enterprise> => {
    const { data } = await api.post(`/admin/enterprises/${id}/submit`);
    return data.data;
  },
  setStatus: async (id: number, status: EnterpriseStatus): Promise<Enterprise> => {
    const { data } = await api.post(`/admin/enterprises/${id}/status`, { status });
    return data.data;
  },
  verificationQueue: async (page = 1): Promise<PaginatedResponse<Enterprise>> => {
    const { data } = await api.get('/admin/enterprises/verification', { params: { page } });
    return { data: data.data, meta: data.meta };
  },
  decide: async (id: number, payload: {
    decision: 'approve' | 'reject';
    remarks?: string;
    rejection_reason?: string;
    checklist?: Record<string, boolean>;
  }): Promise<Enterprise> => {
    const { data } = await api.post(`/admin/enterprises/${id}/verification-decision`, payload);
    return data.data;
  },
  representatives: async (id: number): Promise<EnterpriseRepresentative[]> => {
    const { data } = await api.get(`/admin/enterprises/${id}/representatives`);
    return data.data;
  },
  people: async (id: number, search: string): Promise<Array<{ id: number; name: string; email: string | null; phone: string | null }>> => {
    const { data } = await api.get(`/admin/enterprises/${id}/people`, { params: { search } });
    return data.data;
  },
  addRepresentative: async (id: number, payload: Partial<EnterpriseRepresentative> & { name: string; representative_type: string }) => {
    const { data } = await api.post(`/admin/enterprises/${id}/representatives`, payload);
    return data.data as EnterpriseRepresentative;
  },
  updateRepresentative: async (id: number, representativeId: number, payload: Partial<EnterpriseRepresentative>) => {
    const { data } = await api.put(`/admin/enterprises/${id}/representatives/${representativeId}`, payload);
    return data.data as EnterpriseRepresentative;
  },
  deactivateRepresentative: async (id: number, representativeId: number) => {
    await api.delete(`/admin/enterprises/${id}/representatives/${representativeId}`);
  },
  users: async (id: number) => {
    const { data } = await api.get(`/admin/enterprises/${id}/users`);
    return data.data as {
      members: EnterpriseUserMembership[];
      available_users: Array<{ id: number; name: string; email: string }>;
      assignable_roles: EnterpriseRole[];
    };
  },
  assignUser: async (id: number, user_id: number, role: EnterpriseRole) => {
    const { data } = await api.post(`/admin/enterprises/${id}/users`, { user_id, role });
    return data.data;
  },
  deactivateUser: async (id: number, membershipId: number) => {
    await api.delete(`/admin/enterprises/${id}/users/${membershipId}`);
  },
  propertySearch: async (search: string): Promise<Array<{ id: number; full_code: string; property_number: number; status: string; jurisdiction: string | null; latitude: string | null; longitude: string | null; verified_at: string | null; verification_status: string }>> => {
    const { data } = await api.get('/admin/enterprises/properties/search', { params: { search } });
    return data.data;
  },
  propertyAssociations: async (id: number): Promise<EnterprisePropertyAssociation[]> => {
    const { data } = await api.get(`/admin/enterprises/${id}/properties`);
    return data.data;
  },
  attachProperty: async (id: number, payload: {
    property_id: number;
    relationship_type: EnterprisePropertyAssociation['relationship_type'];
    legal_reference?: string;
    starts_at?: string;
    ends_at?: string;
    notes?: string;
  }) => {
    const { data } = await api.post(`/admin/enterprises/${id}/properties`, payload);
    return data.data as EnterprisePropertyAssociation;
  },
  detachProperty: async (id: number, associationId: number) => {
    await api.delete(`/admin/enterprises/${id}/properties/${associationId}`);
  },
  uploadDocument: async (id: number, document_type: string, file: File) => {
    const formData = new FormData();
    formData.append('document_type', document_type);
    formData.append('file', file);
    const { data } = await api.post(`/admin/enterprises/${id}/documents`, formData);
    return data.data as EnterpriseDocument;
  },
  downloadDocument: async (id: number, documentId: number): Promise<Blob> => {
    const { data } = await api.get(`/admin/enterprises/${id}/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return data;
  },
  reviewDocument: async (id: number, documentId: number, status: 'accepted' | 'rejected', remarks?: string) => {
    const { data } = await api.post(`/admin/enterprises/${id}/documents/${documentId}/review`, { status, remarks });
    return data.data as EnterpriseDocument;
  },
  reports: async (filters: EnterpriseFilters = {}): Promise<PaginatedResponse<Enterprise>> => {
    const { data } = await api.get('/admin/enterprises/reports', { params: filters });
    return { data: data.data, meta: data.meta };
  },
  exportReports: async (filters: EnterpriseFilters = {}): Promise<Blob> => {
    const { data } = await api.get('/admin/enterprises/reports/export', { params: filters, responseType: 'blob' });
    return data;
  },
  activity: async (id: number, page = 1): Promise<PaginatedResponse<EnterpriseActivity>> => {
    const { data } = await api.get(`/admin/enterprises/${id}/activity`, { params: { page } });
    return { data: data.data, meta: data.meta };
  },
  notifications: async (page = 1): Promise<PaginatedResponse<EnterpriseNotification>> => {
    const { data } = await api.get('/admin/enterprises/notifications', { params: { page } });
    return { data: data.data, meta: data.meta };
  },
  markNotificationRead: async (notificationId: number): Promise<void> => {
    await api.post(`/admin/enterprises/notifications/${notificationId}/read`);
  },
};
