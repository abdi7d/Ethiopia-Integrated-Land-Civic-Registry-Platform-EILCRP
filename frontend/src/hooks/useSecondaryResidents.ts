import { useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import apiPortal from '../api-portal';

interface Resident {
  id: number;
  name: string;
  type: string;
  status: string;
  created_at: string;
  digital_id: number | null;
}

interface ResidentsResponse {
  property_id: number;
  property_code: string;
  residents: Resident[];
  total: number;
}

interface ResidentsError {
  message: string;
}

export const useSecondaryResidents = (token: string | null, propertyId: number | null) => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ResidentsError | null>(null);

  const fetchResidents = useCallback(
    async (filters?: { status?: string; search?: string }) => {
      if (!token || !propertyId) {
        setError({ message: 'Missing token or property ID' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (filters?.status) params.append('status', filters.status);
        if (filters?.search) params.append('search', filters.search);

        const response = await apiPortal.get<{ data: ResidentsResponse }>(
          `/property-portal/properties/${propertyId}/residents?${params.toString()}`
        );

        // Extract data from response wrapper
        const responseData = (response.data as any).data || response.data;
        const residents = Array.isArray(responseData?.residents) ? responseData.residents : [];
        
        setResidents(residents);
        return { success: true, residents };
      } catch (err) {
        const axiosError = err as AxiosError<ResidentsError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to fetch residents',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token, propertyId]
  );

  const deleteResident = useCallback(
    async (residentId: number) => {
      if (!token || !propertyId) {
        setError({ message: 'Missing token or property ID' });
        return;
      }

      setLoading(true);
      setError(null);

      try {
        await apiPortal.delete(
          `/property-portal/properties/${propertyId}/residents/${residentId}`
        );

        // Remove from local state
        setResidents((prev) => prev.filter((r) => r.id !== residentId));
        return { success: true };
      } catch (err) {
        const axiosError = err as AxiosError<ResidentsError>;
        const errorData = axiosError.response?.data || {
          message: 'Failed to delete resident',
        };

        setError(errorData);
        return { success: false, error: errorData };
      } finally {
        setLoading(false);
      }
    },
    [token, propertyId]
  );

  return {
    residents,
    loading,
    error,
    fetchResidents,
    deleteResident,
  };
};
