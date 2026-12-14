import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { propertyApi, unitApi, ownershipApi } from '../api/properties';
import type {
  CreatePropertyPayload,
  UpdatePropertyPayload,
  PropertyFilters,
  PropertyStatus,
  CreateUnitPayload,
  UpdateUnitPayload,
  CreateOwnershipPayload,
} from '../api/properties';
import { queryKeys } from '../lib/queryKeys';
import toast from 'react-hot-toast';

// ─── Property hooks ───────────────────────────────────────────────────────────

function cleanFilters(filters?: PropertyFilters): PropertyFilters | undefined {
  if (!filters) return undefined;
  const clean: any = {};
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== "" && v !== null) {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function useProperties(filters?: PropertyFilters) {
  const normalized = cleanFilters(filters);
  const hasFilters = Boolean(normalized && Object.keys(normalized).length > 0);
  return useQuery({
    queryKey: queryKeys.properties.list(normalized),
    queryFn: () => propertyApi.getAll(normalized),
    placeholderData: (prev) => prev,
    staleTime: hasFilters ? 0 : 1000 * 60 * 2, // Fresh for 2 mins, instant refetch when filters change
    gcTime: 1000 * 60 * 30,
  });
}

export function useProperty(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.properties.detail(id!),
    queryFn: () => propertyApi.getById(id!),
    enabled: !!id,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 30,
  });
}

export function useCreateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePropertyPayload) => propertyApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.properties.lists() }),
  });
}

export function useUpdateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdatePropertyPayload }) =>
      propertyApi.update(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.properties.lists() });
      qc.invalidateQueries({ queryKey: queryKeys.properties.detail(id) });
    },
  });
}

export function useDeleteProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => propertyApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.properties.lists() }),
  });
}

export function useTransitionPropertyStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: PropertyStatus }) =>
      propertyApi.transitionStatus(id, status),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.properties.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.properties.lists() });
    },
  });
}

export function useRegeneratePropertyQr() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => propertyApi.regenerateQr(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.properties.detail(id) });
    },
  });
}

export function usePropertyDynamicDataHistory(propertyId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.properties.dynamicDataHistory(propertyId!),
    queryFn: () => propertyApi.getDynamicDataHistory(propertyId!),
    enabled: !!propertyId,
  });
}

export function usePropertyResidents(propertyId: number | undefined) {
  return useQuery({
    queryKey: ['property-residents', propertyId],
    queryFn: () => propertyApi.getResidents(propertyId!),
    enabled: !!propertyId,
  });
}

// ─── Unit hooks ───────────────────────────────────────────────────────────────

export function usePropertyUnits(propertyId: number | undefined) {
  return useQuery({
    queryKey: ['property-units', propertyId],
    queryFn: () => unitApi.list(propertyId!),
    enabled: !!propertyId,
  });
}

export function usePropertyUnit(propertyId: number | undefined, unitId: number | undefined) {
  return useQuery({
    queryKey: ['property-units', propertyId, unitId],
    queryFn: () => unitApi.get(propertyId!, unitId!),
    enabled: !!propertyId && !!unitId,
  });
}

export function useCreateUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, payload }: { propertyId: number; payload: CreateUnitPayload }) =>
      unitApi.create(propertyId, payload),
    onSuccess: (_, { propertyId }) => {
      qc.invalidateQueries({ queryKey: ['property-units', propertyId] });
      toast.success('Unit created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create unit');
    },
  });
}

export function useUpdateUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, unitId, payload }: { propertyId: number; unitId: number; payload: UpdateUnitPayload }) =>
      unitApi.update(propertyId, unitId, payload),
    onSuccess: (_, { propertyId }) => {
      qc.invalidateQueries({ queryKey: ['property-units', propertyId] });
      toast.success('Unit updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update unit');
    },
  });
}

export function useDeleteUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, unitId }: { propertyId: number; unitId: number }) =>
      unitApi.remove(propertyId, unitId),
    onSuccess: (_, { propertyId }) => {
      qc.invalidateQueries({ queryKey: ['property-units', propertyId] });
      toast.success('Unit deleted successfully');
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Failed to delete unit';
      toast.error(msg);
      // Re-throw so the caller can handle 422 specifically
      throw error;
    },
  });
}

// ─── Ownership hooks ──────────────────────────────────────────────────────────

export function usePropertyOwnerships(propertyId: number | undefined) {
  return useQuery({
    queryKey: ['property-ownerships', propertyId],
    queryFn: () => ownershipApi.list(propertyId!),
    enabled: !!propertyId,
  });
}

export function useCreateOwnership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, payload }: { propertyId: number; payload: CreateOwnershipPayload }) =>
      ownershipApi.create(propertyId, payload),
    onSuccess: (_, { propertyId }) => {
      qc.invalidateQueries({ queryKey: ['property-ownerships', propertyId] });
      toast.success('Ownership record created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create ownership record');
    },
  });
}

export function useRevokeOwnership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, ownershipId }: { propertyId: number; ownershipId: number }) =>
      ownershipApi.revoke(propertyId, ownershipId),
    onSuccess: (_, { propertyId }) => {
      qc.invalidateQueries({ queryKey: ['property-ownerships', propertyId] });
      toast.success('Ownership revoked successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke ownership');
    },
  });
}
