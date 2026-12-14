import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import toast from 'react-hot-toast';

export function useCrosscheckPending() {
  return useQuery({
    queryKey: ['verification-crosscheck'],
    queryFn: async () => {
      const { data } = await api.get('/admin/verification/crosscheck');
      return data;
    },
  });
}

export function useVerificationPropertyDetail(propertyId: number | null) {
  return useQuery({
    queryKey: ['verification-detail', propertyId],
    queryFn: async () => {
      const { data } = await api.get(`/admin/verification/crosscheck/${propertyId}`);
      return data;
    },
    enabled: !!propertyId,
  });
}

export function useApproveCrosscheck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, payload }: { propertyId: number; payload: any }) => {
      const { data } = await api.post(`/admin/verification/crosscheck/${propertyId}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['verification-crosscheck'] });
      qc.invalidateQueries({ queryKey: ['verification-detail'] });
      qc.invalidateQueries({ queryKey: ['properties'] });
      qc.invalidateQueries({ queryKey: ['persons'] });
      qc.invalidateQueries({ queryKey: ['households'] });
      qc.invalidateQueries({ queryKey: ['digital-identities'] });
      toast.success('Crosscheck approved and ID generated.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to approve crosscheck');
    },
  });
}

export function useRejectCrosscheck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, payload }: { propertyId: number; payload: { resident_request_id?: number | null; rejection_reason: string } }) => {
      const { data } = await api.post(`/admin/verification/crosscheck/${propertyId}/reject`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['verification-crosscheck'] });
      qc.invalidateQueries({ queryKey: ['verification-detail'] });
      qc.invalidateQueries({ queryKey: ['properties'] });
      qc.invalidateQueries({ queryKey: ['resident-requests'] });
      toast.success('Verification rejected and application updated.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reject verification');
    },
  });
}

export function useInstitutionalPending() {
  return useQuery({
    queryKey: ['verification-institutional'],
    queryFn: async () => {
      const { data } = await api.get('/admin/verification/institutional');
      return data;
    },
  });
}

export function useApproveInstitutional() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ propertyId, comments }: { propertyId: number; comments: string }) => {
      const { data } = await api.post(`/admin/verification/institutional/${propertyId}/approve`, { comments });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['verification-institutional'] });
      qc.invalidateQueries({ queryKey: ['properties'] });
      qc.invalidateQueries({ queryKey: ['persons'] });
      qc.invalidateQueries({ queryKey: ['households'] });
      qc.invalidateQueries({ queryKey: ['digital-identities'] });
      toast.success('Institutional verification approved and Digital ID generated.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to approve institutional verification');
    },
  });
}
