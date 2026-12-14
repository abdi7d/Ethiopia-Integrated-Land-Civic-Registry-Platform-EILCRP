/**
 * usePersonGraph — Sprint 6D
 *
 * Fetches the complete national citizen graph for a person.
 * Replaces the old multi-source stitching in PersonDetailEnhanced.
 *
 * Endpoint: GET /api/admin/persons/{id}/graph
 */
import { useQuery } from '@tanstack/react-query';
import api from '../api';

export interface PersonGraphMembership {
  id: number;
  property_id: number;
  property_code: string;
  property_type: string;
  category: string;
  category_name: string;
  jurisdiction: string | null;
  membership_type: string;
  is_primary: boolean;
  status: string;
  is_active: boolean;
  started_at: string | null;
  ended_at: string | null;
  digital_id_number: string | null;
  digital_id_status: string | null;
  residential_root_type: string | null;
  approved_by: string | null;
  graph_context: string;
}

export interface PersonGraphOwnership {
  id: number;
  property_code: string;
  property_type: string;
  unit: string | null;
  ownership_type: string;
  ownership_share_pct: number;
  title_deed_number: string | null;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  is_active: boolean;
}

export interface PersonGraphDigitalId {
  id: number;
  resident_id_number: string;
  digital_id_type: string;
  status: string;
  version: number;
  issued_at: string | null;
  expires_at: string | null;
  issued_by: string | null;
  property_code: string | null;
  membership_type: string | null;
  linked_via: 'property_membership' | 'residency_record';
}

export interface PersonGraphHistory {
  id: number;
  action: string;
  from_status: string | null;
  to_status: string;
  changed_by: string | null;
  remarks: string | null;
  context: Record<string, any> | null;
  created_at: string;
}

export interface PersonGraph {
  person: {
    id: number;
    full_name: string;
    first_name: string;
    middle_name: string | null;
    last_name: string | null;
    gender: string;
    date_of_birth: string | null;
    phone: string | null;
    email: string | null;
    nationality: string;
    fayda_fin: string | null;
    verification_level: string;
    status: string;
    is_flagged: boolean;
    flag_reason: string | null;
    photo_url: string | null;
  };
  summary: {
    has_residential_root: boolean;
    active_memberships: number;
    active_ownerships: number;
    active_digital_ids: number;
    total_memberships: number;
    total_digital_ids: number;
    legacy_person_type: string;
  };
  residential_root: PersonGraphMembership[];
  memberships: PersonGraphMembership[];
  ownerships: PersonGraphOwnership[];
  digital_ids: PersonGraphDigitalId[];
  workflow_history: PersonGraphHistory[];
}

export function usePersonGraph(personId: string | number | undefined) {
  return useQuery<PersonGraph>({
    queryKey: ['person-graph', personId],
    queryFn: async () => {
      const { data } = await api.get(`/admin/persons/${personId}/graph`);
      return data.data ?? data;
    },
    enabled: !!personId,
    staleTime: 30_000,
  });
}
