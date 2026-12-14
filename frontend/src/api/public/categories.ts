import api from '../../api';
import type { ServiceCategory } from '../serviceCategories';

export const publicCategoryApi = {
  getAll: async (): Promise<ServiceCategory[]> => {
    const { data } = await api.get('/public/service-categories');
    return data.data;
  },
};
