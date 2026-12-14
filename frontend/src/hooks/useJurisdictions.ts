import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jurisdictionApi } from '../api/jurisdictions';
import type { CreateJurisdictionPayload, UpdateJurisdictionPayload, JurisdictionFilters, Jurisdiction } from '../api/jurisdictions';
import { queryKeys } from '../lib/queryKeys';

export function useJurisdictions(
  filters?: JurisdictionFilters,
  options?: { enabled?: boolean }
) {
  const disabledBySentinel = filters?.parent_id === -1;
  return useQuery({
    queryKey: queryKeys.jurisdictions.list(filters),
    queryFn: () => jurisdictionApi.getAll(filters),
    enabled: options?.enabled ?? !disabledBySentinel,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
  });
}

export function useJurisdiction(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.jurisdictions.detail(id!),
    queryFn: () => jurisdictionApi.getById(id!),
    enabled: !!id,
    staleTime: 1000 * 60,
  });
}

export function useJurisdictionTree(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.jurisdictions.tree(id!),
    queryFn: () => jurisdictionApi.getTree(id!),
    enabled: !!id && enabled,
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

export function useJurisdictionRoads(jurisdictionId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.jurisdictions.roads(jurisdictionId!),
    queryFn: () => jurisdictionApi.getRoads(jurisdictionId!),
    enabled: !!jurisdictionId,
    staleTime: 1000 * 60,
  });
}

export function useCreateJurisdiction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateJurisdictionPayload) => jurisdictionApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.jurisdictions.all });
      qc.invalidateQueries({ queryKey: ['jurisdictions'] });
      qc.invalidateQueries({ queryKey: ['system-root'] });
      qc.invalidateQueries({ queryKey: ['property-registry-stats'] });
      qc.invalidateQueries({ queryKey: ['master-map-jurisdictions'] });
    },
  });
}

export function useUpdateJurisdiction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateJurisdictionPayload }) =>
      jurisdictionApi.update(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.jurisdictions.all });
      qc.invalidateQueries({ queryKey: ['jurisdictions'] });
      qc.invalidateQueries({ queryKey: queryKeys.jurisdictions.detail(id) });
      qc.invalidateQueries({ queryKey: ['property-registry-stats'] });
      qc.invalidateQueries({ queryKey: ['master-map-jurisdictions'] });
    },
  });
}

export function useJurisdictionHierarchyHistory(id: number | undefined) {
  return useQuery({
    queryKey: ['jurisdictions', id, 'hierarchy-history'],
    queryFn: () => jurisdictionApi.getHierarchyHistory(id!),
    enabled: !!id,
    staleTime: 1000 * 30,
  });
}

export function useJurisdictionBoundaryVersions(id: number | undefined) {
  return useQuery({
    queryKey: ['jurisdictions', id, 'boundary-versions'],
    queryFn: () => jurisdictionApi.getBoundaryVersions(id!),
    enabled: !!id,
    staleTime: 1000 * 30,
  });
}

export function useDeleteJurisdiction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => jurisdictionApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.jurisdictions.all });
      qc.invalidateQueries({ queryKey: ['jurisdictions'] });
      qc.invalidateQueries({ queryKey: ['property-registry-stats'] });
      qc.invalidateQueries({ queryKey: ['master-map-jurisdictions'] });
    },
  });
}
