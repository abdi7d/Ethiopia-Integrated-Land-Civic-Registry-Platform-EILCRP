import { useState, useCallback, useEffect } from 'react';
import axios, { AxiosError } from 'axios';

interface DashboardData {
  property: {
    id: number;
    full_code: string;
    address: string;
    type: string;
    is_multi_unit: boolean;
    total_units: number;
    status: string;
  };
  ownership: {
    share: number;
    title_deed_number: string;
    ownership_type: string;
  };
  residents: Array<{
    id: number;
    name: string;
    type: string;
    status: string;
    created_at: string;
    digital_id: number | null;
  }>;
  household: {
    id: number;
    code: string;
    members_count: number;
  };
  verification_status: string;
}

interface DashboardError {
  message: string;
}

export const usePropertyDashboard = (token: string | null) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<DashboardError | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!token) {
      setError({ message: 'Not authenticated' });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axios.get<{ data: DashboardData } | DashboardData>('/api/property-portal/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Handle both response structures: { data: {...} } or direct {...}
      const dashboardData = (response.data as any).data || response.data;
      setData(dashboardData);
      return { success: true, data: dashboardData };
    } catch (err) {
      const axiosError = err as AxiosError<DashboardError>;
      const errorData = axiosError.response?.data || {
        message: 'Failed to fetch dashboard data',
      };

      setError(errorData);
      console.error('Dashboard fetch error:', errorData);
      return { success: false, error: errorData };
    } finally {
      setLoading(false);
    }
  }, [token]);

  const refreshResidents = useCallback(async () => {
    return fetchDashboard();
  }, [fetchDashboard]);

  // Auto-fetch on mount or token change
  useEffect(() => {
    if (token) {
      fetchDashboard();
    }
  }, [token, fetchDashboard]);

  return {
    data,
    loading,
    error,
    fetchDashboard,
    refreshResidents,
  };
};
