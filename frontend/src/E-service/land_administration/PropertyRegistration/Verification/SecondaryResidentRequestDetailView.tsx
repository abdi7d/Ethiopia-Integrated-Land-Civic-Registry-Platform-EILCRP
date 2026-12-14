import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePendingSecondaryResidents } from '../../../../hooks/usePendingSecondaryResidents';

interface SecondaryResidentRequestDetailViewProps {
  token: string | null;
}

export default function SecondaryResidentRequestDetailView({ token }: SecondaryResidentRequestDetailViewProps) {
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  const { loading, error, fetchRequestDetail, approveRequest, rejectRequest } = usePendingSecondaryResidents(token);
  const [requestData, setRequestData] = useState<any>(null);
  const [residents, setResidents] = useState<any[]>([]);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (token && requestId) {
      loadRequestDetail();
    }
  }, [token, requestId]);

  const loadRequestDetail = async () => {
    if (!requestId) return;
    const result = await fetchRequestDetail(parseInt(requestId));
    if (result && result.success) {
      const data = result.data as any;
      setRequestData(data?.request);
      setResidents(data?.residents || []);
    }
  };

  const handleApprove = async () => {
    if (!requestId) return;
    setProcessing(true);
    const result = await approveRequest(parseInt(requestId), reviewNotes);
    setProcessing(false);

    if (result && result.success) {
      alert('Resident approved successfully!');
      navigate('/la/admin/secondary-residents');
    }
  };

  const handleReject = async () => {
    if (!requestId || !rejectionReason) {
      alert('Please provide a rejection reason');
      return;
    }
    setProcessing(true);
    const result = await rejectRequest(parseInt(requestId), rejectionReason);
    setProcessing(false);

    if (result && result.success) {
      alert('Request rejected successfully!');
      navigate('/la/admin/secondary-residents');
    }
  };

  if (!token) {
    navigate('/la/login');
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading request details...</p>
        </div>
      </div>
    );
  }

  if (error || !requestData) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="text-blue-600 hover:text-blue-800 mb-4 flex items-center gap-2"
          >
            ← Back
          </button>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 font-medium">{error?.message || 'Request not found'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:text-blue-800 mb-4 flex items-center gap-2"
        >
          ← Back
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-app-dark">Review Secondary Resident Request</h1>
          <p className="text-gray-600 mt-2">Request ID: {requestData.id}</p>
        </div>

        {/* Property & Owner Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-app-dark mb-4">Property Information</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Property Code</p>
                <p className="text-lg font-medium text-app-dark">{requestData.property?.full_code}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Submitted Date</p>
                <p className="text-lg font-medium text-app-dark">
                  {new Date(requestData.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-app-dark mb-4">Owner Information</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="text-lg font-medium text-app-dark">
                  {requestData.requester?.first_name} {requestData.requester?.last_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <span className="inline-block mt-1 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                  {requestData.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Residents Details */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-app-dark mb-4">Resident Information</h2>
          <div className="space-y-6">
            {residents.map((resident, index) => (
              <div key={index} className="border-b border-gray-200 pb-6 last:border-b-0 last:pb-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="text-lg font-medium text-app-dark">{resident.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Type</p>
                    <p className="text-lg font-medium text-app-dark capitalize">{resident.type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Gender</p>
                    <p className="text-lg font-medium text-app-dark capitalize">{resident.data.gender}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Date of Birth</p>
                    <p className="text-lg font-medium text-app-dark">{resident.data.date_of_birth}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Nationality</p>
                    <p className="text-lg font-medium text-app-dark">{resident.data.nationality}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Marital Status</p>
                    <p className="text-lg font-medium text-app-dark capitalize">{resident.data.marital_status}</p>
                  </div>
                  {resident.data.phone && (
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <p className="text-lg font-medium text-app-dark">{resident.data.phone}</p>
                    </div>
                  )}
                  {resident.data.email && (
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <p className="text-lg font-medium text-app-dark">{resident.data.email}</p>
                    </div>
                  )}
                  {resident.data.occupation && (
                    <div>
                      <p className="text-sm text-gray-600">Occupation</p>
                      <p className="text-lg font-medium text-app-dark">{resident.data.occupation}</p>
                    </div>
                  )}
                  {resident.data.relationship && (
                    <div>
                      <p className="text-sm text-gray-600">Relationship</p>
                      <p className="text-lg font-medium text-app-dark capitalize">{resident.data.relationship}</p>
                    </div>
                  )}
                </div>
                {resident.photo_path && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">Photo</p>
                    <img
                      src={resident.photo_path}
                      alt={resident.name}
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Review Notes */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-app-dark mb-4">Review Notes</h2>
          <textarea
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder="Add any notes about this approval (optional)"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 h-24"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={() => setShowApprovalModal(true)}
            disabled={processing}
            className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-medium transition"
          >
            {processing ? 'Processing...' : 'Approve'}
          </button>
          <button
            onClick={() => setShowRejectionModal(true)}
            disabled={processing}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 font-medium transition"
          >
            {processing ? 'Processing...' : 'Reject'}
          </button>
        </div>

        {/* Approval Confirmation Modal */}
        {showApprovalModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-app-dark mb-4">Confirm Approval</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to approve this secondary resident registration? A digital ID will be generated.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowApprovalModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApprove}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Confirm Approval
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {showRejectionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-app-dark mb-4">Reject Request</h3>
              <p className="text-gray-600 mb-4">Please provide a reason for rejection:</p>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 h-24 mb-4"
              />
              <div className="flex gap-4">
                <button
                  onClick={() => setShowRejectionModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={!rejectionReason}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
