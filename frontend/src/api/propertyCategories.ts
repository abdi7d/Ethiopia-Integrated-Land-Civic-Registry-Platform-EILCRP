import api from '../api';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PropertyTypeItem {
  id: number;
  code: string;
  name: string;
  name_am?: string | null;
  name_om?: string | null;
}

export interface PropertyCategory {
  id: number;
  code: string;
  name: string;
  name_am?: string | null;
  name_om?: string | null;
  sort_order: number;
  is_active: boolean;
  property_types: PropertyTypeItem[];
}

export interface PropertyType {
  id: number;
  code: string;
  name: string;
  name_am?: string | null;
  name_om?: string | null;
  description: string | null;
  description_am?: string | null;
  description_om?: string | null;
  is_active: boolean;
  supports_units: boolean;
  generates_residency_ledger?: boolean;
  requires_title_deed?: boolean;
  verification_workflow?: 'standard_crosscheck' | 'institutional_principal' | 'mixed_use_dual';
  default_units: Array<{
    unit_number: string;
    unit_type: 'residential' | 'commercial' | 'storage' | 'mixed';
    floor_number: number | null;
    area_sqm: number | null;
  }>;
  sort_order: number;
  schema_version: number;
  category_id?: number;
  category: {
    id: number;
    code: string;
    name: string;
    name_am?: string | null;
    name_om?: string | null;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface PropertyTypeFormSchema {
  type: {
    id: number;
    code: string;
    name: string;
    name_am?: string | null;
    name_om?: string | null;
    description: string | null;
    description_am?: string | null;
    description_om?: string | null;
    schema_version: number;
    supports_units: boolean;
    generates_residency_ledger?: boolean;
    requires_title_deed?: boolean;
    verification_workflow?: string;
    default_units: Array<{
      unit_number: string;
      unit_type: 'residential' | 'commercial' | 'storage' | 'mixed';
      floor_number: number | null;
      area_sqm: number | null;
    }>;
    category: { id: number; code: string; name: string; name_am?: string | null; name_om?: string | null } | null;
  };
  sections: Array<{
    id: number;
    section_key: string;
    label: string;
    label_am?: string | null;
    label_om?: string | null;
    sort_order: number;
    fields: PropertyTypeFieldDef[];
  }>;
  unsectioned_fields: PropertyTypeFieldDef[];
}

export interface PropertyTypeFieldDef {
  id: number;
  field_code: string;
  label: string;
  label_am?: string | null;
  label_om?: string | null;
  field_type: string;
  placeholder: string | null;
  placeholder_am?: string | null;
  placeholder_om?: string | null;
  help_text: string | null;
  help_text_am?: string | null;
  help_text_om?: string | null;
  is_required: boolean;
  is_searchable?: boolean;
  is_public: boolean;
  options: Array<{ value: string; label: string; label_am?: string | null; label_om?: string | null }> | null;
  validation_rules: Record<string, unknown> | null;
  conditional_logic: {
    show_when?: {
      field: string;
      operator: string;
      value: unknown;
    };
  } | null;
  sort_order: number;
  // Extended fields returned by the fields endpoint
  section_id?: number | null;
  target_group?: 'property_specs' | 'stakeholder_profile';
  section?: { id: number; section_key: string; label: string; label_am?: string | null; label_om?: string | null } | null;
  is_active?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const propertyCategoryApi = {
  /**
   * GET /admin/property-categories
   * Returns all categories (pass active_only=true for dropdowns).
   */
  getAll: async (activeOnly = false): Promise<PropertyCategory[]> => {
    const { data } = await api.get('/admin/property-categories', {
      params: activeOnly ? { active_only: 1 } : {},
    });
    return data.data;
  },

  /** POST /admin/property-categories */
  createCategory: async (payload: { code: string; name: string; name_am?: string | null; name_om?: string | null; sort_order?: number; is_active?: boolean }): Promise<PropertyCategory> => {
    const { data } = await api.post('/admin/property-categories', payload);
    return data.data;
  },

  /** PUT /admin/property-categories/{id} */
  updateCategory: async (id: number, payload: { name?: string; name_am?: string | null; name_om?: string | null; sort_order?: number; is_active?: boolean }): Promise<PropertyCategory> => {
    const { data } = await api.put(`/admin/property-categories/${id}`, payload);
    return data.data;
  },

  /** DELETE /admin/property-categories/{id} */
  deleteCategory: async (id: number): Promise<void> => {
    await api.delete(`/admin/property-categories/${id}`);
  },

  /**
   * GET /admin/property-types
   * Returns all property types, optionally filtered.
   */
  getTypes: async (params?: { category_id?: number; is_active?: boolean }): Promise<PropertyType[]> => {
    const { data } = await api.get('/admin/property-types', { params });
    return data.data;
  },

  /**
   * POST /admin/property-types
   * Create a new property type.
   */
  createType: async (payload: {
    property_category_id?: number;
    category_id?: number;
    code: string;
    name: string;
    name_am?: string | null;
    name_om?: string | null;
    description?: string | null;
    description_am?: string | null;
    description_om?: string | null;
    is_active?: boolean;
    supports_units?: boolean;
    generates_residency_ledger?: boolean;
    requires_title_deed?: boolean;
    verification_workflow?: string;
    default_units?: Array<{ unit_number: string; unit_type: string; floor_number?: number | null; area_sqm?: number | null }>;
    sort_order?: number;
  }): Promise<PropertyType> => {
    const body = {
      ...payload,
      property_category_id: payload.property_category_id ?? payload.category_id,
    };
    const { data } = await api.post('/admin/property-types', body);
    return data.data;
  },

  /**
   * PUT /admin/property-types/{id}
   * Update a property type.
   */
  updateType: async (id: number, payload: {
    property_category_id?: number;
    category_id?: number;
    code?: string;
    name?: string;
    name_am?: string | null;
    name_om?: string | null;
    description?: string | null;
    description_am?: string | null;
    description_om?: string | null;
    is_active?: boolean;
    supports_units?: boolean;
    generates_residency_ledger?: boolean;
    requires_title_deed?: boolean;
    verification_workflow?: string;
    default_units?: Array<{ unit_number: string; unit_type: string; floor_number?: number | null; area_sqm?: number | null }> | null;
    sort_order?: number;
  }): Promise<PropertyType> => {
    const body = {
      ...payload,
      property_category_id: payload.property_category_id ?? payload.category_id,
    };
    const { data } = await api.put(`/admin/property-types/${id}`, body);
    return data.data;
  },

  /**
   * DELETE /admin/property-types/{id}
   * Soft-delete a property type.
   */
  deleteType: async (id: number): Promise<void> => {
    await api.delete(`/admin/property-types/${id}`);
  },

  /**
   * GET /admin/property-types/{id}/form-schema
   * Returns the full dynamic form schema for a property type.
   */
  getFormSchema: async (propertyTypeId: number): Promise<PropertyTypeFormSchema> => {
    const { data } = await api.get(`/admin/property-types/${propertyTypeId}/form-schema`);
    return data.data;
  },

  /**
   * GET /admin/property-types/{id}/fields
   * Returns all fields for a property type (including inactive).
   */
  getFields: async (propertyTypeId: number): Promise<PropertyTypeFieldDef[]> => {
    const { data } = await api.get(`/admin/property-types/${propertyTypeId}/fields`);
    return data.data;
  },

  /**
   * POST /admin/property-types/{id}/fields
   * Add a new field to a property type.
   */
  createField: async (propertyTypeId: number, payload: Partial<PropertyTypeFieldDef> & {
    field_code: string;
    label: string;
    field_type: string;
  }): Promise<PropertyTypeFieldDef> => {
    const { data } = await api.post(`/admin/property-types/${propertyTypeId}/fields`, payload);
    return data.data;
  },

  /**
   * PUT /admin/property-types/{id}/fields/{fieldId}
   * Update a field definition.
   */
  updateField: async (propertyTypeId: number, fieldId: number, payload: Partial<PropertyTypeFieldDef>): Promise<PropertyTypeFieldDef> => {
    const { data } = await api.put(`/admin/property-types/${propertyTypeId}/fields/${fieldId}`, payload);
    return data.data;
  },

  /**
   * DELETE /admin/property-types/{id}/fields/{fieldId}
   * Soft-delete a field.
   */
  deleteField: async (propertyTypeId: number, fieldId: number): Promise<void> => {
    await api.delete(`/admin/property-types/${propertyTypeId}/fields/${fieldId}`);
  },

  /**
   * GET /admin/property-types/{id}/global-library
   * Returns all global fields defined across all property types not yet associated with this type.
   */
  getGlobalLibrary: async (propertyTypeId: number): Promise<PropertyTypeFieldDef[]> => {
    const { data } = await api.get(`/admin/property-types/${propertyTypeId}/global-library`);
    return data.data;
  },

  /**
   * POST /admin/property-types/{id}/attach-global-field
   * Enable/reuse a global field for this property type.
   */
  attachGlobalField: async (propertyTypeId: number, payload: { field_code: string; section_id?: number | null; is_required?: boolean; is_active?: boolean }): Promise<PropertyTypeFieldDef> => {
    const { data } = await api.post(`/admin/property-types/${propertyTypeId}/attach-global-field`, payload);
    return data.data;
  },

  /**
   * GET /admin/property-types/{id}/sections
   */
  getSections: async (propertyTypeId: number): Promise<Array<{
    id: number; section_key: string; label: string; sort_order: number; is_active: boolean;
  }>> => {
    const { data } = await api.get(`/admin/property-types/${propertyTypeId}/sections`);
    return data.data;
  },

  /**
   * POST /admin/property-types/{id}/sections
   */
  /**
   * POST /admin/property-types/{id}/sections
   */
  createSection: async (propertyTypeId: number, payload: {
    section_key: string; label: string; sort_order?: number;
  }): Promise<{ id: number; section_key: string; label: string; sort_order: number }> => {
    const { data } = await api.post(`/admin/property-types/${propertyTypeId}/sections`, payload);
    return data.data;
  },

  /**
   * GET /admin/property-types/{id}/full-schema
   * Returns the complete 4-section authoritative schema (new engine).
   */
  getFullSchema: async (propertyTypeId: number): Promise<PropertyTypeFullSchema> => {
    const { data } = await api.get(`/admin/property-types/${propertyTypeId}/full-schema`);
    return data.data;
  },

  /**
   * PUT /admin/property-types/{id}/schema-config
   * Toggles a single core field on/off. Locked fields will error (422).
   */
  updateSchemaConfig: async (
    propertyTypeId: number,
    payload: { section: 'physical_specs' | 'stakeholder_identity'; key: string; enabled: boolean }
  ): Promise<PropertyTypeFullSchema> => {
    const { data } = await api.put(`/admin/property-types/${propertyTypeId}/schema-config`, payload);
    return data.data;
  },
};

// ─── Full Schema Types (New 4-Section Engine) ─────────────────────────────────

/** A single field descriptor within a section (physical or stakeholder identity). */
export interface CoreFieldDescriptor {
  key: string;
  label: string;
  label_am?: string | null;
  label_om?: string | null;
  desc?: string | null;
  desc_am?: string | null;
  desc_om?: string | null;
  enabled: boolean;
  locked: boolean;
  section?: 'physical_specs' | 'stakeholder_identity';
}

/** A custom dynamic field from property_type_fields table. */
export interface CustomFieldDescriptor {
  id?: number;
  key: string;
  label: string;
  label_am?: string | null;
  label_om?: string | null;
  field_type: string;
  is_required: boolean;
  is_active: boolean;
  options?: Array<{ value: string; label: string }> | null;
  section_id?: number | null;
}

/** A global catalog item (cross-subtype reusable field). */
export interface GlobalCatalogField {
  key: string;
  label: string;
  label_am?: string | null;
  label_om?: string | null;
  field_type: string;
  is_required: boolean;
  options?: Array<{ value: string; label: string }> | null;
  /** 'universal' | 'physical' | 'institutional' */
  domain_relevance: 'universal' | 'physical' | 'institutional';
}

/** Domain-specific business logic field descriptor (system-enforced, no toggles). */
export interface DomainFieldDescriptor {
  key: string;
  label: string;
  label_am?: string | null;
  label_om?: string | null;
  type: string;
  locked: boolean;
  desc?: string | null;
  desc_am?: string | null;
  desc_om?: string | null;
}

/** The complete 4-section schema response from the backend. */
export interface PropertyTypeFullSchema {
  type_id: number;
  type_name: string;
  /** 'residential' | 'non_residential' */
  domain: 'residential' | 'non_residential';

  // Section 1: Active universal physical specs
  physical_specs: CoreFieldDescriptor[];

  // Section 2: Active universal stakeholder identity fields (domain-differentiated labels)
  stakeholder_identity: CoreFieldDescriptor[];

  // Section 3: Domain business logic (system-enforced, non-configurable)
  domain_fields: {
    domain: 'residential' | 'non_residential';
    label: string;
    label_am?: string | null;
    label_om?: string | null;
    fields: DomainFieldDescriptor[];
  };

  // Section 1.B / 2.B: Active custom dynamic fields (from property_type_fields)
  custom_physical_fields: CustomFieldDescriptor[];
  custom_stakeholder_fields: CustomFieldDescriptor[];

  // Section 4.A: Core fields currently toggled OFF (for disabled library display)
  disabled_core_fields: CoreFieldDescriptor[];

  // Section 4.B: Custom dynamic fields with is_active = false
  disabled_custom_fields: CustomFieldDescriptor[];

  // Section 4.C: Cross-subtype reusable dynamic field catalog
  global_catalog: GlobalCatalogField[];
}

