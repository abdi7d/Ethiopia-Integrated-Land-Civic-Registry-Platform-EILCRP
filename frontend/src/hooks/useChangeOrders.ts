import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { changeOrderApi } from '../api/changeOrders';
import type {
  JurisdictionChangeOrder,
  ChangeOrderFilters,
  CreateChangeOrderPayload,
} from '../api/changeOrders';

export function useChangeOrders(filters?: ChangeOrderFilters) {
  return useQuery({
    queryKey: ['change-orders', filters],
    queryFn: () => changeOrderApi.getAll(filters),
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

export function useChangeOrder(id: number | string | undefined) {
  return useQuery({
    queryKey: ['change-orders', id],
    queryFn: () => changeOrderApi.getById(id!),
    enabled: !!id,
    staleTime: 1000 * 30,
  });
}

export function useCreateChangeOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateChangeOrderPayload) => changeOrderApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['change-orders'] });
      qc.invalidateQueries({ queryKey: ['jurisdictions'] });
    },
  });
}

export function useSubmitChangeOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => changeOrderApi.submit(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['change-orders'] });
      qc.invalidateQueries({ queryKey: ['change-orders', id] });
    },
  });
}

export function useApproveChangeOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => changeOrderApi.approve(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['change-orders'] });
      qc.invalidateQueries({ queryKey: ['change-orders', id] });
    },
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function usePublishChangeOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload?: Record<string, any> }) =>
      changeOrderApi.publish(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['change-orders'] });
      qc.invalidateQueries({ queryKey: ['change-orders', id] });
      qc.invalidateQueries({ queryKey: ['jurisdictions'] });
      qc.invalidateQueries({ queryKey: ['property-registry-stats'] });
      qc.invalidateQueries({ queryKey: ['master-map-jurisdictions'] });
    },
  });
}

export function useRejectChangeOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number | string; reason: string }) =>
      changeOrderApi.reject(id, reason),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['change-orders'] });
      qc.invalidateQueries({ queryKey: ['change-orders', id] });
    },
  });
}

export function usePreviewChangeOrderImpact() {
  return useMutation({
    mutationFn: (payload: Partial<CreateChangeOrderPayload>) =>
      changeOrderApi.previewImpact(payload),
  });
}

