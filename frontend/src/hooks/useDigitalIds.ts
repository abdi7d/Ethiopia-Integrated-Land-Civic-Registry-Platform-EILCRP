import { useState, useCallback, useEffect } from 'react';
import { AxiosError } from 'axios';
import apiPortal from '../api-portal';

interface DigitalId {
  id: number;
  resident_id_number: string;
  person_name?: string;
  residency_type?: string;
  digital_id_type?: string;
  person?: any;
  created_at: string;
  status?: string;
}

interface DigitalIdsResponse {
  data: DigitalId[];
}

interface DigitalIdError {
  message: string;
}

export const useDigitalIds = (token: string | null, propertyId: number | null) => {
  const [digitalIds, setDigitalIds] = useState<DigitalId[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<DigitalIdError | null>(null);

  const fetchDigitalIds = useCallback(async () => {
    if (!token || !propertyId) {
      setError({ message: 'Missing token or property ID' });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await apiPortal.get<DigitalIdsResponse>(
        `/property-portal/properties/${propertyId}/digital-ids`
      );

      // Extract digital_ids from the response data and map to expected format
      const digitalIdsData = (response.data as any).data?.digital_ids || response.data.data || [];
      
      // Map the data to include person_name and residency_type for compatibility
      const mappedData = digitalIdsData.map((id: any) => ({
        ...id,
        person_name: id.person ? `${id.person.first_name || ''} ${id.person.middle_name || ''} ${id.person.last_name || ''}`.trim() : 'Unknown',
        residency_type: id.digital_id_type || 'unknown',
      }));
      
      setDigitalIds(mappedData);
      return { success: true, digitalIds: mappedData };
    } catch (err) {
      const axiosError = err as AxiosError<DigitalIdError>;
      const errorData = axiosError.response?.data || {
        message: 'Failed to fetch digital IDs',
      };

      setError(errorData);
      return { success: false, error: errorData };
    } finally {
      setLoading(false);
    }
  }, [token, propertyId]);

  // Auto-fetch on mount or when dependencies change
  useEffect(() => {
    if (token && propertyId) {
      fetchDigitalIds();
    }
  }, [token, propertyId, fetchDigitalIds]);

  return {
    digitalIds,
    loading,
    error,
    fetchDigitalIds,
  };
};
