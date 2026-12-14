import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import toast from 'react-hot-toast';

// ─── Persons ─────────────────────────────────────────────────────────────

export function usePersons(filters: any = {}) {
  return useQuery({
    queryKey: ['persons', filters],
    queryFn: async () => {
      const { data } = await api.get('/admin/persons', { params: filters });
      return data;
    },
  });
}

export function usePerson(id: number | undefined) {
  return useQuery({
    queryKey: ['persons', id],
    queryFn: async () => {
      const { data } = await api.get(`/admin/persons/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

// ─── Households ──────────────────────────────────────────────────────────

export function useHouseholds(filters: any = {}) {
  return useQuery({
    queryKey: ['households', filters],
    queryFn: async () => {
      const { data } = await api.get('/admin/households', { params: filters });
      return data;
    },
  });
}

// ─── Resident Requests ───────────────────────────────────────────────────

export function useResidentRequests(filters: any = {}) {
  return useQuery({
    queryKey: ['resident-requests', filters],
    queryFn: async () => {
      const { data } = await api.get('/admin/resident-requests', { params: filters });
      return data;
    },
  });
}

export function useResidentRequest(id: number | undefined) {
  return useQuery({
    queryKey: ['resident-requests', id],
    queryFn: async () => {
      const { data } = await api.get(`/admin/resident-requests/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useApproveResidentRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/admin/resident-requests/${id}/approve`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resident-requests'] });
      qc.invalidateQueries({ queryKey: ['persons'] });
      qc.invalidateQueries({ queryKey: ['households'] });
      toast.success('Request approved successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to approve request');
    },
  });
}

export function useRejectResidentRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes: string }) => {
      const { data } = await api.post(`/admin/resident-requests/${id}/reject`, { review_notes: notes });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resident-requests'] });
      toast.success('Request rejected');
    },
  });
}

// ─── Digital Identities ──────────────────────────────────────────────────

export function useDigitalIdentities(filters: any = {}) {
  return useQuery({
    queryKey: ['digital-identities', filters],
    queryFn: async () => {
      // Handle secondary residents filter
      let params = { ...filters };
      if (filters.type === 'secondary_residents') {
        // Don't pass type to backend, we'll filter on frontend
        delete params.type;
      }
      
      const { data } = await api.get('/admin/digital-identities', { params });
      
      // If secondary residents filter, filter the results on frontend
      if (filters.type === 'secondary_residents') {
        const secondaryResidentTypes = [
          'family_member_residential',
          'family_member_educational',
          'tenant_residential',
          'relative_residential',
          'student',
          'staff',
          'employee'
        ];
        
        const filtered = {
          ...data,
          data: (data.data || []).filter((item: any) => 
            secondaryResidentTypes.includes(item.digital_id_type)
          )
        };
        return filtered;
      }
      
      return data;
    },
  });
}

export function useIssueDigitalId() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (personId: number) => {
      const { data } = await api.post('/admin/digital-identities', { person_id: personId });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['digital-identities'] });
      qc.invalidateQueries({ queryKey: ['persons'] });
      toast.success('Digital ID issued successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to issue Digital ID');
    },
  });
}

// ─── Batch Register (used by RegisterOwner, FamilyMemberRegistration, etc.) ──

export function useBatchRegisterResidents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, persons, formData }: { propertyId: number; persons?: any[]; formData?: FormData }) => {
      const payload = formData || { persons };
      const config = formData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
      const { data } = await api.post(`/admin/properties/${propertyId}/residents/batch`, payload, config);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resident-requests'] });
      toast.success('Registration request submitted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to submit request');
    },
  });
}

export function useSubmitResidentRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const config = (payload instanceof FormData) ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
      const { data } = await api.post('/admin/resident-requests', payload, config);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['residents'] });
      qc.invalidateQueries({ queryKey: ['resident-requests'] });
      qc.invalidateQueries({ queryKey: ['verification-crosscheck'] });
      toast.success('Resident request submitted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to submit resident request');
    },
  });
}

// ─── Unit Residents ───────────────────────────────────────────────────────────

export function useUnitResidents(propertyId: number | undefined, unitId: number | undefined) {
  return useQuery({
    queryKey: ['unit-residents', propertyId, unitId],
    queryFn: async () => {
      const { data } = await api.get(`/admin/properties/${propertyId}/units/${unitId}`);
      return data.data;
    },
    enabled: !!propertyId && !!unitId,
  });
}
