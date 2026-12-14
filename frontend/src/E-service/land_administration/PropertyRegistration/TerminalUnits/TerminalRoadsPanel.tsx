/**
 * TerminalRoadsPanel
 * Displays and manages roads associated with a terminal jurisdiction unit.
 * Uses Road-owned API: GET /admin/roads?jurisdiction_public_id={publicId}
 * Displays authoritative road relationships:
 *  - Traverses Interior
 *  - Boundary Following
 *  - Primary Administrative Owner
 *  - Historical Association
 */
import * as React from "react";
import { Route, AlertCircle, Loader2, Star, ShieldCheck, MapPin } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { roadApi, type Road } from "@/api/roads";
import type { Jurisdiction } from "@/api/jurisdictions";

interface Props {
  terminal: Jurisdiction;
  onUpdated?: () => void;
}

export default function TerminalRoadsPanel({ terminal, onUpdated }: Props) {
  const publicId = terminal.public_id;
  const legacyId = terminal.id;

  const { data: roadsData, isLoading, refetch } = useQuery({
    queryKey: ["terminal-roads", publicId || legacyId],
    queryFn: () =>
      publicId
        ? roadApi.getAll({ jurisdiction_public_id: publicId, per_page: 100 })
        : roadApi.getAll({ jurisdiction_id: legacyId, per_page: 100 }),
    enabled: !!(publicId || legacyId),
  });

  const roads: Road[] = roadsData?.data ?? [];

  const getRelationshipBadge = (road: Road) => {
    // Check if this terminal is the primary administrative owner
    const isPrimaryOwner =
      road.jurisdiction_public_id === publicId ||
      road.jurisdiction_id === legacyId;

    // Check specific served_jurisdictions item
    const servedMatch = road.served_jurisdictions?.find(
      (sj) => (publicId && sj.public_id === publicId) || sj.id === legacyId
    );

    if (servedMatch?.is_primary || isPrimaryOwner) {
      return (
        <span className="text-[9.5px] font-black text-white bg-app-accent px-2 py-0.5 uppercase tracking-wider rounded-none shrink-0">
          Primary Administrative Owner
        </span>
      );
    }

    const classification = servedMatch?.spatial_classification || "traverses_interior";
    switch (classification) {
      case "boundary_following":
        return (
          <span className="text-[9.5px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 uppercase tracking-wider rounded-none shrink-0">
            Boundary Following
          </span>
        );
      case "archived_historical":
        return (
          <span className="text-[9.5px] font-bold text-slate-600 bg-slate-100 border border-slate-300 px-2 py-0.5 uppercase tracking-wider rounded-none shrink-0">
            Historical Association
          </span>
        );
      case "traverses_interior":
      default:
        return (
          <span className="text-[9.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 uppercase tracking-wider rounded-none shrink-0">
            Traverses Interior
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-12 bg-slate-100 animate-pulse rounded-none" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3 font-sans rounded-none">
      <div className="flex items-center justify-between pb-1 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Route size={14} className="text-app-accent" />
          <p className="text-[11px] font-black text-app-dark uppercase tracking-wider">
            Traversing &amp; Associated Roads ({roads.length})
          </p>
        </div>
      </div>

      {roads.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 border border-app-muted/30">
          <Route size={24} className="text-app-muted mx-auto mb-2" />
          <p className="text-[12px] text-app-dark font-bold">No Roads Associated With This Unit</p>
          <p className="text-[11px] text-app-muted mt-1 max-w-md mx-auto">
            Roads are mapped to terminal jurisdictions via centerline spatial intersection or administrative ownership.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-app-muted/30 bg-white">
          {roads.map((road) => (
            <div key={road.id} className="flex flex-wrap items-center justify-between p-3.5 gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-bold text-app-dark truncate">
                    {road.name}
                  </p>
                  {getRelationshipBadge(road)}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10.5px] text-app-muted">
                  <span className="font-semibold text-slate-600">{road.road_type}</span>
                  {road.code && (
                    <span className="font-mono text-app-accent font-semibold">
                      · {road.code}
                    </span>
                  )}
                  {road.distance_meters != null && (
                    <span>
                      · {road.distance_meters >= 1000 ? `${(road.distance_meters / 1000).toFixed(2)} km` : `${road.distance_meters} m`}
                    </span>
                  )}
                  {road.direction && (
                    <span className="capitalize">
                      · {road.direction}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[10px] text-app-muted">
        Authoritative data obtained from Road-owned associations indexed by jurisdiction UUID.
      </p>
    </div>
  );
}
