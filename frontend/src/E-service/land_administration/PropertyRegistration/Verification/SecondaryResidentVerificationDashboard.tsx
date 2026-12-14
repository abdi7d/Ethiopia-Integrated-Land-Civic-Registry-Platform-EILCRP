import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePendingSecondaryResidents } from '../../../../hooks/usePendingSecondaryResidents';

interface SecondaryResidentVerificationDashboardProps {
  token: string | null;
}

export default function SecondaryResidentVerificationDashboard({ token }: SecondaryResidentVerificationDashboardProps) {
  const navigate = useNavigate();
  const { requests, pagination, loading, error, fetchPendingRequests } = usePendingSecondaryResidents(token);
  const [filters, setFilters] = useState({
    property_id: undefined as number | undefined,
    owner_id: undefined as number | undefined,
    search: '',
    page: 1,
  });

  useEffect(() => {
    if (token) {
      fetchPendingRequests(filters);
    }
  }, [token, filters]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: key === 'search' ? value : (value ? parseInt(value) : ''),
      page: 1, // Reset to first page when filtering
    }));
  };

  if (!token) {
    navigate('/la/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-app-dark">Secondary Resident Verification</h1>
          <p className="text-gray-600 mt-2">Review and approve secondary resident registration requests</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search by Property Code</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Enter property code"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Property ID</label>
              <input
                type="number"
                value={filters.property_id}
                onChange={(e) => handleFilterChange('property_id', e.target.value)}
                placeholder="Filter by property"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Owner ID</label>
              <input
                type="number"
                value={filters.owner_id}
                onChange={(e) => handleFilterChange('owner_id', e.target.value)}
                placeholder="Filter by owner"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() =>
                  setFilters({
                    property_id: undefined,
                    owner_id: undefined,
                    search: '',
                    page: 1,
                  })
                }
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 font-medium">{error.message}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading requests...</p>
            </div>
          </div>
        )}

        {/* Requests Table */}
        {!loading && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {requests.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-600 text-lg">No pending requests found</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Property Code</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Owner</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Submitted</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Status</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {requests.map((request) => (
                        <tr key={request.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-app-dark">
                            {request.property.full_code}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {request.requester.first_name} {request.requester.last_name}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {new Date(request.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span className="inline-block px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                              Pending
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <button
                              onClick={() => navigate(`/la/admin/secondary-residents/${request.id}`)}
                              className="text-blue-600 hover:text-blue-800 font-medium"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination && pagination.last_page > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200 flex justify-between items-center">
                    <p className="text-sm text-gray-600">
                      Showing {requests.length} of {pagination.total} requests
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleFilterChange('page', Math.max(1, filters.page - 1).toString())}
                        disabled={filters.page === 1}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handleFilterChange('page', Math.min(pagination.last_page, filters.page + 1).toString())}
                        disabled={filters.page === pagination.last_page}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
