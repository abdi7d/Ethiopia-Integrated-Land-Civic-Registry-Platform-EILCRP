import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { intakeFieldApi, type IntakeFieldPayload } from '../api/serviceIntakeFields';
import toast from 'react-hot-toast';

export const INTAKE_FIELD_KEYS = {
  list: (serviceId: number) => ['intake-fields', serviceId] as const,
};

export function useIntakeFields(serviceId: number) {
  return useQuery({
    queryKey: INTAKE_FIELD_KEYS.list(serviceId),
    queryFn: () => intakeFieldApi.list(serviceId),
    enabled: !!serviceId,
    staleTime: 60 * 1000,
  });
}

export function useCreateIntakeField(serviceId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: IntakeFieldPayload) => intakeFieldApi.create(serviceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTAKE_FIELD_KEYS.list(serviceId) });
      toast.success('Field added successfully.');
    },
    onError: () => toast.error('Failed to add field.'),
  });
}

export function useUpdateIntakeField(serviceId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ fieldId, payload }: { fieldId: number; payload: Partial<IntakeFieldPayload> }) =>
      intakeFieldApi.update(serviceId, fieldId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTAKE_FIELD_KEYS.list(serviceId) });
      toast.success('Field updated.');
    },
    onError: () => toast.error('Failed to update field.'),
  });
}

export function useDeleteIntakeField(serviceId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fieldId: number) => intakeFieldApi.delete(serviceId, fieldId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTAKE_FIELD_KEYS.list(serviceId) });
      toast.success('Field deleted.');
    },
    onError: () => toast.error('Failed to delete field.'),
  });
}
