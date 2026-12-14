import { useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import api from '../api';

interface PendingRequest {
  id: number;
  property: {
    id: number;
    full_code: string;
    property_type_id: number;
  };
  requester: {
    id: number;
    first_name: string;
    middle_name: string;
    last_name: string;
  };
  created_at: string;
}

interface PendingRequestsResponse {
  data: PendingRequest[];
  pagination: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
}

interface RequestDetailResponse {
  request: any;
  residents: Array<{
    name: string;
    type: string;
    data: any;
    photo_path?: string;
  }>;
}

interface ApprovalResponse {
  message: string;
  request: any;
  digital_ids: Array<{
    id: number;
    resident_id_number: string;
    person_name: string;
  }>;
}

interface AdminError {
  message: string;
}

export const usePendingSecondaryResidents = (token: string | null) => {
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AdminError | null>(null);

  const fetchPendingRequests = useCallback(
    async (filters?: { property_id?: number; owner_id?: number; status?: string; search?: string; page?: number }) => {
      if (!token) {
        setError({ message: 'Not authenticated' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (filters?.property_id) params.append('property_id', filters.property_id.toString());
        if (filters?.owner_id) params.append('owner_id', filters.owner_id.toString());
        if (filters?.status) params.append('status', filters.status);
        if (filters?.search) params.append('search', filters.search);
        if (filters?.page) params.append('page', filters.page.toString());

        const response = await api.get<PendingRequestsResponse>(
          `/admin/secondary-residents/pending?${params.toString()}`
        );

        // Handle both response structures
        const responseData = response.data.data || response.data;
        const data = Array.isArray(responseData) ? responseData : ((responseData as any)?.data || []);
        const pagination = (response.data as any).pagination || (responseData as any).pagination;

        setRequests(data);
        setPagination(pagination);
        return { success: true, requests: data, pagination };
      } catch (err) {
        const axiosError = err as AxiosError<AdminError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to fetch pending requests',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  const fetchRequestDetail = useCallback(
    async (requestId: number) => {
      if (!token) {
        setError({ message: 'Not authenticated' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await api.get<{ data: RequestDetailResponse }>(
          `/admin/secondary-residents/${requestId}`
        );

        // Extract the data from the response wrapper
        const responseData = response.data.data || response.data;
        return { success: true, data: responseData };
      } catch (err) {
        const axiosError = err as AxiosError<AdminError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to fetch request details',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  const approveRequest = useCallback(
    async (requestId: number, reviewNotes?: string) => {
      if (!token) {
        setError({ message: 'Not authenticated' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await api.post<ApprovalResponse>(
          `/admin/secondary-residents/${requestId}/approve`,
          {
            review_notes: reviewNotes || null,
          }
        );

        // Extract the data from the response wrapper
        const responseData = (response.data as any).data || response.data;
        return { success: true, data: responseData };
      } catch (err) {
        const axiosError = err as AxiosError<AdminError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to approve request',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  const rejectRequest = useCallback(
    async (requestId: number, reviewNotes: string) => {
      if (!token) {
        setError({ message: 'Not authenticated' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await api.post(
          `/admin/secondary-residents/${requestId}/reject`,
          {
            review_notes: reviewNotes,
          }
        );

        // Extract the data from the response wrapper
        const responseData = (response.data as any).data || response.data;
        return { success: true, data: responseData };
      } catch (err) {
        const axiosError = err as AxiosError<AdminError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to reject request',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  return {
    requests,
    pagination,
    loading,
    error,
    fetchPendingRequests,
    fetchRequestDetail,
    approveRequest,
    rejectRequest,
  };
};
