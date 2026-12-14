import api from '../api';

export interface SystemSetting {
  id: number;
  key: string;
  value: any;
  type: 'string' | 'integer' | 'boolean' | 'json';
  group: string;
  label?: string;
  description?: string;
}

export const systemSettingsApi = {
  getAll: async (): Promise<Record<string, SystemSetting[]>> => {
    const { data } = await api.get('/admin/settings');
    return data.data;
  },
  update: async (settings: Partial<SystemSetting>[]): Promise<void> => {
    await api.post('/admin/settings', { settings });
  },
  getSystemRoot: async (): Promise<any> => {
    const { data } = await api.get('/admin/settings/system-root');
    return data.data;
  },
  setSystemRoot: async (jurisdictionId: number | null): Promise<void> => {
    await api.post('/admin/settings/system-root', { jurisdiction_id: jurisdictionId });
  },
};
