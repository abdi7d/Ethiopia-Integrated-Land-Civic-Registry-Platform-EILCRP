import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roadApi } from '../api/roads';
import type { CreateRoadPayload, UpdateRoadPayload, RoadFilters, CreateRoadAssetPayload, UpdateRoadAssetPayload, RoadAssetType } from '../api/roads';
import {
  expandRoadNetworkGraph,
  roadHasMapGeometry,
} from '../lib/roadGeometry';
import { queryKeys } from '../lib/queryKeys';

export function useRoads(
  filters?: RoadFilters,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.roads.list(filters),
    queryFn: () => roadApi.getAll(filters),
    enabled: options?.enabled ?? true,
  });
}

export function useRoad(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.roads.detail(id!),
    queryFn: () => roadApi.getById(id!),
    enabled: !!id,
  });
}

export function useCreateRoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRoadPayload) => roadApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.roads.lists() }),
  });
}

export function useUpdateRoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoadPayload }) =>
      roadApi.update(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.roads.lists() });
      qc.invalidateQueries({ queryKey: queryKeys.roads.detail(id) });
    },
  });
}

export function useDeleteRoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roadApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.roads.lists() }),
  });
}

export function usePreviewRoadJurisdictions() {
  return useMutation({
    mutationFn: (geometry: string | Record<string, unknown> | [number, number][]) =>
      roadApi.previewJurisdictions(geometry),
  });
}

/**
 * Fetch all roads eligible to be a parent for a road in the given jurisdiction.
 * Includes roads from the jurisdiction itself AND all its ancestor jurisdictions,
 * enabling the cross-hierarchy parent relationship (e.g. sub-city district road
 * as parent for woreda main road).
 *
 * @param roadType  When provided, the backend filters candidates by PARENT_TYPE_MATRIX.
 */
export function useParentRoadCandidates(
  jurisdictionIdOrPublicId: number | string | null,
  excludeRoadId?: number,
  roadType?: string
) {
  return useQuery({
    queryKey: ['roads', 'parent-candidates', jurisdictionIdOrPublicId, excludeRoadId, roadType],
    queryFn: () => roadApi.getParentCandidates(jurisdictionIdOrPublicId!, excludeRoadId, roadType),
    enabled: !!jurisdictionIdOrPublicId,
    staleTime: 60_000,
  });
}

/** Sync the served jurisdictions for a road. */
export function useAttachRoadJurisdictions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      jurisdiction_ids,
      primary_id,
    }: {
      id: number;
      jurisdiction_ids: number[];
      primary_id?: number;
    }) => roadApi.attachJurisdictions(id, { jurisdiction_ids, primary_id }),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.roads.lists() });
      qc.invalidateQueries({ queryKey: queryKeys.roads.detail(id) });
    },
  });
}

/** Roads for the network map — one API call with graph + batched geometry. */
export function useNetworkMapRoads(
  filters: Omit<RoadFilters, "page" | "per_page" | "parent_road_id"> | undefined,
  enabled: boolean
) {
  const query = useQuery({
    queryKey: [...queryKeys.roads.all, 'network-map', filters],
    queryFn: () => roadApi.getNetworkMap(filters),
    enabled,
    staleTime: 60_000,
  });

  const roads = useMemo(
    () => expandRoadNetworkGraph(query.data ?? []),
    [query.data]
  );

  const geometryCount = useMemo(
    () => roads.filter(roadHasMapGeometry).length,
    [roads]
  );

  return {
    roads,
    isLoading: query.isLoading || query.isFetching,
    geometryCount,
    total: roads.length,
  };
}

export function useRoadAssets(roadId: number | undefined, type?: RoadAssetType) {
  return useQuery({
    queryKey: queryKeys.roads.assets(roadId!, type),
    queryFn: () => roadApi.getAssets(roadId!, type),
    enabled: !!roadId,
  });
}

function invalidateRoadAssets(qc: ReturnType<typeof useQueryClient>, roadId: number) {
  qc.invalidateQueries({ queryKey: queryKeys.roads.assets(roadId) });
  qc.invalidateQueries({ queryKey: [...queryKeys.roads.all, 'assets', roadId] });
  qc.invalidateQueries({ queryKey: queryKeys.roads.detail(roadId) });
}

export function useCreateRoadAsset(roadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRoadAssetPayload) => roadApi.createAsset(roadId, payload),
    onSuccess: () => invalidateRoadAssets(qc, roadId),
  });
}

export function useUpdateRoadAsset(roadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assetId, payload }: { assetId: number; payload: UpdateRoadAssetPayload }) =>
      roadApi.updateAsset(roadId, assetId, payload),
    onSuccess: () => invalidateRoadAssets(qc, roadId),
  });
}

export function useDeleteRoadAsset(roadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assetId: number) => roadApi.deleteAsset(roadId, assetId),
    onSuccess: () => invalidateRoadAssets(qc, roadId),
  });
}
