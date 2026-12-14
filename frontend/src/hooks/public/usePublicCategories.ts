import { useQuery } from '@tanstack/react-query';
import { publicCategoryApi } from '../../api/public/categories';

export const PUBLIC_CATEGORY_QUERY_KEY = ['public-categories'];

export function usePublicCategories() {
  return useQuery({
    queryKey: PUBLIC_CATEGORY_QUERY_KEY,
    queryFn: () => publicCategoryApi.getAll(),
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
}
