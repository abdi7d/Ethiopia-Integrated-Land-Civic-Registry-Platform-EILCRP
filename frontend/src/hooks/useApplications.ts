import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationApi } from '../api/applications';
import { queryKeys, type CitizenApplicationFilters } from '../lib/queryKeys';
import toast from 'react-hot-toast';

// ─── Queries ──────────────────────────────────────────────────────────────────

/** Fetch the apply form data for a service */
export function useApplyForm(serviceSlug: string) {
  return useQuery({
    queryKey: queryKeys.applications.form(serviceSlug),
    queryFn:  () => applicationApi.getApplyForm(serviceSlug),
    enabled:  !!serviceSlug,
    staleTime: 5 * 60 * 1000,
  });
}

/** Fetch the citizen's paginated application list with optional filters */
export function useApplicationList(filters: CitizenApplicationFilters = {}) {
  return useQuery({
    queryKey:        queryKeys.applications.list(filters),
    queryFn:         () => applicationApi.list(filters),
    placeholderData: (prev) => prev,
    staleTime:       60 * 1000,
  });
}

/** Fetch a single application detail */
export function useApplicationDetail(id: number) {
  return useQuery({
    queryKey:  queryKeys.applications.detail(id),
    queryFn:   () => applicationApi.get(id),
    enabled:   !!id,
    staleTime: 30 * 1000,
  });
}

/** Fetch dashboard summary counts (stat cards) */
export function useDashboardSummary() {
  return useQuery({
    queryKey:  queryKeys.applications.dashboard(),
    queryFn:   () => applicationApi.getDashboardSummary(),
    staleTime: 60 * 1000,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Submit a new application */
export function useSubmitApplication(serviceSlug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => applicationApi.submit(serviceSlug, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.dashboard() });
    },
    onError: () => {
      toast.error('Submission failed. Please check your connection and try again.');
    },
  });
}

/** Re-upload a rejected document */
export function useReuploadDocument(applicationId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ documentId, file }: { documentId: number; file: File }) =>
      applicationApi.reuploadDocument(documentId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(applicationId) });
      toast.success('Document re-uploaded successfully.');
    },
    onError: () => {
      toast.error('Upload failed. Please check the file type and size, then try again.');
    },
  });
}

/** Upload a new document for a step that is awaiting citizen action */
export function useUploadStepDocument(applicationId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ stepId, documentId, file }: { stepId: number; documentId: number; file: File }) =>
      applicationApi.uploadStepDocument(applicationId, stepId, documentId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(applicationId) });
      toast.success('Document uploaded successfully.');
    },
    onError: () => {
      toast.error('Upload failed. Please check the file type and size, then try again.');
    },
  });
}
