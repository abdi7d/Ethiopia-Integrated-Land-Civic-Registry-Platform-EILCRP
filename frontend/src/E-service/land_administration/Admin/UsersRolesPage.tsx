import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, Shield, Users, Loader2 } from 'lucide-react';
import { adminUsersApi } from '../../../api/adminUsers';
import { queryKeys } from '../../../lib/queryKeys';

const PAGE_SIZE = 20;

export default function UsersRolesPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: queryKeys.adminUsers.list({ page, per_page: PAGE_SIZE }),
    queryFn: () => adminUsersApi.list({ page, per_page: PAGE_SIZE }),
  });

  const users = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0d2137] flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0d2137]">Users &amp; Roles</h1>
            <p className="text-sm text-slate-400">Read-only directory of system users and assigned roles.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Refresh user directory"
          className="flex items-center gap-2 px-3 py-2 border border-slate-200 text-[12px] text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="bg-white border border-slate-200 shadow-sm">
        {isLoading ? (
          <div className="py-16 text-center" role="status">
            <Loader2 size={28} className="animate-spin text-[#1a56db] mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Loading users...</p>
          </div>
        ) : isError ? (
          <div className="py-16 text-center" role="alert">
            <AlertCircle size={32} className="text-red-500 mx-auto mb-3" />
            <p className="text-slate-600 text-sm mb-4">Could not load the user directory.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-3 py-2 border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
            >
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center">
            <Shield size={32} className="text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No users found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">ID</th>
                  <th scope="col" className="px-4 py-3 font-bold">Name</th>
                  <th scope="col" className="px-4 py-3 font-bold">Email</th>
                  <th scope="col" className="px-4 py-3 font-bold">Roles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-500">{user.id}</td>
                    <td className="px-4 py-3 font-semibold text-[#0d2137]">{user.name}</td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="px-4 py-3">
                      {user.roles.length === 0 ? (
                        <span className="text-slate-400">No roles assigned</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {user.roles.map((role) => (
                            <span
                              key={role}
                              className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && !isError && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-[11px] text-slate-500">
            <span>{meta.total.toLocaleString()} total users</span>
            {meta.last_page > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page <= 1 || isFetching}
                  className="px-2 py-1 border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft size={14} />
                </button>
                <span>Page {meta.current_page} of {meta.last_page}</span>
                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page >= meta.last_page || isFetching}
                  className="px-2 py-1 border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-slate-400">
        This directory is read-only. User accounts and role assignments cannot be changed here.
      </p>
    </div>
  );
}
