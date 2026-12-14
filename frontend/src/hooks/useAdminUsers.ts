import { useQuery } from '@tanstack/react-query';
import { adminUsersApi } from '../api/adminUsers';
import { queryKeys } from '../lib/queryKeys';

/**
 * Fetch admin users, optionally filtered by Spatie role.
 *
 * Used by:
 *  - OfficerAssignPanel in AdminApplicationDetail (role: 'superadmin')
 *  - Assigned officer filter dropdown in AdminApplicationList (role: 'superadmin')
 *
 * Data is cached for 5 minutes — officer lists change infrequently.
 */
export function useAdminUsers(role?: string, perPage = 100) {
  return useQuery({
    queryKey:  queryKeys.adminUsers.list({ role, per_page: perPage }),
    queryFn:   () => adminUsersApi.list({ role, per_page: perPage }),
    staleTime: 5 * 60 * 1000,
    select:    (data) => data.data, // Return just the array, not the paginated wrapper
  });
}
