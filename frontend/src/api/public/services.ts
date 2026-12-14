import api from '../../api';
import type { Service } from '../services';
import type { PaginatedResponse } from '../pagination';

export interface PublicServiceParams {
  categoryId?: number;
  search?: string;
  page?: number;
  per_page?: number;
}

export const publicServiceApi = {
  getAll: async (params?: PublicServiceParams): Promise<PaginatedResponse<Service>> => {
    const query: Record<string, string> = {};
    if (params?.categoryId)  query.category_id = String(params.categoryId);
    if (params?.search)      query.search      = params.search;
    if (params?.page)        query.page        = String(params.page);
    if (params?.per_page)    query.per_page    = String(params.per_page);

    const { data } = await api.get('/public/services', { params: query });
    return { data: data.data, meta: data.meta };
  },

  getBySlug: async (slug: string): Promise<Service> => {
    const { data } = await api.get(`/public/services/${slug}`);
    return data.data;
  },
};
