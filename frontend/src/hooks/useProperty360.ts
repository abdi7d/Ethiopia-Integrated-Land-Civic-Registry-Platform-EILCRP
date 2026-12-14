/**
 * useProperty360 — Sprint 7
 *
 * Fetches the full Property 360 profile.
 * Endpoint: GET /api/admin/properties/{id}/profile
 */
import { useQuery } from '@tanstack/react-query';
import api from '../api';

export interface Property360Person {
  id: number;
  full_name: string;
  phone: string | null;
  email: string | null;
  fayda_fin: string | null;
  gender: string | null;
  verification_level: string | null;
  photo_url: string | null;
}

export interface Property360Member {
  id: number;
  membership_type: string;
  is_primary: boolean;
  started_at: string | null;
  ended_at?: string | null;
  status?: string;
  person: Property360Person | null;
  digital_id: string | null;
  digital_id_type?: string | null;
  approved_by?: string | null;
  remarks?: string | null;
}

export interface Property360Ownership {
  id: number;
  person: Property360Person | null;
  unit: string | null;
  ownership_type: string;
  ownership_share: number;
  title_deed: string | null;
  status: string;
  started_at: string | null;
  ended_at: string | null;
}

export interface Property360DigitalId {
  id: number;
  resident_id_number: string;
  digital_id_type: string;
  status: string;
  issued_at: string | null;
  expires_at: string | null;
  qr_token?: string | null;
  qr_image_url?: string | null;
  person: Property360Person | null;
}

export interface Property360Request {
  id: number;
  request_type: string;
  membership_type: string | null;
  status: string;
  requester: string | null;
  target_person: string | null;
  created_at: string | null;
}

export interface Property360 {
  property: {
    id: number;
    full_code: string;
    property_number: string;
    status: string;
    category: string;
    category_name: string;
    property_type: string;
    block: string;
    jurisdiction: string;
    full_address: string;
    latitude: number | null;
    longitude: number | null;
    total_floors: number | null;
    year_of_construction: number | null;
    is_multi_unit: boolean;
    registered_by: string | null;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string | null;
    compliance_score?: number;
    crypto_hash?: string;
    qr_token?: string;
    qr_image_url?: string | null;
  };
  summary: {
    total_active_members: number;
    total_ownerships: number;
    total_digital_ids: number;
    active_digital_ids: number;
    occupancy_by_type: Record<string, number>;
    has_primary_member: boolean;
    total_request_history: number;
    total_units?: number;
  };
  units?: Array<{
    id: number;
    unit_number: string;
    unit_type: string;
    floor_number: number;
    area_sqm: number | null;
    status: string;
    members_count: number;
  }>;
  primary_member: Property360Member | null;
  active_members: Property360Member[];
  historical_members: Property360Member[];
  ownerships: Property360Ownership[];
  digital_ids: Property360DigitalId[];
  request_history: Property360Request[];
}

export function useProperty360(propertyId: string | number | undefined) {
  return useQuery<Property360>({
    queryKey: ['property-360', propertyId],
    queryFn: async () => {
      const { data } = await api.get(`/admin/properties/${propertyId}/profile`);
      return data.data ?? data;
    },
    enabled: !!propertyId,
    staleTime: 30_000,
  });
}
