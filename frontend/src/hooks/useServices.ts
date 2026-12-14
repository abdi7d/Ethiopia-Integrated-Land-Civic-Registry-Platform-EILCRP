import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { serviceApi } from "../api/services";
import type { CreateServicePayload, UpdateServicePayload, ServiceFilters } from "../api/services";

export const SERVICE_QUERY_KEY = ["services"];

export function useServices(filters?: ServiceFilters) {
  return useQuery({
    queryKey: [...SERVICE_QUERY_KEY, filters],
    queryFn: () => serviceApi.getAll(filters),
    placeholderData: (prev) => prev,
    // returns { data: Service[], meta: PaginationMeta }
  });
}

/** Convenience: returns just the data array */
export function useServicesData(filters?: ServiceFilters) {
  const query = useServices(filters);
  return { ...query, data: query.data?.data ?? [] };
}

export function useService(id: number | null) {
  return useQuery({
    queryKey: [...SERVICE_QUERY_KEY, id, "detail"],
    queryFn: () => serviceApi.getById(id!),
    enabled: !!id,
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateServicePayload) => serviceApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVICE_QUERY_KEY });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateServicePayload }) =>
      serviceApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: SERVICE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...SERVICE_QUERY_KEY, variables.id, "detail"] });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => serviceApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVICE_QUERY_KEY });
    },
  });
}
