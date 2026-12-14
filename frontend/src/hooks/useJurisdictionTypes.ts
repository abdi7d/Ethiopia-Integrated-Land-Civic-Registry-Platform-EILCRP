import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jurisdictionTypesApi } from "../api/jurisdictionTypes";
import type { JurisdictionType, CreateJurisdictionTypePayload, SyncHierarchyRulesPayload } from "../api/jurisdictionTypes";
import toast from "react-hot-toast";

export const JURISDICTION_TYPES_QUERY_KEY = ["jurisdiction-types"];

export function useJurisdictionTypes() {
  const queryClient = useQueryClient();

  const query = useQuery<JurisdictionType[]>({
    queryKey: JURISDICTION_TYPES_QUERY_KEY,
    queryFn: jurisdictionTypesApi.getAll,
    staleTime: 1000 * 60 * 15, // Cache for 15 minutes
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateJurisdictionTypePayload) => jurisdictionTypesApi.create(payload),
    onSuccess: () => {
      toast.success("Jurisdiction type created successfully");
      queryClient.invalidateQueries({ queryKey: JURISDICTION_TYPES_QUERY_KEY });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to create jurisdiction type");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<CreateJurisdictionTypePayload> }) =>
      jurisdictionTypesApi.update(id, payload),
    onSuccess: () => {
      toast.success("Jurisdiction type updated successfully");
      queryClient.invalidateQueries({ queryKey: JURISDICTION_TYPES_QUERY_KEY });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update jurisdiction type");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => jurisdictionTypesApi.delete(id),
    onSuccess: () => {
      toast.success("Jurisdiction type deleted successfully");
      queryClient.invalidateQueries({ queryKey: JURISDICTION_TYPES_QUERY_KEY });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to delete jurisdiction type");
    },
  });

  const syncRulesMutation = useMutation({
    mutationFn: (payload: SyncHierarchyRulesPayload) => jurisdictionTypesApi.syncRules(payload),
    onSuccess: () => {
      toast.success("Hierarchy rules updated successfully");
      queryClient.invalidateQueries({ queryKey: JURISDICTION_TYPES_QUERY_KEY });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to sync hierarchy rules");
    },
  });

  // Helper maps derived from fetched dynamic types
  const typesMap = new Map<string, JurisdictionType>();
  (query.data || []).forEach((t) => typesMap.set(t.code, t));

  const getTypeConfig = (code: string) => {
    const t = typesMap.get(code);
    if (!t) {
      return {
        label: code.charAt(0).toUpperCase() + code.slice(1).replace("_", " "),
        labelOm: "",
        combined: code,
        color: "#334155",
        dot: "#64748b",
        isTerminal: false,
      };
    }
    return {
      label: t.name,
      labelOm: t.name_om || "",
      combined: t.name_om ? `${t.name} → ${t.name_om}` : t.name,
      color: t.color || "#334155",
      dot: t.dot_color || "#64748b",
      isTerminal: t.is_terminal,
    };
  };

  const getAllowedParentCodes = (childCode: string): string[] => {
    const t = typesMap.get(childCode);
    if (!t || !t.allowed_parents) return [];
    return t.allowed_parents.map((p) => p.code);
  };

  const isTerminalType = (code: string): boolean => {
    return typesMap.get(code)?.is_terminal ?? false;
  };

  return {
    types: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    getTypeConfig,
    getAllowedParentCodes,
    isTerminalType,
    createType: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateType: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteType: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    syncRules: syncRulesMutation.mutateAsync,
    isSyncingRules: syncRulesMutation.isPending,
  };
}
