import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { serviceStepApi } from "../api/serviceSteps";
import type { CreateStepPayload, UpdateStepPayload, ReorderItem } from "../api/serviceSteps";

export const STEP_QUERY_KEY = (serviceId: number) => ["services", serviceId, "steps"];

export function useServiceSteps(serviceId: number | null) {
  return useQuery({
    queryKey: STEP_QUERY_KEY(serviceId!),
    queryFn: () => serviceStepApi.getAll(serviceId!),
    enabled: !!serviceId,
  });
}

export function useCreateStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, payload }: { serviceId: number; payload: CreateStepPayload }) =>
      serviceStepApi.create(serviceId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}

export function useUpdateStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      serviceId,
      stepId,
      payload,
    }: {
      serviceId: number;
      stepId: number;
      payload: UpdateStepPayload;
    }) => serviceStepApi.update(serviceId, stepId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}

export function useDeleteStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, stepId }: { serviceId: number; stepId: number }) =>
      serviceStepApi.delete(serviceId, stepId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}

export function useReorderSteps() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, steps }: { serviceId: number; steps: ReorderItem[] }) =>
      serviceStepApi.reorder(serviceId, steps),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}
