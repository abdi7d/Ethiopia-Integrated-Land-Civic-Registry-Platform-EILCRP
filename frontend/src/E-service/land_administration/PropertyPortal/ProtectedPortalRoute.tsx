/**
 * ProtectedPortalRoute — Sprint 6.8
 *
 * Guards all portal routes AND wraps them in PortalLayout
 * (fixed sidebar + fixed topnav + scrollable content area).
 */
import { Navigate } from 'react-router-dom';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';
import PortalLayout from './PortalLayout';

const ProtectedPortalRoute = () => {
  const isAuthenticated = usePortalAuthStore((s) => s.isAuthenticated);

  // Fallback: check legacy localStorage keys for existing sessions
  const legacyToken      = localStorage.getItem('propertyToken');
  const legacyPropertyId = localStorage.getItem('propertyId');
  const hasValidAuth     = !!(legacyToken && legacyPropertyId);

  if (!isAuthenticated && !hasValidAuth) {
    return <Navigate to="/la/property-login" replace />;
  }

  // PortalLayout renders the sidebar + topnav and places <Outlet /> in the content area
  return <PortalLayout />;
};

export default ProtectedPortalRoute;
