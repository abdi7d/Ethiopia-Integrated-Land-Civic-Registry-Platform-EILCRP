import { useQuery } from '@tanstack/react-query';
import { publicServiceApi, type PublicServiceParams } from '../../api/public/services';

export const PUBLIC_SERVICES_QUERY_KEY = ['public-services'];
export const PUBLIC_SERVICE_DETAIL_QUERY_KEY = ['public-service-detail'];

export function usePublicServices(params?: PublicServiceParams) {
  return useQuery({
    queryKey: [...PUBLIC_SERVICES_QUERY_KEY, params],
    queryFn: () => publicServiceApi.getAll(params),
    staleTime: 1000 * 60 * 5,
    placeholderData: (prev) => prev,
  });
}

export function usePublicServiceDetail(slug?: string) {
  return useQuery({
    queryKey: [...PUBLIC_SERVICE_DETAIL_QUERY_KEY, slug],
    queryFn: () => publicServiceApi.getBySlug(slug!),
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  });
}
