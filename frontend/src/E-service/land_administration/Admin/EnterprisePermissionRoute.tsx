import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { EnterprisePermissions } from '../../../api/enterprises';
import { useEnterprisePermissions } from '../../../hooks/useEnterprises';

type Permission = keyof EnterprisePermissions;

export default function EnterprisePermissionRoute({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const { data, isLoading, isError } = useEnterprisePermissions();

  if (isLoading) {
    return <div className="py-16 text-center text-sm text-app-muted" role="status">Loading enterprise access...</div>;
  }

  if (isError || !data) {
    return <div className="py-16 text-center text-sm text-red-700" role="alert">Enterprise access could not be verified.</div>;
  }

  if (!data[permission]) {
    return <Navigate to="/la/dashboard" replace />;
  }

  return children;
}
