import { useState, useCallback } from 'react';
import axios, { AxiosError } from 'axios';

interface ResidentFormData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  gender: 'male' | 'female';
  date_of_birth: string;
  phone?: string;
  email?: string;
  nationality: string;
  marital_status: string;
  occupation?: string;
  type: 'family_member' | 'tenant' | 'relative';
  relationship?: string;
  property_unit_id?: number;
  photo_path?: string;
}

interface SubmitResponse {
  message: string;
  requests: Array<{
    id: number;
    status: string;
    created_at: string;
  }>;
  total: number;
}

interface FormError {
  message: string;
  errors?: Record<string, string[]>;
}

export const useSecondaryResidentForm = (token: string | null, propertyId: number | null) => {
  const [residents, setResidents] = useState<ResidentFormData[]>([
    {
      first_name: '',
      middle_name: '',
      last_name: '',
      gender: 'male',
      date_of_birth: '',
      phone: '',
      email: '',
      nationality: 'Ethiopian',
      marital_status: 'single',
      occupation: '',
      type: 'family_member',
      relationship: '',
      property_unit_id: undefined,
      photo_path: '',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  const addResident = useCallback(() => {
    setResidents((prev) => [
      ...prev,
      {
        first_name: '',
        middle_name: '',
        last_name: '',
        gender: 'male',
        date_of_birth: '',
        phone: '',
        email: '',
        nationality: 'Ethiopian',
        marital_status: 'single',
        occupation: '',
        type: 'family_member',
        relationship: '',
        property_unit_id: undefined,
        photo_path: '',
      },
    ]);
  }, []);

  const removeResident = useCallback((index: number) => {
    setResidents((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateResident = useCallback((index: number, data: Partial<ResidentFormData>) => {
    setResidents((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...data };
      return updated;
    });
  }, []);

  const validateResident = useCallback((resident: ResidentFormData): string[] => {
    const errors: string[] = [];

    if (!resident.first_name || resident.first_name.length < 2) {
      errors.push('First name must be at least 2 characters');
    }
    if (!resident.last_name || resident.last_name.length < 2) {
      errors.push('Last name must be at least 2 characters');
    }
    if (!resident.gender) {
      errors.push('Gender is required');
    }
    if (!resident.date_of_birth) {
      errors.push('Date of birth is required');
    }
    if (!resident.nationality) {
      errors.push('Nationality is required');
    }
    if (!resident.marital_status) {
      errors.push('Marital status is required');
    }
    if (!resident.type) {
      errors.push('Resident type is required');
    }
    if ((resident.type === 'family_member' || resident.type === 'relative') && !resident.relationship) {
      errors.push('Relationship is required for this resident type');
    }
    if (resident.type === 'tenant' && !resident.property_unit_id) {
      errors.push('Unit selection is required for tenants');
    }

    return errors;
  }, []);

  const submitResidents = useCallback(async () => {
    if (!token || !propertyId) {
      setError({ message: 'Missing token or property ID' });
      return;
    }

    // Validate all residents
    const allErrors: Record<number, string[]> = {};
    residents.forEach((resident, index) => {
      const errors = validateResident(resident);
      if (errors.length > 0) {
        allErrors[index] = errors;
      }
    });

    if (Object.keys(allErrors).length > 0) {
      setError({
        message: 'Please fix validation errors',
        errors: allErrors as any,
      });
      return { success: false, errors: allErrors };
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axios.post<SubmitResponse>(
        `/api/property-portal/properties/${propertyId}/residents`,
        {
          residents: residents.map((r) => ({
            first_name: r.first_name,
            middle_name: r.middle_name || null,
            last_name: r.last_name,
            gender: r.gender,
            date_of_birth: r.date_of_birth,
            phone: r.phone || null,
            email: r.email || null,
            nationality: r.nationality,
            marital_status: r.marital_status,
            occupation: r.occupation || null,
            type: r.type,
            relationship: r.relationship || null,
            property_unit_id: r.property_unit_id || null,
            photo_path: r.photo_path || null,
          })),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Reset form
      setResidents([
        {
          first_name: '',
          middle_name: '',
          last_name: '',
          gender: 'male',
          date_of_birth: '',
          phone: '',
          email: '',
          nationality: 'Ethiopian',
          marital_status: 'single',
          occupation: '',
          type: 'family_member',
          relationship: '',
          property_unit_id: undefined,
          photo_path: '',
        },
      ]);

      return {
        success: true,
        message: response.data.message,
        total: response.data.total,
      };
    } catch (err) {
      const axiosError = err as AxiosError<FormError>;
      const errorData = axiosError.response?.data || {
        message: 'Failed to submit residents',
      };

      setError(errorData);
      return { success: false, error: errorData };
    } finally {
      setLoading(false);
    }
  }, [token, propertyId, residents, validateResident]);

  return {
    residents,
    loading,
    error,
    addResident,
    removeResident,
    updateResident,
    validateResident,
    submitResidents,
  };
};
