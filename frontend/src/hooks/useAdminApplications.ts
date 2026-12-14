import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApplicationApi, type AdminApplicationFilters } from '../api/adminApplications';
import { queryKeys } from '../lib/queryKeys';
import toast from 'react-hot-toast';

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useAdminApplicationList(filters: AdminApplicationFilters = {}) {
  return useQuery({
    queryKey:        queryKeys.adminApplications.list(filters),
    queryFn:         () => adminApplicationApi.list(filters),
    placeholderData: (prev) => prev, // Keep old data while re-fetching (no table unmount)
    staleTime:       30 * 1000,
  });
}

export function useAdminApplicationDetail(id: number) {
  return useQuery({
    queryKey:  queryKeys.adminApplications.detail(id),
    queryFn:   () => adminApplicationApi.get(id),
    enabled:   !!id,
    staleTime: 15 * 1000,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useAssignApplication(applicationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => adminApplicationApi.assign(applicationId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.detail(applicationId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.lists() });
      toast.success('Application assigned successfully.');
    },
    onError: () => toast.error('Failed to assign application.'),
  });
}

export function useTransitionApplication(applicationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { status: string; note?: string; rejection_reason?: string }) =>
      adminApplicationApi.transition(applicationId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.detail(applicationId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.lists() });
      toast.success('Status updated successfully.');
    },
    onError: () => toast.error('Failed to update status.'),
  });
}

export function useReviewDocument(applicationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      documentId: number;
      review_status: string;
      rejection_reason?: string;
      review_note?: string;
    }) =>
      adminApplicationApi.reviewDocument(payload.documentId, {
        review_status:    payload.review_status,
        rejection_reason: payload.rejection_reason,
        review_note:      payload.review_note,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.detail(applicationId) });
      toast.success('Document review saved.');
    },
    onError: () => toast.error('Failed to save document review.'),
  });
}

export function useAddNote(applicationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { note: string; is_visible_to_citizen: boolean }) =>
      adminApplicationApi.addNote(applicationId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.detail(applicationId) });
      toast.success('Note added.');
    },
    onError: () => toast.error('Failed to add note.'),
  });
}

export function useUpdateStep(applicationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { stepId: number; status: string; officer_note?: string }) =>
      adminApplicationApi.updateStep(payload.stepId, {
        status:       payload.status,
        officer_note: payload.officer_note,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications.detail(applicationId) });
      toast.success('Step updated.');
    },
    onError: () => toast.error('Failed to update step.'),
  });
}
