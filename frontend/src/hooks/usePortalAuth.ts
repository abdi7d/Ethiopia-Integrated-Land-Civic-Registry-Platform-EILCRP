/**
 * usePortalAuth — Sprint 6A
 *
 * Portal authentication hook. Login now returns the complete identity context
 * (property, primary_member, category, labels, allowed_membership_types) in
 * a single response — no follow-up API calls needed.
 */
import { useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import apiPortal from '../api-portal';
import { usePortalAuthStore, type PortalContext } from '@/store/usePortalAuthStore';

interface LoginPayload {
  username: string;
  pin: string;
}

interface LoginResponse extends PortalContext {
  message: string;
  token: string;
}

interface PinChangeResponse {
  message: string;
  token: string;
}

export const usePortalAuth = () => {
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const store = usePortalAuthStore();

  /**
   * Login with property code + PIN.
   * On success the full portal context is stored — category, labels,
   * primary_member, allowed_membership_types — all from one request.
   */
  const login = useCallback(async (username: string, pin: string) => {
    setLoading(true);
    setError(null);

    try {
      const { data } = await apiPortal.post<LoginResponse>('/property-portal/login', {
        username,
        pin,
      } satisfies LoginPayload);

      const { token, message, ...context } = data;

      store.setAuth(token, context as PortalContext);

      return {
        success: true,
        token,
        requires_pin_change: context.requires_pin_change,
        category: context.category,
        dashboard_type: context.dashboard_type,
        primary_member: context.primary_member,
      };
    } catch (err) {
      const msg = (err as AxiosError<any>).response?.data?.message ?? 'Login failed.';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [store]);

  /**
   * Change the portal PIN.
   * Updates the stored token after success.
   */
  const changePIN = useCallback(async (oldPin: string, newPin: string, newPinConfirmation: string) => {
    setLoading(true);
    setError(null);

    try {
      const { data } = await apiPortal.post<PinChangeResponse>('/property-portal/change-pin', {
        old_pin: oldPin,
        new_pin: newPin,
        new_pin_confirmation: newPinConfirmation,
      });

      // Update only the token — context stays the same
      store.setAuth(data.token, {
        property:                store.property,
        primary_member:          store.primary_member,
        category:                store.category,
        category_name:           store.category_name,
        dashboard_type:          store.dashboard_type,
        labels:                  store.labels,
        allowed_membership_types:store.allowed_membership_types,
        requires_pin_change:     false,
      });

      return { success: true, message: data.message };
    } catch (err) {
      const msg = (err as AxiosError<any>).response?.data?.message ?? 'PIN change failed.';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [store]);

  /**
   * Logout — revokes token on server and clears local state.
   */
  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await apiPortal.post('/property-portal/logout', {});
    } catch {
      // Best-effort — clear locally even if server fails
    } finally {
      store.clearAuth();
      setLoading(false);
    }
    return { success: true };
  }, [store]);

  return {
    login,
    changePIN,
    logout,
    loading,
    error,
    isAuthenticated: store.isAuthenticated,
    token:           store.token,
    propertyId:      store.propertyId,
    // Sprint 6A context — directly available, no extra API call
    property:        store.property,
    primaryMember:   store.primary_member,
    category:        store.category,
    dashboardType:   store.dashboard_type,
    labels:          store.labels,
    allowedTypes:    store.allowed_membership_types,
    requiresPinChange: store.requires_pin_change,
  };
};
