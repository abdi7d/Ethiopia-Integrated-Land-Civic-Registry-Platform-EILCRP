import { useQuery } from '@tanstack/react-query';
import { auditLogApi } from '../api/auditLogs';
import type { AuditLogFilters } from '../api/auditLogs';

/** Used in PropertyDetailPage — requires both model_type and model_id */
export function useAuditLogs(filters?: AuditLogFilters, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => auditLogApi.getAll(filters),
    enabled: !!(filters?.model_type && filters?.model_id) && (options?.enabled ?? true),
    staleTime: 60 * 1000,
    placeholderData: (prev) => prev,
  });
}

/**
 * Sprint 7 — useGlobalAuditLogs
 * System-wide audit log page — no model_id required.
 * Supports filtering by model_type, action, page, per_page.
 */
export function useGlobalAuditLogs(filters?: AuditLogFilters) {
  return useQuery({
    queryKey: ['global-audit-logs', filters],
    queryFn: () => auditLogApi.getAll(filters),
    enabled: true,
    staleTime: 60 * 1000,
    placeholderData: (prev) => prev,
  });
}
