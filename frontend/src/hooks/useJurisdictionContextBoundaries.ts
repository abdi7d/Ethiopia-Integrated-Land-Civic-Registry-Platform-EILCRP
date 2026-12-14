import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { useJurisdictions } from "./useJurisdictions";
import { useJurisdictionBoundary } from "./useJurisdictionBoundary";
import { spatialApi } from "@/api/spatial";
import {
  hasInlineJurisdictionBoundary,
  resolveJurisdictionBoundary,
  type ResolvedJurisdictionBoundary,
} from "@/lib/jurisdictionBoundary";
import type { Jurisdiction } from "@/api/jurisdictions";

export interface ContextBoundary {
  id: number;
  name: string;
  type: string;
  boundary: ResolvedJurisdictionBoundary;
  role: "selected" | "sibling" | "parent";
}

/**
 * Loads boundary overlays for the selected jurisdiction plus its parent and
 * siblings so roads can be drawn across adjacent administrative areas.
 */
export function useJurisdictionContextBoundaries(
  selectedId: number | undefined,
  selectedJurisdiction: Jurisdiction | undefined,
  selectedBoundary: ResolvedJurisdictionBoundary
) {
  const parentId = selectedJurisdiction?.parent_id ?? undefined;
  const siblingsEnabled = !!(selectedId && parentId != null);

  const { data: siblingsData, isLoading: loadingSiblings } = useJurisdictions(
    {
      parent_id: parentId ?? undefined,
      per_page: 200,
      status: "active",
      with: "profile",
    },
    { enabled: siblingsEnabled }
  );

  const { jurisdiction: parentJurisdiction, boundary: parentBoundary, isLoading: loadingParent } =
    useJurisdictionBoundary(parentId ?? undefined);

  const siblings = useMemo(
    () => (siblingsData?.data ?? []).filter((s) => s.id !== selectedId),
    [siblingsData?.data, selectedId]
  );

  /** Fetch DB geometry for any sibling missing inline geojson / profile WKT (even if lat/lng exists). */
  const siblingsNeedingSpatial = useMemo(
    () => siblings.filter((sibling) => !hasInlineJurisdictionBoundary(sibling)).map((s) => s.id),
    [siblings]
  );

  const spatialResults = useQueries({
    queries: siblingsNeedingSpatial.map((id) => ({
      queryKey: ["jurisdiction-boundary-wkt", id],
      queryFn: () => spatialApi.getJurisdictionGeometry(id),
      enabled: !!id,
      staleTime: 1000 * 60 * 10,
    })),
  });

  const spatialWktBySiblingId = useMemo(() => {
    const map = new Map<number, string>();
    siblingsNeedingSpatial.forEach((id, index) => {
      const wkt = spatialResults[index]?.data;
      if (wkt) map.set(id, wkt);
    });
    return map;
  }, [siblingsNeedingSpatial, spatialResults]);

  const loadingSpatial = spatialResults.some((result) => result.isLoading || result.isFetching);

  const contextBoundaries = useMemo((): ContextBoundary[] => {
    if (!selectedId || !selectedJurisdiction) return [];

    const items: ContextBoundary[] = [];

    if (selectedBoundary.source !== "none") {
      items.push({
        id: selectedId,
        name: selectedJurisdiction.name,
        type: selectedJurisdiction.type,
        boundary: selectedBoundary,
        role: "selected",
      });
    }

    if (parentId && parentJurisdiction && parentBoundary.source !== "none" && parentId !== selectedId) {
      items.push({
        id: parentId,
        name: parentJurisdiction.name,
        type: parentJurisdiction.type,
        boundary: parentBoundary,
        role: "parent",
      });
    }

    for (const sibling of siblings) {
      const boundary = resolveJurisdictionBoundary(
        sibling,
        spatialWktBySiblingId.get(sibling.id)
      );
      if (boundary.source === "none") continue;
      items.push({
        id: sibling.id,
        name: sibling.name,
        type: sibling.type,
        boundary,
        role: "sibling",
      });
    }

    return items;
  }, [
    selectedId,
    selectedJurisdiction,
    selectedBoundary,
    parentId,
    parentJurisdiction,
    parentBoundary,
    siblings,
    spatialWktBySiblingId,
  ]);

  const neighbors = useMemo(
    () => contextBoundaries.filter((b) => b.role !== "selected"),
    [contextBoundaries]
  );

  return {
    contextBoundaries,
    neighbors,
    isLoading: loadingSiblings || loadingParent || loadingSpatial,
  };
}
