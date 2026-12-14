import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { serviceCategoryApi } from '../api/serviceCategories';
import type {
  CreateServiceCategoryPayload,
  UpdateServiceCategoryPayload,
  CategoryFilters,
} from '../api/serviceCategories';
import type { PaginationMeta } from '../api/pagination';

export const QUERY_KEY = ['service-categories'];
export const SERVICE_CATEGORY_QUERY_KEY = QUERY_KEY;

export function useCategories(filters?: CategoryFilters) {
  return useQuery({
    queryKey: [...QUERY_KEY, filters],
    queryFn: () => serviceCategoryApi.getAll(filters),
    placeholderData: (prev) => prev,
    select: (res) => res, // returns { data, meta }
  });
}

/** Convenience: returns just the data array */
export function useCategoriesData(filters?: CategoryFilters) {
  const query = useCategories(filters);
  return { ...query, data: query.data?.data ?? [] };
}

export function useCategory(id: number) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: () => serviceCategoryApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateServiceCategoryPayload) =>
      serviceCategoryApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateServiceCategoryPayload }) =>
      serviceCategoryApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEY, variables.id] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => serviceCategoryApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}
