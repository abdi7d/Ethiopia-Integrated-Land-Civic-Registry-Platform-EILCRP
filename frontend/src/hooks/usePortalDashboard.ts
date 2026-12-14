/**
 * usePortalDashboard
 *
 * Fetches /api/property-portal/me and returns the complete portal context
 * including live member counts, pending requests, and primary member info.
 *
 * The /me response already contains everything the dashboard needs — no
 * extra API calls required after initial load.
 */
import { useQuery } from '@tanstack/react-query';
import apiPortal from '../api-portal';
import { usePortalAuthStore } from '../store/usePortalAuthStore';
import type { PortalContext, AllowedMembershipType } from '../store/usePortalAuthStore';

export interface ActiveMember {
  id: number;
  person_id: number;
  name: string;
  photo_url: string | null;
  membership_type: string;
  started_at: string | null;
  digital_id: string | null;
  digital_id_status?: string;
}

export interface PendingRequest {
  id: number;
  name: string;
  membership_type: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  status: string;
  review_notes: string | null;
  digital_id: number | null;
}

export interface OwnershipRecord {
  id: number;
  owner_name: string;
  ownership_type: string;
  ownership_share_pct: number;
  title_deed_number: string | null;
  status: string;
  started_at: string | null;
}

export interface PortalDigitalId {
  id: number;
  resident_id_number: string;
  person_name: string;
  digital_id_type: string;
  status: string;
  issued_at: string | null;
  expires_at: string | null;
}

export interface PortalDashboardData extends PortalContext {
  active_members:  ActiveMember[];
  pending_requests: PendingRequest[];
  pending_count:   number;
  ownerships:      OwnershipRecord[];
  digital_ids:     PortalDigitalId[];
  units_count:     number;
}

export function usePortalDashboard() {
  // Read token from new store OR legacy key
  const storeToken = usePortalAuthStore(s => s.token);
  const legacyToken = typeof window !== 'undefined'
    ? localStorage.getItem('propertyToken')
    : null;
  const hasToken = !!(storeToken ?? legacyToken);

  return useQuery<PortalDashboardData>({
    queryKey: ['portal-dashboard'],
    queryFn: async () => {
      const { data } = await apiPortal.get('/property-portal/me');
      return data.data ?? data;
    },
    enabled: hasToken,   // don't fire if not logged in
    staleTime: 60_000,
    retry: 1,
  });
}

// ── Derived helpers ────────────────────────────────────────────────────────

/** Group active members by membership_type for stat cards */
export function groupMembersByType(members: ActiveMember[]): Record<string, ActiveMember[]> {
  return members.reduce<Record<string, ActiveMember[]>>((acc, m) => {
    (acc[m.membership_type] = acc[m.membership_type] ?? []).push(m);
    return acc;
  }, {});
}

/** Returns secondary (non-primary) membership type rules */
export function secondaryTypes(allowed: AllowedMembershipType[]): AllowedMembershipType[] {
  return allowed.filter(t => !t.is_primary_role);
}
