import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, ExternalLink, FilePlus2, Pencil, Send, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import type { EnterpriseRole, EnterpriseStatus } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import type { BreadcrumbItem } from '../../../components/common/Breadcrumb';
import { useEnterprise, useEnterprisePermissions } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseError, EnterpriseLoading, EnterprisePageHeader, EnterpriseStatusBadge } from './EnterpriseUi';
import {
  ENTERPRISE_DOCUMENT_TYPES,
  getCurrentEnterpriseDocuments,
  getEnterpriseDocumentTypeLabel,
  getRequiredEnterpriseDocumentTypes,
} from './enterpriseDocuments';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const roleLabels: Record<EnterpriseRole, string> = {
  enterprise_administrator: 'Enterprise administrator',
  registration_officer: 'Registration officer',
  verification_officer: 'Verification officer',
  data_entry_officer: 'Data entry officer',
  report_officer: 'Report officer',
  auditor: 'Auditor',
};

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return <div><dt className="text-[9px] font-bold uppercase tracking-wide text-app-muted">{label}</dt><dd className="mt-1 break-words text-xs text-app-dark">{value || 'Not provided'}</dd></div>;
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border border-app-muted/30 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-app-muted/20 bg-slate-50 px-4 py-3">
        <h2 className="text-[10px] font-black uppercase tracking-wider text-app-dark">{title}</h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export default function EnterpriseDetailPage() {
  const { id: routeId } = useParams();
  const id = Number(routeId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: permissions } = useEnterprisePermissions();
  const { data: enterprise, isLoading, isError, refetch } = useEnterprise(id);
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<EnterpriseRole>('registration_officer');
  const [personSearch, setPersonSearch] = useState('');
  const [representative, setRepresentative] = useState({
    person_id: null as number | null,
    name: '',
    representative_type: '',
    position: '',
    email: '',
    phone: '',
    is_primary: false,
  });
  const [documentType, setDocumentType] = useState<string>(ENTERPRISE_DOCUMENT_TYPES[0][0]);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentReviewRemarks, setDocumentReviewRemarks] = useState<Record<number, string>>({});

  const usersQuery = useQuery({
    queryKey: queryKeys.enterprises.users(id),
    queryFn: () => enterpriseApi.users(id),
    enabled: Number.isSafeInteger(id) && id > 0 && Boolean(enterprise?.permissions?.manage_users),
  });

  const peopleQuery = useQuery({
    queryKey: queryKeys.enterprises.people(id, personSearch.trim()),
    queryFn: () => enterpriseApi.people(id, personSearch.trim()),
    enabled: Number.isSafeInteger(id) && id > 0 && personSearch.trim().length >= 2 && Boolean(enterprise?.permissions?.manage_representatives),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.detail(id) });
  const invalidateUsers = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.users(id) }),
      invalidate(),
    ]);
  };
  const assignUserMutation = useMutation({
    mutationFn: (selectedRole: EnterpriseRole) => enterpriseApi.assignUser(id, Number(userId), selectedRole),
    onSuccess: async () => {
      toast.success('Enterprise user assigned.');
      setUserId('');
      await invalidateUsers();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Enterprise user could not be assigned.')),
  });
  const deactivateUserMutation = useMutation({
    mutationFn: (membershipId: number) => enterpriseApi.deactivateUser(id, membershipId),
    onSuccess: async () => {
      toast.success('Enterprise user deactivated.');
      await invalidateUsers();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Enterprise user could not be deactivated.')),
  });
  const submitMutation = useMutation({
    mutationFn: () => enterpriseApi.submit(id),
    onSuccess: async () => { toast.success('Enterprise submitted for verification.'); await queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.all }); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Enterprise could not be submitted.')),
  });
  const statusMutation = useMutation({
    mutationFn: (status: EnterpriseStatus) => enterpriseApi.setStatus(id, status),
    onSuccess: async () => { toast.success('Enterprise status updated.'); await queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.all }); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Status could not be updated.')),
  });
  const representativeMutation = useMutation({
    mutationFn: () => enterpriseApi.addRepresentative(id, representative),
    onSuccess: async () => {
      toast.success('Representative added.');
      setRepresentative({ person_id: null, name: '', representative_type: '', position: '', email: '', phone: '', is_primary: false });
      setPersonSearch('');
      await invalidate();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Representative could not be added.')),
  });
  const deactivateRepresentativeMutation = useMutation({
    mutationFn: (representativeId: number) => enterpriseApi.deactivateRepresentative(id, representativeId),
    onSuccess: async () => { toast.success('Representative deactivated.'); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Representative could not be deactivated.')),
  });
  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!documentFile) throw new Error('Choose a document file first.');
      return enterpriseApi.uploadDocument(id, documentType, documentFile);
    },
    onSuccess: async () => { toast.success('Document uploaded securely.'); setDocumentFile(null); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Document could not be uploaded.')),
  });
  const reviewDocumentMutation = useMutation({
    mutationFn: ({ documentId, status, remarks }: { documentId: number; status: 'accepted' | 'rejected'; remarks?: string }) => enterpriseApi.reviewDocument(id, documentId, status, remarks),
    onSuccess: async () => { toast.success('Document review saved.'); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Document review could not be saved.')),
  });

  const handleRepresentativeSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    representativeMutation.mutate();
  };
  const handleDocumentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    uploadMutation.mutate();
  };
  const downloadDocument = async (documentId: number, fileName: string) => {
    try {
      const blob = await enterpriseApi.downloadDocument(id, documentId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getEnterpriseErrorMessage(error, 'Document could not be downloaded.'));
    }
  };

  if (!Number.isSafeInteger(id) || id < 1) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">Invalid enterprise identifier.</div>;
  if (isLoading) return <EnterpriseLoading />;
  if (isError || !enterprise) return <EnterpriseError onRetry={() => void refetch()} />;
  const recordPermissions = enterprise.permissions ?? permissions;
  const currentDocuments = getCurrentEnterpriseDocuments(enterprise.documents);
  const currentDocumentIds = new Set(currentDocuments.map((document) => document.id));
  const currentDocumentsByType = new Map(currentDocuments.map((document) => [document.document_type, document]));
  const requiredDocumentTypes = getRequiredEnterpriseDocumentTypes(enterprise);
  const assignableRoles = usersQuery.data?.assignable_roles ?? [];
  const selectedRole = assignableRoles.includes(role) ? role : assignableRoles[0] ?? role;
  const breadcrumbs: BreadcrumbItem[] = [
    { label: 'Enterprise Dashboard', onClick: () => navigate('/la/dashboard/enterprises') },
    { label: 'Enterprise Registry', onClick: () => navigate('/la/dashboard/enterprises/registry') },
    { label: enterprise.name, isLast: true },
  ];

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title={enterprise.name}
        description={`${enterprise.enterprise_number} | ${enterprise.jurisdiction?.name ?? 'Jurisdiction unavailable'}`}
        breadcrumbs={breadcrumbs}
        onBack={() => navigate('/la/dashboard/enterprises/registry')}
        stats={[
          { label: 'REGISTRATION STATUS', value: enterprise.status.replaceAll('_', ' ') },
          { label: 'JURISDICTION', value: enterprise.jurisdiction?.name ?? 'Not available' },
          { label: 'REGISTERED', value: new Date(enterprise.created_at).toLocaleDateString() },
        ]}
        action={<div className="flex flex-wrap gap-2">
          {recordPermissions?.edit && <Link to={`/la/dashboard/enterprises/registry/${id}/edit`} className="inline-flex items-center gap-2 border border-app-muted/40 bg-white px-3 py-2 text-xs font-bold"><Pencil size={13} /> Edit</Link>}
          {recordPermissions?.submit && ['draft', 'rejected'].includes(enterprise.status) && <button type="button" disabled={submitMutation.isPending} onClick={() => submitMutation.mutate()} className="inline-flex items-center gap-2 bg-app-accent px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><Send size={13} /> Submit for verification</button>}
        </div>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border border-app-muted/30 bg-white p-4">
        <div className="flex items-center gap-3"><EnterpriseStatusBadge status={enterprise.status} /><span className="text-[10px] text-app-muted">Created {new Date(enterprise.created_at).toLocaleDateString()}</span></div>
        {recordPermissions?.manage_status && <div className="flex flex-wrap gap-2">
          {enterprise.status === 'verified' && <button type="button" onClick={() => statusMutation.mutate('active')} className="border border-emerald-300 px-3 py-1.5 text-[10px] font-bold text-emerald-800">Activate</button>}
          {enterprise.status === 'active' && <button type="button" onClick={() => statusMutation.mutate('suspended')} className="border border-orange-300 px-3 py-1.5 text-[10px] font-bold text-orange-800">Suspend</button>}
          {enterprise.status === 'suspended' && <button type="button" onClick={() => statusMutation.mutate('active')} className="border border-emerald-300 px-3 py-1.5 text-[10px] font-bold text-emerald-800">Reactivate</button>}
          {recordPermissions?.archive && ['verified', 'active', 'suspended'].includes(enterprise.status) && <button type="button" onClick={() => statusMutation.mutate('archived')} className="border border-slate-300 px-3 py-1.5 text-[10px] font-bold text-slate-700">Archive</button>}
        </div>}
      </div>

      <Section title="Enterprise information">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Detail label="Trade name" value={enterprise.trade_name} />
          <Detail label="Registration number" value={enterprise.registration_number} />
          <Detail label="Enterprise type" value={enterprise.enterprise_type} />
          <Detail label="Category / industry" value={[enterprise.business_category, enterprise.industry].filter(Boolean).join(' / ')} />
          <Detail label="Established" value={enterprise.established_at} />
          <Detail label="Registration date" value={enterprise.registration_date} />
          <Detail label="Legal entity" value={enterprise.legal_entity_type} />
          <Detail label="Legal status" value={enterprise.legal_status} />
          <Detail label="Business license" value={enterprise.business_license_number} />
          <Detail label="TIN" value={enterprise.tax_identification_number} />
          <Detail label="Registration authority" value={enterprise.registration_authority} />
          <Detail label="Official email" value={enterprise.official_email} />
          <Detail label="Phone" value={enterprise.phone_number} />
          <Detail label="Alternative phone" value={enterprise.alternative_phone} />
          <Detail label="Website" value={enterprise.website} />
          <Detail label="Address" value={enterprise.specific_address} />
          <Detail label="Coordinates" value={enterprise.latitude && enterprise.longitude ? `${enterprise.latitude}, ${enterprise.longitude}` : null} />
          <Detail label="Registered by" value={enterprise.registered_by?.name} />
          <Detail label="Verified by" value={enterprise.verified_by?.name} />
        </dl>
        {(enterprise.description || enterprise.business_activities) && <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
          {enterprise.description && <div><h3 className="text-[9px] font-bold uppercase text-app-muted">Description</h3><p className="mt-1 whitespace-pre-wrap text-xs text-app-dark">{enterprise.description}</p></div>}
          {enterprise.business_activities && <div><h3 className="text-[9px] font-bold uppercase text-app-muted">Business activities</h3><p className="mt-1 whitespace-pre-wrap text-xs text-app-dark">{enterprise.business_activities}</p></div>}
        </div>}
      </Section>

      {recordPermissions?.manage_users && (
        <Section title="Enterprise user access">
          {usersQuery.isLoading ? <EnterpriseLoading label="Loading enterprise users..." /> : usersQuery.isError || !usersQuery.data ? (
            <EnterpriseError onRetry={() => void usersQuery.refetch()} />
          ) : (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  assignUserMutation.mutate(selectedRole);
                }}
                className="mb-4 grid grid-cols-1 gap-3 border border-app-muted/20 bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <label className="text-[9px] font-bold text-slate-600">
                  Existing system user
                  <select
                    required
                    value={userId}
                    onChange={(event) => setUserId(event.target.value)}
                    className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs"
                  >
                    <option value="">Select user</option>
                    {usersQuery.data.available_users.map((user) => (
                      <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
                    ))}
                  </select>
                </label>
                <label className="text-[9px] font-bold text-slate-600">
                  Enterprise role
                  <select
                    required
                    value={selectedRole}
                    onChange={(event) => setRole(event.target.value as EnterpriseRole)}
                    className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs"
                  >
                    {assignableRoles.map((assignableRole) => (
                      <option key={assignableRole} value={assignableRole}>{roleLabels[assignableRole]}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={!userId || assignUserMutation.isPending || assignableRoles.length === 0}
                  className="inline-flex items-center justify-center gap-2 self-end bg-app-accent px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40"
                >
                  <UserPlus size={13} /> Assign
                </button>
              </form>
              {usersQuery.data.members.length === 0 ? (
                <p className="py-6 text-center text-xs text-app-muted">No users assigned to this enterprise.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {usersQuery.data.members.map((member) => (
                    <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-xs font-bold text-app-dark">{member.user?.name ?? 'Unknown user'}</p>
                        <p className="mt-1 text-[10px] text-app-muted">
                          {member.user?.email ?? ''} | {roleLabels[member.role]}
                        </p>
                      </div>
                      {member.is_active ? (
                        <button
                          type="button"
                          disabled={deactivateUserMutation.isPending}
                          onClick={() => deactivateUserMutation.mutate(member.id)}
                          className="text-[10px] font-bold text-red-700"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <span className="text-[9px] font-bold uppercase text-slate-400">Inactive</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Section>
      )}

      <Section title="Representatives" action={recordPermissions?.manage_representatives ? <span className="text-[9px] text-app-muted">Link a registered Person record when applicable.</span> : undefined}>
        {recordPermissions?.manage_representatives && <form onSubmit={handleRepresentativeSubmit} className="mb-4 grid grid-cols-1 gap-3 border border-app-muted/20 bg-slate-50 p-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-[9px] font-bold text-slate-600 sm:col-span-2">Search registered persons
            <input value={personSearch} onChange={(event) => setPersonSearch(event.target.value)} placeholder="Enter at least 2 characters" className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
            {peopleQuery.data && peopleQuery.data.length > 0 && <select aria-label="Select registered person" value={representative.person_id ?? ''} onChange={(event) => {
              const person = peopleQuery.data?.find((item) => item.id === Number(event.target.value));
              setRepresentative((current) => ({ ...current, person_id: person?.id ?? null, name: person?.name ?? current.name, email: person?.email ?? current.email, phone: person?.phone ?? current.phone }));
            }} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs">
              <option value="">Select a person or enter manually</option>
              {peopleQuery.data.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>}
          </label>
          <label className="text-[9px] font-bold text-slate-600">Representative name *
            <input required value={representative.name} onChange={(event) => setRepresentative((current) => ({ ...current, name: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Role / type *
            <input required maxLength={40} value={representative.representative_type} onChange={(event) => setRepresentative((current) => ({ ...current, representative_type: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Position
            <input value={representative.position} onChange={(event) => setRepresentative((current) => ({ ...current, position: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Email
            <input type="email" value={representative.email} onChange={(event) => setRepresentative((current) => ({ ...current, email: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Phone
            <input type="tel" value={representative.phone} onChange={(event) => setRepresentative((current) => ({ ...current, phone: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-2 py-2 text-xs" />
          </label>
          <label className="flex items-center gap-2 text-[10px] text-slate-700"><input type="checkbox" checked={representative.is_primary} onChange={(event) => setRepresentative((current) => ({ ...current, is_primary: event.target.checked }))} /> Primary representative</label>
          <button type="submit" disabled={representativeMutation.isPending} className="inline-flex items-center justify-center gap-2 bg-app-accent px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50"><UserPlus size={13} /> Add representative</button>
        </form>}
        {!enterprise.representatives?.length ? <p className="py-3 text-xs text-app-muted">No representatives recorded.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-[9px] uppercase text-app-muted"><tr><th className="py-2">Name</th><th className="py-2">Role</th><th className="py-2">Contact</th><th className="py-2">Status</th><th className="py-2">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {enterprise.representatives.map((item) => <tr key={item.id}>
                  <td className="py-3 font-semibold text-app-dark">{item.name}{item.is_primary && <span className="ml-2 text-[9px] text-app-accent">PRIMARY</span>}{item.linked_person && <p className="mt-1 text-[10px] text-app-muted">Person record: {item.linked_person.name}</p>}</td>
                  <td className="py-3 text-slate-600">{item.representative_type.replaceAll('_', ' ')}{item.position ? ` / ${item.position}` : ''}</td>
                  <td className="py-3 text-slate-600">{[item.email, item.phone].filter(Boolean).join(' | ') || 'Not provided'}</td>
                  <td className="py-3">{item.is_active ? 'Active' : 'Inactive'}</td>
                  <td className="py-3">{recordPermissions?.manage_representatives && item.is_active && !item.is_primary && <button type="button" onClick={() => deactivateRepresentativeMutation.mutate(item.id)} className="text-[10px] font-bold text-red-700">Deactivate</button>}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Supporting documents" action={<Link to={`/la/dashboard/enterprises/properties?enterprise=${id}`} className="inline-flex items-center gap-1 text-[9px] font-bold text-app-accent">Property associations <ExternalLink size={11} /></Link>}>
        {recordPermissions?.manage_documents && <form onSubmit={handleDocumentSubmit} className="mb-4 flex flex-wrap items-end gap-3 border border-app-muted/20 bg-slate-50 p-3">
          <label className="text-[9px] font-bold text-slate-600">Document type
            <select value={documentType} onChange={(event) => setDocumentType(event.target.value)} className="mt-1 block border border-app-muted/30 bg-white px-2 py-2 text-xs">
              {ENTERPRISE_DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="min-w-[220px] flex-1 text-[9px] font-bold text-slate-600">File (PDF, JPG or PNG; max 10 MB)
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)} className="mt-1 block w-full text-xs" />
          </label>
          <button type="submit" disabled={!documentFile || uploadMutation.isPending} className="inline-flex items-center gap-2 bg-app-accent px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50"><FilePlus2 size={13} /> Upload securely</button>
        </form>}
        <div className="mb-3 border border-app-muted/20 bg-slate-50 p-3">
          <p className="text-[9px] font-bold uppercase text-slate-600">Approval-required documents</p>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {requiredDocumentTypes.map((type) => (
              <li key={type} className="text-[10px] text-app-muted">
                {getEnterpriseDocumentTypeLabel(type)}: {currentDocumentsByType.get(type)?.status ?? 'missing'}
              </li>
            ))}
          </ul>
        </div>
        {!enterprise.documents?.length ? <p className="py-3 text-xs text-app-muted">No supporting documents uploaded.</p> : (
          <div className="divide-y divide-slate-100">
            {enterprise.documents.map((document) => <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="truncate text-xs font-bold text-app-dark">{document.original_name}</p><p className="mt-1 text-[10px] text-app-muted">{document.document_type.replaceAll('_', ' ')} | {(document.size_bytes / 1024 / 1024).toFixed(2)} MB | {new Date(document.created_at).toLocaleDateString()}</p>{document.review_remarks && <p className="mt-1 text-[10px] text-app-muted">Remarks: {document.review_remarks}</p>}</div>
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-bold uppercase ${document.status === 'accepted' ? 'text-emerald-700' : document.status === 'rejected' ? 'text-red-700' : 'text-amber-700'}`}>{document.status} · {currentDocumentIds.has(document.id) ? 'current' : 'superseded'}</span>
                <button type="button" onClick={() => void downloadDocument(document.id, document.original_name)} aria-label={`Download ${document.original_name}`} className="border border-app-muted/30 p-2 text-app-dark"><Download size={13} /></button>
                {recordPermissions?.verify && currentDocumentIds.has(document.id) && document.status !== 'accepted' && <>
                  <button type="button" onClick={() => reviewDocumentMutation.mutate({ documentId: document.id, status: 'accepted' })} className="border border-emerald-300 px-2 py-1 text-[9px] font-bold text-emerald-800">Accept</button>
                  {document.status === 'pending' && <>
                    <label className="sr-only" htmlFor={`document-remarks-${document.id}`}>Rejection reason</label>
                    <input id={`document-remarks-${document.id}`} value={documentReviewRemarks[document.id] ?? ''} onChange={(event) => setDocumentReviewRemarks((current) => ({ ...current, [document.id]: event.target.value }))} placeholder="Rejection reason" className="w-36 border border-app-muted/30 px-2 py-1 text-[10px]" />
                    <button type="button" disabled={!documentReviewRemarks[document.id]?.trim()} onClick={() => reviewDocumentMutation.mutate({ documentId: document.id, status: 'rejected', remarks: documentReviewRemarks[document.id] })} className="border border-red-300 px-2 py-1 text-[9px] font-bold text-red-800 disabled:opacity-40">Reject</button>
                  </>}
                </>}
              </div>
            </div>)}
          </div>
        )}
      </Section>

      <Section title="Verification history">
        {!enterprise.verifications?.length ? <p className="py-3 text-xs text-app-muted">No verification submissions yet.</p> : <div className="divide-y divide-slate-100">
          {enterprise.verifications.map((verification) => <div key={verification.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-xs">
            <div><p className="font-bold capitalize text-app-dark">{verification.status.replaceAll('_', ' ')}</p><p className="mt-1 text-[10px] text-app-muted">Submitted {new Date(verification.submitted_at).toLocaleString()} by {verification.submitted_by?.name ?? 'Unknown'}</p>{verification.remarks && <p className="mt-1 text-[10px] text-slate-600">Remarks: {verification.remarks}</p>}{verification.rejection_reason && <p className="mt-1 text-[10px] text-red-700">Reason: {verification.rejection_reason}</p>}</div>
            <span className="text-[10px] text-app-muted">{verification.decided_by?.name ? `Reviewed by ${verification.decided_by.name}` : 'Awaiting decision'}</span>
          </div>)}
        </div>}
      </Section>

      <Section title="Recent activity">
        {!enterprise.activity?.length ? <p className="py-3 text-xs text-app-muted">No activity recorded.</p> : <div className="divide-y divide-slate-100">
          {enterprise.activity.map((activity) => <div key={activity.id} className="flex items-start justify-between gap-3 py-2 text-[10px]"><div><p className="font-bold capitalize text-app-dark">{activity.action.replaceAll('.', ' ')}</p><p className="mt-1 text-app-muted">{activity.actor}</p></div><time className="shrink-0 text-app-muted">{new Date(activity.created_at).toLocaleDateString()}</time></div>)}
        </div>}
        {recordPermissions?.view_activity && <Link to={`/la/dashboard/enterprises/activity?enterprise=${id}`} className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-app-accent">Full activity history <ExternalLink size={11} /></Link>}
      </Section>
    </div>
  );
}
