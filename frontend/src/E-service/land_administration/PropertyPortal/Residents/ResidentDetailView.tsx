import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePropertyDashboard } from '../../../../hooks/usePropertyDashboard';
import apiPortal from '../../../../api-portal';

interface ResidentDetailViewProps {
  token: string | null;
}

export default function ResidentDetailView({ token }: ResidentDetailViewProps) {
  const navigate = useNavigate();
  const { residentId } = useParams<{ residentId: string }>();
  const { data: dashboardData } = usePropertyDashboard(token);
  const [resident, setResident] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const propertyId = dashboardData?.property?.id;

  useEffect(() => {
    if (!token || !residentId || !propertyId) {
      if (!token || !residentId) {
        navigate('/la/property-portal/residents');
      }
      return;
    }
    loadResident();
  }, [token, residentId, propertyId]);

  const loadResident = async () => {
    if (!propertyId) return;
    
    setLoading(true);
    setError(null);

    try {
      const response = await apiPortal.get(
        `/property-portal/properties/${propertyId}/residents/${residentId}`
      );

      setResident(response.data.data);
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to load resident';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!propertyId) return;
    
    setDeleting(true);
    try {
      await apiPortal.delete(
        `/property-portal/properties/${propertyId}/residents/${residentId}`
      );

      toast.success('Resident deleted successfully');
      setTimeout(() => {
        navigate('/la/property-portal/residents');
      }, 1500);
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to delete resident';
      toast.error(message);
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (!token || !residentId) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <button
          onClick={() => navigate('/la/property-portal/residents')}
          className="text-blue-600 hover:text-blue-800 mb-6 flex items-center gap-2"
        >
          <ArrowLeft size={20} />
          Back to Residents
        </button>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-blue-600 mr-2" size={24} />
            <p className="text-gray-600">Loading resident details...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="text-red-600" size={20} />
            <div>
              <p className="text-red-800 font-medium">{error}</p>
              <button
                onClick={loadResident}
                className="text-red-600 hover:text-red-800 text-sm mt-1 font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Resident Details */}
        {!loading && resident && (
          <>
            {/* Header Card */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-app-dark">
                    {resident.request_data?.first_name} {resident.request_data?.last_name}
                  </h1>
                  <p className="text-gray-600 mt-1 capitalize">
                    {resident.request_type?.replace('add_', '') || 'Secondary Resident'}
                  </p>
                </div>
                <span
                  className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                    resident.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : resident.status === 'submitted'
                      ? 'bg-yellow-100 text-yellow-800'
                      : resident.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-app-dark'
                  }`}
                >
                  {resident.status}
                </span>
              </div>
            </div>

            {/* Personal Information */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold text-app-dark mb-4">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">First Name</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.first_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Middle Name</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.middle_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Last Name</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.last_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Gender</p>
                  <p className="text-lg font-medium text-app-dark capitalize">{resident.request_data?.gender || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Date of Birth</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.date_of_birth || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Nationality</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.nationality || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold text-app-dark mb-4">Contact Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Phone</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Email</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.email || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Residency Details */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold text-app-dark mb-4">Residency Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Marital Status</p>
                  <p className="text-lg font-medium text-app-dark capitalize">
                    {resident.request_data?.marital_status || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Occupation</p>
                  <p className="text-lg font-medium text-app-dark">{resident.request_data?.occupation || 'N/A'}</p>
                </div>
                {resident.request_data?.relationship && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Relationship</p>
                    <p className="text-lg font-medium text-app-dark capitalize">{resident.request_data.relationship}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-600 mb-1">Registered Date</p>
                  <p className="text-lg font-medium text-app-dark">
                    {new Date(resident.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Digital ID */}
            {resident.resulted_in?.digital_identity_id && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                <h2 className="text-xl font-bold text-blue-900 mb-4">Digital ID</h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-700 mb-1">Resident ID Number</p>
                    <p className="text-2xl font-bold text-blue-900">ID-{resident.resulted_in.digital_identity_id}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/la/property-portal/digital-ids/${resident.resulted_in.digital_identity_id}`)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                  >
                    View Digital ID
                  </button>
                </div>
              </div>
            )}

            {/* Actions */}
            {resident.status === 'submitted' && (
              <div className="bg-white rounded-lg shadow p-6">
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
                >
                  <Trash2 size={20} />
                  Delete Request
                </button>
              </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                  <h3 className="text-xl font-bold text-app-dark mb-4">Confirm Deletion</h3>
                  <p className="text-gray-600 mb-6">
                    Are you sure you want to delete this resident request? This action cannot be undone.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowDeleteModal(false)}
                      disabled={deleting}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDelete}
                      disabled={deleting}
                      className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 font-medium"
                    >
                      {deleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
