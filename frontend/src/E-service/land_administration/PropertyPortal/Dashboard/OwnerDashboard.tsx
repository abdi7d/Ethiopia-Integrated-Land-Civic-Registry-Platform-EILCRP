import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePropertyDashboard } from '../../../../hooks/usePropertyDashboard';

interface OwnerDashboardProps {
  token: string | null;
}

export default function OwnerDashboard({ token }: OwnerDashboardProps) {
  const navigate = useNavigate();
  const { data, loading, error, fetchDashboard } = usePropertyDashboard(token);

  useEffect(() => {
    if (!token) {
      navigate('/la/property-portal/login');
    }
  }, [token, navigate]);

  if (!token) return null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 font-medium">{error.message}</p>
            <button
              onClick={fetchDashboard}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  // Ensure residents is an array
  const residents = Array.isArray(data.residents) ? data.residents : [];

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-app-dark">Property Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome to your property management portal</p>
        </div>

        {/* Property Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Property Info Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-app-dark mb-4">Property Details</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Property Code</p>
                <p className="text-lg font-medium text-app-dark">{data.property.full_code}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type</p>
                <p className="text-lg font-medium text-app-dark">{data.property.type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Address</p>
                <p className="text-lg font-medium text-app-dark">{data.property.address}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <span className="inline-block mt-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  {data.property.status}
                </span>
              </div>
            </div>
          </div>

          {/* Ownership Info Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-app-dark mb-4">Ownership Information</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Ownership Type</p>
                <p className="text-lg font-medium text-app-dark capitalize">{data.ownership.ownership_type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Ownership Share</p>
                <p className="text-lg font-medium text-app-dark">{(data.ownership.share * 100).toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Title Deed Number</p>
                <p className="text-lg font-medium text-app-dark">{data.ownership.title_deed_number || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-2">Total Units</p>
            <p className="text-3xl font-bold text-blue-600">{data.property.total_units}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-2">Active Residents</p>
            <p className="text-3xl font-bold text-green-600">{residents.filter(r => r.status === 'active').length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-2">Pending Requests</p>
            <p className="text-3xl font-bold text-yellow-600">{residents.filter(r => r.status === 'submitted').length}</p>
          </div>
        </div>

        {/* Secondary Residents Table */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-app-dark">Secondary Residents</h2>
            <button
              onClick={() => navigate('/la/property-portal/residents/add')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              + Add Resident
            </button>
          </div>

          {residents.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No residents registered yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Name</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Type</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Registered</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {residents.map((resident) => (
                    <tr key={resident.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-app-dark">{resident.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 capitalize">{resident.type}</td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                            resident.status === 'active'
                              ? 'bg-green-100 text-green-800'
                              : resident.status === 'submitted'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-app-dark'
                          }`}
                        >
                          {resident.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(resident.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button
                          onClick={() => navigate(`/la/property-portal/residents/${resident.id}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Household Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-app-dark mb-4">Household Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600">Household Code</p>
              <p className="text-lg font-medium text-app-dark">{data.household.code}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Members</p>
              <p className="text-lg font-medium text-app-dark">{data.household.members_count}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Verification Status</p>
              <p className="text-lg font-medium text-app-dark capitalize">{data.verification_status}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
