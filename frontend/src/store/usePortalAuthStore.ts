import { create } from 'zustand';

// Sprint 6A: Portal identity context from login response
export interface PrimaryMember {
  person_id: number;
  full_name: string;
  photo_url: string | null;
  membership_type: string;
  started_at: string | null;
  digital_id_number: string | null;
}

export interface PortalLabels {
  dashboard_type: string;
  members_label: string;
  primary_label: string;
  secondary_label: string;
  add_member_label: string;
}

export interface AllowedMembershipType {
  resident_type: string;
  is_primary_role: boolean;
  generates_digital_id: boolean;
  description: string | null;
}

export interface PortalContext {
  property: {
    id: number;
    full_code: string;
    type_name: string;
    status: string;
    is_multi_unit: boolean;
    address: string | null;
    block_code: string | null;
  };
  primary_member: PrimaryMember | null;
  category: string;
  category_name: string;
  dashboard_type: string;
  labels: PortalLabels;
  allowed_membership_types: AllowedMembershipType[];
  requires_pin_change: boolean;
}

interface PortalAuthState extends PortalContext {
  token: string | null;
  propertyId: number | null;
  isAuthenticated: boolean;

  setAuth: (token: string, context: PortalContext) => void;
  clearAuth: () => void;

  // Backward-compat selectors
  category: string;
  dashboard_type: string;
}

const STORAGE_KEY = 'portal_auth_context';

const getStored = (): Partial<PortalAuthState> => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const defaultContext: PortalContext = {
  property: { id: 0, full_code: '', type_name: '', status: '', is_multi_unit: false, address: null, block_code: null },
  primary_member: null,
  category: 'residential',
  category_name: 'Residential',
  dashboard_type: 'residential',
  labels: {
    dashboard_type: 'residential',
    members_label: 'Residents',
    primary_label: 'Owner',
    secondary_label: 'Household Members',
    add_member_label: 'Register Resident',
  },
  allowed_membership_types: [],
  requires_pin_change: false,
};

export const usePortalAuthStore = create<PortalAuthState>((set) => {
  const stored = getStored();
  const token        = stored.token ?? null;
  const propertyId   = stored.propertyId ?? null;
  const isAuthenticated = !!(token && propertyId);

  return {
    ...defaultContext,
    ...stored,
    token,
    propertyId,
    isAuthenticated,

    setAuth: (token: string, context: PortalContext) => {
      const newState = {
        token,
        propertyId: context.property.id,
        isAuthenticated: true,
        ...context,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      // Keep legacy key in sync so apiPortal interceptor + old components work
      localStorage.setItem('propertyToken', token);
      set(newState);
    },

    clearAuth: () => {
      localStorage.removeItem(STORAGE_KEY);
      // Remove legacy keys for full cleanup
      localStorage.removeItem('propertyToken');
      localStorage.removeItem('propertyId');
      localStorage.removeItem('propertyData');
      set({
        ...defaultContext,
        token: null,
        propertyId: null,
        isAuthenticated: false,
      });
    },
  };
});
