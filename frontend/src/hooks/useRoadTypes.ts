import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roadTypeApi } from '../api/roadTypes';
import type { RoadTypeDefinition, CreateRoadTypePayload, UpdateRoadTypePayload } from '../api/roadTypes';

const QUERY_KEY = ['road-type-definitions'];

export function useRoadTypes() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: roadTypeApi.getAll,
    staleTime: 5 * 60 * 1000, // 5 min — types don't change often
  });
}

export function useCreateRoadType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRoadTypePayload) => roadTypeApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateRoadType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoadTypePayload }) =>
      roadTypeApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteRoadType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roadTypeApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

/** Helper: build a type config map keyed by code for O(1) badge lookups */
export function useRoadTypeConfig(types: RoadTypeDefinition[] | undefined) {
  const fallbackColor = '#94a3b8';
  const getConfig = (code: string) => {
    const def = types?.find(t => t.code === code);
    return {
      label:       def?.label ?? code,
      color:       def?.color ?? fallbackColor,
      code_prefix: def?.code_prefix ?? 'RD',
      level:       def?.level ?? 0,
      allowed_parent_codes: def?.allowed_parent_codes ?? [],
    };
  };
  return { getConfig };
}
