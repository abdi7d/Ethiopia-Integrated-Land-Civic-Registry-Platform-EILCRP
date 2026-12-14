import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { documentApi } from "../api/documents";
import type { CreateDocumentPayload, UpdateDocumentPayload, DocumentFilters } from "../api/documents";

export const DOCUMENT_QUERY_KEY = ["documents"];

export function useDocuments(filters?: DocumentFilters) {
  return useQuery({
    queryKey: [...DOCUMENT_QUERY_KEY, filters],
    queryFn: () => documentApi.getAll(filters),
    placeholderData: (prev) => prev,
    // returns { data: Document[], meta: PaginationMeta }
  });
}

/** Convenience: returns just the data array (used by SearchOrCreate) */
export function useDocumentsData(filters?: DocumentFilters) {
  const query = useDocuments(filters);
  return { ...query, data: query.data?.data ?? [] };
}

export function useDocument(id: number | null) {
  return useQuery({
    queryKey: [...DOCUMENT_QUERY_KEY, id],
    queryFn: () => documentApi.getById(id!),
    enabled: !!id,
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDocumentPayload) => documentApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEY });
    },
  });
}

export function useUpdateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateDocumentPayload }) =>
      documentApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...DOCUMENT_QUERY_KEY, variables.id] });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => documentApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEY });
    },
  });
}
