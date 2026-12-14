import { useQuery } from '@tanstack/react-query';
import { propertyRegistryStatsApi } from '../api/propertyRegistryStats';
import { queryKeys } from '../lib/queryKeys';

export function usePropertyRegistryStats() {
  return useQuery({
    queryKey: queryKeys.propertyRegistryStats.all,
    queryFn: propertyRegistryStatsApi.getStats,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });
}
