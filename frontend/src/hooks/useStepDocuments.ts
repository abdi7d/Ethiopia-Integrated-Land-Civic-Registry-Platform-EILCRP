import { useMutation, useQueryClient } from "@tanstack/react-query";
import { stepDocumentApi } from "../api/stepDocuments";
import type { AttachDocumentPayload, UpdateStepDocumentPayload } from "../api/stepDocuments";
import { STEP_QUERY_KEY } from "./useServiceSteps";

export function useAttachDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      serviceId,
      stepId,
      payload,
    }: {
      serviceId: number;
      stepId: number;
      payload: AttachDocumentPayload;
    }) => stepDocumentApi.attach(serviceId, stepId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}

export function useUpdateStepDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      serviceId,
      stepId,
      documentId,
      payload,
    }: {
      serviceId: number;
      stepId: number;
      documentId: number;
      payload: UpdateStepDocumentPayload;
    }) => stepDocumentApi.update(serviceId, stepId, documentId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}

export function useDetachDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      serviceId,
      stepId,
      documentId,
    }: {
      serviceId: number;
      stepId: number;
      documentId: number;
    }) => stepDocumentApi.detach(serviceId, stepId, documentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STEP_QUERY_KEY(variables.serviceId) });
    },
  });
}
