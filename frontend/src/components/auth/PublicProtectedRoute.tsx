import { Navigate, Outlet } from "react-router-dom";
import { usePublicAuthStore } from "../../store/usePublicAuthStore";

/**
 * Guards all /dashboard/* routes for public (citizen) users.
 *
 * STRICT RULE: Reads from usePublicAuthStore (user_token), NOT useAuthStore (la_token).
 * Unauthenticated users are redirected to /login, NOT /la/login.
 */
const PublicProtectedRoute = () => {
  const { isAuthenticated } = usePublicAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default PublicProtectedRoute;
