import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemSettingsApi } from '../api/systemSettings';

export const useSystemSettings = () => {
  return useQuery({
    queryKey: ['system-settings'],
    queryFn: () => systemSettingsApi.getAll(),
  });
};

export const useSystemRoot = () => {
  return useQuery({
    queryKey: ['system-root'],
    queryFn: () => systemSettingsApi.getSystemRoot(),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for system root
  });
};

export const useUpdateSystemRoot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jurisdictionId: number | null) => systemSettingsApi.setSystemRoot(jurisdictionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system-root'] });
      // Invalidate all data that might be scoped
      queryClient.invalidateQueries();
    },
  });
};
