import { useQuery } from '@tanstack/react-query';
import { enterpriseApi } from '../api/enterprises';
import { queryKeys } from '../lib/queryKeys';
import { useAuthStore } from '../store/useAuthStore';

export function useEnterprisePermissions() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.enterprises.permissions(),
    queryFn: enterpriseApi.permissions,
    enabled: isAuthenticated,
    retry: false,
    staleTime: 30_000,
  });
}

export function useEnterpriseDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.enterprises.dashboard(),
    queryFn: enterpriseApi.dashboard,
    enabled,
    staleTime: 30_000,
  });
}

export function useEnterprises(filters: Parameters<typeof enterpriseApi.list>[0] = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.enterprises.list(filters),
    queryFn: () => enterpriseApi.list(filters),
    enabled,
    staleTime: 15_000,
  });
}

export function useEnterprise(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.enterprises.detail(id ?? 0),
    queryFn: () => enterpriseApi.show(id!),
    enabled: Boolean(id) && enabled,
    staleTime: 15_000,
  });
}
