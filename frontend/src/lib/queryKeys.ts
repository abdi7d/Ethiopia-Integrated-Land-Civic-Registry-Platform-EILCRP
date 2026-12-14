/**
 * Centralized query key factory.
 *
 * All TanStack Query keys are defined here — never inline in hook files.
 * This ensures:
 *  - No duplicate key strings across the codebase
 *  - Consistent cache invalidation (invalidate by prefix)
 *  - Type-safe key construction
 *
 * Usage:
 *   queryClient.invalidateQueries({ queryKey: queryKeys.applications.lists() })
 *   queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
 */

// ─── Citizen application filters shape ───────────────────────────────────────
export interface CitizenApplicationFilters {
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}

// ─── Admin application filters shape ─────────────────────────────────────────
export interface AdminApplicationFiltersKey {
  status?: string[];
  search?: string;
  service_id?: number;
  assigned_to?: number;
  date_from?: string;
  date_to?: string;
  overdue?: boolean;
  unassigned?: boolean;
  page?: number;
  per_page?: number;
}

// ─── Query keys ───────────────────────────────────────────────────────────────
export const queryKeys = {
  // ── Citizen applications ──────────────────────────────────────────────────
  applications: {
    all:       ['applications'] as const,
    lists:     () => [...queryKeys.applications.all, 'list'] as const,
    list:      (filters: CitizenApplicationFilters) =>
                 [...queryKeys.applications.lists(), filters] as const,
    detail:    (id: number) =>
                 [...queryKeys.applications.all, 'detail', id] as const,
    form:      (slug: string) =>
                 [...queryKeys.applications.all, 'form', slug] as const,
    dashboard: () =>
                 [...queryKeys.applications.all, 'dashboard-summary'] as const,
  },

  // ── Admin applications ────────────────────────────────────────────────────
  adminApplications: {
    all:    ['admin-applications'] as const,
    lists:  () => [...queryKeys.adminApplications.all, 'list'] as const,
    list:   (filters: AdminApplicationFiltersKey) =>
              [...queryKeys.adminApplications.lists(), filters] as const,
    detail: (id: number) =>
              [...queryKeys.adminApplications.all, 'detail', id] as const,
  },

  // ── Admin users (officer list for assignment dropdowns) ───────────────────
  adminUsers: {
    all:  ['admin-users'] as const,
    list: (params: { page?: number; role?: string; per_page?: number }) =>
            [...queryKeys.adminUsers.all, 'list', params] as const,
  },

  // ── Admin services ────────────────────────────────────────────────────────
  services: {
    all:    ['services'] as const,
    lists:  () => [...queryKeys.services.all, 'list'] as const,
    list:   (filters?: object) =>
              [...queryKeys.services.lists(), filters ?? {}] as const,
    detail: (slug: string) =>
              [...queryKeys.services.all, 'detail', slug] as const,
  },

  // ── Public services (citizen-facing portal) ───────────────────────────────
  publicServices: {
    all:  ['public-services'] as const,
    list: (params: object) =>
            [...queryKeys.publicServices.all, 'list', params] as const,
    detail: (slug: string) =>
              [...queryKeys.publicServices.all, 'detail', slug] as const,
  },

  // ── Public categories ─────────────────────────────────────────────────────
  publicCategories: {
    all:  ['public-categories'] as const,
    list: () => [...queryKeys.publicCategories.all, 'list'] as const,
  },

  // ── House Registration ────────────────────────────────────────────────────
  jurisdictions: {
    all:    ['jurisdictions'] as const,
    lists:  () => [...queryKeys.jurisdictions.all, 'list'] as const,
    list:   (filters?: object) =>
              filters && Object.keys(filters).length > 0
                ? ([...queryKeys.jurisdictions.lists(), filters] as const)
                : queryKeys.jurisdictions.lists(),
    detail: (id: number) =>
              [...queryKeys.jurisdictions.all, 'detail', id] as const,
    roads: (id: number) =>
              [...queryKeys.jurisdictions.all, 'roads', id] as const,
    tree:   (id: number) =>
              [...queryKeys.jurisdictions.all, 'tree', id] as const,
  },

  roads: {
    all:    ['roads'] as const,
    lists:  () => [...queryKeys.roads.all, 'list'] as const,
    list:   (filters?: object) =>
              filters && Object.keys(filters).length > 0
                ? ([...queryKeys.roads.lists(), filters] as const)
                : queryKeys.roads.lists(),
    detail: (id: number) =>
              [...queryKeys.roads.all, 'detail', id] as const,
    assets: (id: number, type?: string) =>
              [...queryKeys.roads.all, 'assets', id, type ?? 'all'] as const,
  },


  // ── Property Registry (replaces houses) ──────────────────────────────────
  properties: {
    all:    ['properties'] as const,
    lists:  () => [...queryKeys.properties.all, 'list'] as const,
    list:   (filters?: object) =>
              filters && Object.keys(filters).length > 0
                ? ([...queryKeys.properties.lists(), filters] as const)
                : queryKeys.properties.lists(),
    detail: (id: number) =>
              [...queryKeys.properties.all, 'detail', id] as const,
    dynamicDataHistory: (id: number) =>
              [...queryKeys.properties.all, 'dynamic-data-history', id] as const,
  },

  propertyCategories: {
    all:  ['property-categories'] as const,
    list: () => [...queryKeys.propertyCategories.all, 'list'] as const,
  },

  propertyTypes: {
    all:    ['property-types'] as const,
    lists:  () => [...queryKeys.propertyTypes.all, 'list'] as const,
    list:   (params?: object) =>
              params && Object.keys(params).length > 0
                ? ([...queryKeys.propertyTypes.lists(), params] as const)
                : queryKeys.propertyTypes.lists(),
    schema: (id: number) =>
              [...queryKeys.propertyTypes.all, 'form-schema', id] as const,
  },

  propertyRegistryStats: {
    all: ['property-registry-stats'] as const,
  },

  enterprises: {
    all: ['enterprises'] as const,
    permissions: () => [...queryKeys.enterprises.all, 'permissions'] as const,
    jurisdictions: () => [...queryKeys.enterprises.all, 'jurisdictions'] as const,
    assignedUnits: () => [...queryKeys.enterprises.all, 'assigned-units'] as const,
    organizationalUnits: (id: number) => [...queryKeys.enterprises.all, 'organizational-units', id] as const,
    unitUsers: (id: number, unitId: number) => [...queryKeys.enterprises.all, 'organizational-units', id, unitId, 'users'] as const,
    unitProperties: (id: number, unitId: number) => [...queryKeys.enterprises.all, 'organizational-units', id, unitId, 'properties'] as const,
    assets: (id: number, filters?: object) => [...queryKeys.enterprises.all, 'assets', id, filters ?? {}] as const,
    asset: (id: number, assetId: number) => [...queryKeys.enterprises.all, 'assets', id, 'detail', assetId] as const,
    notifications: (page = 1) => [...queryKeys.enterprises.all, 'notifications', page] as const,
    dashboard: () => [...queryKeys.enterprises.all, 'dashboard'] as const,
    lists: () => [...queryKeys.enterprises.all, 'list'] as const,
    list: (filters?: object) => [...queryKeys.enterprises.lists(), filters ?? {}] as const,
    detail: (id: number) => [...queryKeys.enterprises.all, 'detail', id] as const,
    verification: (page = 1) => [...queryKeys.enterprises.all, 'verification', page] as const,
    users: (id: number) => [...queryKeys.enterprises.all, 'users', id] as const,
    representatives: (id: number) => [...queryKeys.enterprises.all, 'representatives', id] as const,
    people: (id: number, search: string) => [...queryKeys.enterprises.all, 'people', id, search] as const,
    propertySearch: (search: string) => [...queryKeys.enterprises.all, 'property-search', search] as const,
    properties: (id: number) => [...queryKeys.enterprises.all, 'properties', id] as const,
    reports: (filters?: object) => [...queryKeys.enterprises.all, 'reports', filters ?? {}] as const,
    activity: (id: number, page = 1) => [...queryKeys.enterprises.all, 'activity', id, page] as const,
  },
} as const;
