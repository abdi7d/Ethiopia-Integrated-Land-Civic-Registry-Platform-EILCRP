import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthStore } from "@/store/useAuthStore";

type ProtectedRouteProps = {
  children: ReactNode;
};

/**
 * Guards dashboard routes.
 * Reads from Zustand store (reactive) instead of localStorage directly,
 * so logout triggers an immediate redirect without a page refresh.
 */
const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/la/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
