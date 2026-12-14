import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  publicAuthApi,
  type LoginPayload,
  type RegisterPayload,
} from "../../api/public/auth";
import { usePublicAuthStore } from "../../store/usePublicAuthStore";

// ── Login ─────────────────────────────────────────────────────────────────

export const usePublicLoginMutation = (redirectTo = '/dashboard') => {
  const { setToken } = usePublicAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => publicAuthApi.login(payload),
    onSuccess: (data) => {
      setToken(data.token);
      // Seed the query cache immediately so useGetMe doesn't show '…' on first render
      queryClient.setQueryData(['public', 'me'], { user: data.user });
      navigate(redirectTo);
    },
  });
};

// ── Register ──────────────────────────────────────────────────────────────

export const usePublicRegisterMutation = () => {
  const { setToken } = usePublicAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => publicAuthApi.register(payload),
    onSuccess: (data) => {
      setToken(data.token);
      // Seed the query cache immediately
      queryClient.setQueryData(['public', 'me'], { user: data.user });
      navigate("/dashboard");
    },
  });
};

// ── Logout ────────────────────────────────────────────────────────────────

export const usePublicLogoutMutation = () => {
  const { logout } = usePublicAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => publicAuthApi.logout(),
    onSuccess: () => {
      // Clear local state (store handles localStorage cleanup)
      logout();
      navigate("/");
    },
    onError: () => {
      // Even if the API call fails, clear local state and go home
      logout();
      navigate("/");
    },
  });
};

// ── Get Me ────────────────────────────────────────────────────────────────

export const useGetMe = () => {
  const { isAuthenticated } = usePublicAuthStore();

  return useQuery({
    queryKey: ["public", "me"],
    queryFn: () => publicAuthApi.getMe(),
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000, // 10 minutes — don't refetch on every mount
    gcTime:    30 * 60 * 1000, // keep in cache 30 minutes after last use
    retry: 1,
  });
};
