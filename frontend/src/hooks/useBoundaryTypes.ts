import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { boundaryTypesApi, type BoundaryTypesResponse } from "@/api/boundaryTypes";

const QUERY_KEY = ["boundary-types"];

export function useBoundaryTypes() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => boundaryTypesApi.getAll(),
    staleTime: 1000 * 30, // 30 s — data stays fresh briefly; mutations invalidate immediately
  });

  const createLandmarkTypeMut = useMutation({
    mutationFn: boundaryTypesApi.createLandmarkType,
    onSuccess: (newItem) => {
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? { ...old, landmark_types: [newItem, ...old.landmark_types] }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const updateLandmarkTypeMut = useMutation({
    mutationFn: boundaryTypesApi.updateLandmarkType,
    onSuccess: (updated) => {
      // Patch in-place immediately so table reflects change without waiting for refetch
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              landmark_types: old.landmark_types.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const deleteLandmarkTypeMut = useMutation({
    mutationFn: boundaryTypesApi.deleteLandmarkType,
    onSuccess: (_, id) => {
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? { ...old, landmark_types: old.landmark_types.filter((item) => item.id !== id) }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const createLegalStatusMut = useMutation({
    mutationFn: boundaryTypesApi.createLegalStatus,
    onSuccess: (newItem) => {
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? { ...old, legal_statuses: [newItem, ...old.legal_statuses] }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const updateLegalStatusMut = useMutation({
    mutationFn: boundaryTypesApi.updateLegalStatus,
    onSuccess: (updated) => {
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              legal_statuses: old.legal_statuses.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const deleteLegalStatusMut = useMutation({
    mutationFn: boundaryTypesApi.deleteLegalStatus,
    onSuccess: (_, id) => {
      queryClient.setQueryData<BoundaryTypesResponse>(QUERY_KEY, (old) =>
        old
          ? { ...old, legal_statuses: old.legal_statuses.filter((item) => item.id !== id) }
          : old
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  return {
    landmarkTypes: query.data?.landmark_types ?? [],
    legalStatuses: query.data?.legal_statuses ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    createLandmarkType: createLandmarkTypeMut.mutateAsync,
    isCreatingLandmark: createLandmarkTypeMut.isPending,
    updateLandmarkType: updateLandmarkTypeMut.mutateAsync,
    isUpdatingLandmark: updateLandmarkTypeMut.isPending,
    deleteLandmarkType: deleteLandmarkTypeMut.mutateAsync,
    isDeletingLandmark: deleteLandmarkTypeMut.isPending,
    createLegalStatus: createLegalStatusMut.mutateAsync,
    isCreatingStatus: createLegalStatusMut.isPending,
    updateLegalStatus: updateLegalStatusMut.mutateAsync,
    isUpdatingStatus: updateLegalStatusMut.isPending,
    deleteLegalStatus: deleteLegalStatusMut.mutateAsync,
    isDeletingStatus: deleteLegalStatusMut.isPending,
  };
}
