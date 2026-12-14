import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Enterprise, EnterprisePayload, EnterpriseRepresentative } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import Breadcrumb from '../../../components/common/Breadcrumb';
import WorldMapBackgroundSVG from '../../../components/common/WorldMapBackgroundSVG';
import { useEnterprise, useEnterprisePermissions } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseError, EnterpriseLoading } from './EnterpriseUi';
import {
  ENTERPRISE_DOCUMENT_TYPES,
  getCurrentEnterpriseDocuments,
  getEnterpriseDocumentTypeLabel,
  getRequiredEnterpriseDocumentTypes,
  type EnterpriseDocumentType,
} from './enterpriseDocuments';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const initialForm: EnterprisePayload = {
  name: '',
  jurisdiction_public_id: '',
  trade_name: '',
  registration_number: '',
  enterprise_type: '',
  business_category: '',
  industry: '',
  description: '',
  business_activities: '',
  established_at: '',
  registration_date: '',
  legal_entity_type: '',
  business_license_number: '',
  tax_identification_number: '',
  registration_authority: '',
  legal_status: '',
  official_email: '',
  phone_number: '',
  alternative_phone: '',
  website: '',
  specific_address: '',
  latitude: '',
  longitude: '',
};

const initialRepresentative = {
  name: '',
  representative_type: '',
  position: '',
  email: '',
  phone: '',
  ownership_share: '',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-app-muted/30 bg-white">
      <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">{title}</h2>
      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  type = 'text',
  required = false,
  multiline = false,
  min,
  max,
  step,
}: {
  label: string;
  name: keyof EnterprisePayload;
  value: string;
  onChange: (name: keyof EnterprisePayload, value: string) => void;
  type?: string;
  required?: boolean;
  multiline?: boolean;
  min?: number;
  max?: number;
  step?: number | 'any';
}) {
  const className = 'mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent';
  return (
    <label className="block text-[10px] font-bold text-slate-600">
      {label}{required && <span className="ml-1 text-red-600">*</span>}
      {multiline ? (
        <textarea required={required} value={value} onChange={(event) => onChange(name, event.target.value)} rows={3} className={className} />
      ) : (
        <input required={required} type={type} min={min} max={max} step={step} value={value} onChange={(event) => onChange(name, event.target.value)} className={className} />
      )}
    </label>
  );
}

function formFromEnterprise(enterprise: Enterprise): EnterprisePayload {
  return {
    name: enterprise.name,
    jurisdiction_public_id: enterprise.jurisdiction_public_id,
    trade_name: enterprise.trade_name,
    registration_number: enterprise.registration_number,
    enterprise_type: enterprise.enterprise_type,
    business_category: enterprise.business_category,
    industry: enterprise.industry,
    description: enterprise.description,
    business_activities: enterprise.business_activities,
    established_at: enterprise.established_at,
    registration_date: enterprise.registration_date,
    legal_entity_type: enterprise.legal_entity_type,
    business_license_number: enterprise.business_license_number,
    tax_identification_number: enterprise.tax_identification_number,
    registration_authority: enterprise.registration_authority,
    legal_status: enterprise.legal_status,
    official_email: enterprise.official_email,
    phone_number: enterprise.phone_number,
    alternative_phone: enterprise.alternative_phone,
    website: enterprise.website,
    specific_address: enterprise.specific_address,
    latitude: enterprise.latitude,
    longitude: enterprise.longitude,
  };
}

export default function EnterpriseRegistrationPage() {
  const { id: routeId } = useParams();
  const parsedId = Number(routeId);
  const isEdit = routeId !== undefined && Number.isSafeInteger(parsedId) && parsedId > 0;
  const invalidEditRoute = routeId !== undefined && !isEdit;
  const id = isEdit ? parsedId : undefined;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: permissions } = useEnterprisePermissions();
  const { data: enterprise, isLoading: isEnterpriseLoading, isError: isEnterpriseError, refetch } = useEnterprise(id, isEdit);
  const [formOverride, setFormOverride] = useState<EnterprisePayload | null>(null);
  const [representativeOverride, setRepresentativeOverride] = useState<typeof initialRepresentative | null>(null);
  const [documentFiles, setDocumentFiles] = useState<Partial<Record<EnterpriseDocumentType, File>>>({});

  const jurisdictionsQuery = useQuery({
    queryKey: queryKeys.enterprises.jurisdictions(),
    queryFn: enterpriseApi.jurisdictions,
    staleTime: 60_000,
  });
  const form = formOverride ?? (enterprise ? formFromEnterprise(enterprise) : initialForm);
  const primaryRepresentative = enterprise?.representatives?.find((item) => item.is_primary && item.is_active);
  const representative = representativeOverride ?? (primaryRepresentative ? {
    name: primaryRepresentative.name,
    representative_type: primaryRepresentative.representative_type,
    position: primaryRepresentative.position ?? '',
    email: primaryRepresentative.email ?? '',
    phone: primaryRepresentative.phone ?? '',
    ownership_share: primaryRepresentative.ownership_share ?? '',
  } : initialRepresentative);
  const currentDocuments = getCurrentEnterpriseDocuments(enterprise?.documents);
  const currentDocumentsByType = new Map(currentDocuments.map((document) => [document.document_type, document]));
  const approvalRequiredDocumentTypes = getRequiredEnterpriseDocumentTypes(form);
  const canManageRepresentatives = Boolean(enterprise?.permissions?.manage_representatives);
  const canManageDocuments = Boolean(enterprise?.permissions?.manage_documents);

  const mutation = useMutation({
    mutationFn: async (payload: EnterprisePayload) => {
      let saved: Enterprise;
      if (isEdit) {
        if (id === undefined) throw new Error('Invalid enterprise identifier.');
        saved = await enterpriseApi.update(id, payload);
      } else {
        saved = await enterpriseApi.create(payload);
      }
      const setupErrors: string[] = [];

      const representativeChanged = primaryRepresentative
        ? representative.name !== primaryRepresentative.name
          || representative.representative_type !== primaryRepresentative.representative_type
          || representative.position !== (primaryRepresentative.position ?? '')
          || representative.email !== (primaryRepresentative.email ?? '')
          || representative.phone !== (primaryRepresentative.phone ?? '')
          || representative.ownership_share !== (primaryRepresentative.ownership_share ?? '')
        : Boolean(representative.name.trim());

      if ((!isEdit || canManageRepresentatives) && representativeChanged && representative.name.trim()) {
        try {
          const representativePayload: Partial<EnterpriseRepresentative> & Pick<EnterpriseRepresentative, 'name' | 'representative_type'> = {
            name: representative.name.trim(),
            representative_type: representative.representative_type.trim(),
            position: representative.position.trim() || null,
            email: representative.email.trim() || null,
            phone: representative.phone.trim() || null,
            ownership_share: representative.ownership_share.trim() || null,
            is_primary: primaryRepresentative ? primaryRepresentative.is_primary : true,
          };
          if (isEdit && primaryRepresentative) {
            await enterpriseApi.updateRepresentative(saved.id, primaryRepresentative.id, representativePayload);
          } else {
            await enterpriseApi.addRepresentative(saved.id, representativePayload);
          }
        } catch (error) {
          setupErrors.push(`Representative: ${getEnterpriseErrorMessage(error, 'could not be saved.')}`);
        }
      }

      if (!isEdit || canManageDocuments) {
        for (const [type, label] of ENTERPRISE_DOCUMENT_TYPES) {
          const file = documentFiles[type];
          if (!file) continue;

          try {
            await enterpriseApi.uploadDocument(saved.id, type, file);
          } catch (error) {
            setupErrors.push(`${label}: ${getEnterpriseErrorMessage(error, 'could not be uploaded.')}`);
          }
        }
      }

      return { enterprise: saved, setupErrors };
    },
    onSuccess: async ({ enterprise: saved, setupErrors }) => {
      if (setupErrors.length > 0) {
        toast.error(`Enterprise saved, but some registration details need attention: ${setupErrors.join(' ')}`, { duration: 10_000 });
      } else {
        toast.success(isEdit ? 'Enterprise information saved.' : 'Enterprise registration draft and details saved.');
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.all });
      navigate(`/la/dashboard/enterprises/registry/${saved.id}`);
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Enterprise could not be saved.')),
  });

  const setField = (name: keyof EnterprisePayload, value: string) => {
    setFormOverride((current) => ({ ...(current ?? form), [name]: value }));
  };
  const setRepresentativeField = (name: keyof typeof initialRepresentative, value: string) => {
    setRepresentativeOverride((current) => ({ ...(current ?? representative), [name]: value }));
  };
  const canEdit = Boolean(enterprise?.permissions?.edit);
  const canRegister = Boolean(permissions?.register);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasPartialRepresentative = !representative.name.trim() && [
      representative.representative_type,
      representative.position,
      representative.email,
      representative.phone,
      representative.ownership_share,
    ].some((value) => value.trim());
    if (hasPartialRepresentative) {
      toast.error('Enter the representative name or clear the other representative fields.');
      return;
    }

    const oversizedFile = ENTERPRISE_DOCUMENT_TYPES
      .map(([type, label]) => ({ label, file: documentFiles[type] }))
      .find(({ file }) => file && file.size > 10 * 1024 * 1024);
    if (oversizedFile?.file) {
      toast.error(`${oversizedFile.label} must be 10 MB or smaller.`);
      return;
    }
    mutation.mutate(form);
  };

  if (invalidEditRoute) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">Invalid enterprise identifier.</div>;
  if (isEdit && isEnterpriseLoading) return <EnterpriseLoading />;
  if (isEdit && (isEnterpriseError || !enterprise)) return <EnterpriseError onRetry={() => void refetch()} />;
  if (isEdit && !canEdit) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">You do not have permission to edit this enterprise.</div>;
  if (!isEdit && !canRegister) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">You do not have permission to register enterprises.</div>;

  return (
    <div className="w-full max-w-full space-y-0 pb-8">
      <Breadcrumb
        items={[
          { label: 'Enterprise Dashboard', onClick: () => navigate('/la/dashboard/enterprises') },
          { label: 'Enterprise Registry', onClick: () => navigate('/la/dashboard/enterprises/registry') },
          { label: isEdit ? 'Edit Enterprise' : 'Enterprise Registration', isLast: true },
        ]}
        onBack={() => navigate(isEdit && enterprise ? `/la/dashboard/enterprises/registry/${enterprise.id}` : '/la/dashboard/enterprises/registry')}
        canBack
      />
      <div className="w-full shadow-sm rounded-none">
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="enterprise-registration-map-mask" patternId="enterprise-registration-hex-dots" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <Building2 size={24} className="text-app-light" />
                <span>{isEdit ? 'Edit Enterprise' : 'Enterprise Registration'}</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Enter only information required for legal registration, verification, and land administration.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {isEdit ? 'EDITING ENTERPRISE' : 'NEW REGISTRATION'}
              </span>
            </div>
          </div>
        </div>

        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">FORM MODE</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{isEdit ? 'Edit enterprise' : 'New draft'}</p>
          </div>
        </div>
      </div>

      <div className="pt-3">
      {jurisdictionsQuery.isLoading ? <EnterpriseLoading label="Loading authorized jurisdictions..." /> : jurisdictionsQuery.isError ? <EnterpriseError onRetry={() => void jurisdictionsQuery.refetch()} /> : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Section title="Basic information">
            <label className="block text-[10px] font-bold text-slate-600">
              Enterprise name<span className="ml-1 text-red-600">*</span>
              <input required maxLength={255} value={form.name} onChange={(event) => setField('name', event.target.value)} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs outline-none focus:border-app-accent" />
            </label>
            <label className="block text-[10px] font-bold text-slate-600">
              Jurisdiction<span className="ml-1 text-red-600">*</span>
              <select required value={form.jurisdiction_public_id} onChange={(event) => setField('jurisdiction_public_id', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs outline-none focus:border-app-accent">
                <option value="">Select jurisdiction</option>
                {jurisdictionsQuery.data?.filter((jurisdiction) => Boolean(jurisdiction.public_id)).map((jurisdiction) => (
                  <option key={jurisdiction.public_id} value={jurisdiction.public_id}>
                    {jurisdiction.full_path || jurisdiction.name} ({jurisdiction.type})
                  </option>
                ))}
              </select>
            </label>
            <Field label="Trade name" name="trade_name" value={form.trade_name ?? ''} onChange={setField} />
            <Field label="Enterprise type" name="enterprise_type" value={form.enterprise_type ?? ''} onChange={setField} />
            <Field label="Business category" name="business_category" value={form.business_category ?? ''} onChange={setField} />
            <Field label="Industry" name="industry" value={form.industry ?? ''} onChange={setField} />
            <Field label="Registration number (if already assigned)" name="registration_number" value={form.registration_number ?? ''} onChange={setField} />
            <Field label="Date established" name="established_at" type="date" value={form.established_at ?? ''} onChange={setField} />
            <Field label="Registration date" name="registration_date" type="date" value={form.registration_date ?? ''} onChange={setField} />
            <Field label="Business activities" name="business_activities" value={form.business_activities ?? ''} onChange={setField} multiline />
            <Field label="Description" name="description" value={form.description ?? ''} onChange={setField} multiline />
          </Section>

          <Section title="Legal information">
            <p className="text-[10px] leading-relaxed text-app-muted md:col-span-2 xl:col-span-3">
              At least one official registration, business-license, or tax identifier is required before approval. Upload the matching supporting documents below.
            </p>
            <Field label="Legal entity type" name="legal_entity_type" value={form.legal_entity_type ?? ''} onChange={setField} />
            <Field label="Business license number" name="business_license_number" value={form.business_license_number ?? ''} onChange={setField} />
            <Field label="Tax Identification Number (TIN)" name="tax_identification_number" value={form.tax_identification_number ?? ''} onChange={setField} />
            <Field label="Registration authority" name="registration_authority" value={form.registration_authority ?? ''} onChange={setField} />
            <Field label="Legal registration status" name="legal_status" value={form.legal_status ?? ''} onChange={setField} />
          </Section>

          <Section title="Official contact information">
            <Field label="Official email" name="official_email" type="email" value={form.official_email ?? ''} onChange={setField} />
            <Field label="Phone number" name="phone_number" type="tel" value={form.phone_number ?? ''} onChange={setField} />
            <Field label="Alternative phone" name="alternative_phone" type="tel" value={form.alternative_phone ?? ''} onChange={setField} />
            <Field label="Official website" name="website" type="url" value={form.website ?? ''} onChange={setField} />
          </Section>

          <Section title="Location information">
            <Field label="Specific address" name="specific_address" value={form.specific_address ?? ''} onChange={setField} />
            <Field label="Latitude" name="latitude" type="number" min={-90} max={90} step="any" value={form.latitude ?? ''} onChange={setField} />
            <Field label="Longitude" name="longitude" type="number" min={-180} max={180} step="any" value={form.longitude ?? ''} onChange={setField} />
          </Section>

          <Section title="Authorized representative">
            {isEdit && !canManageRepresentatives ? (
              enterprise?.representatives?.length ? (
                <div className="space-y-2 md:col-span-2 xl:col-span-3">
                  {enterprise.representatives.map((item) => (
                    <p key={item.id} className="text-xs text-app-dark">
                      {item.name} — {item.representative_type}{item.position ? `, ${item.position}` : ''}{item.is_active ? '' : ' (inactive)'}
                    </p>
                  ))}
                </div>
              ) : <p className="text-xs text-app-muted md:col-span-2 xl:col-span-3">No representatives have been added.</p>
            ) : (
              <>
              <p className="text-[10px] leading-relaxed text-app-muted md:col-span-2 xl:col-span-3">
                {isEdit
                  ? 'The active primary representative is loaded below. Leave it unchanged to preserve the current record.'
                  : 'Optional while saving a draft, but an active representative is required before submitting for verification. This first representative will be marked as primary.'}
              </p>
              <label className="block text-[10px] font-bold text-slate-600">
                Representative name
                <input required={Boolean(primaryRepresentative)} maxLength={255} value={representative.name} onChange={(event) => setRepresentativeField('name', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              <label className="block text-[10px] font-bold text-slate-600">
                Representative role
                <input required={Boolean(primaryRepresentative || representative.name.trim())} maxLength={40} value={representative.representative_type} onChange={(event) => setRepresentativeField('representative_type', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              <label className="block text-[10px] font-bold text-slate-600">
                Position
                <input maxLength={120} value={representative.position} onChange={(event) => setRepresentativeField('position', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              <label className="block text-[10px] font-bold text-slate-600">
                Email
                <input type="email" maxLength={255} value={representative.email} onChange={(event) => setRepresentativeField('email', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              <label className="block text-[10px] font-bold text-slate-600">
                Phone
                <input type="tel" maxLength={40} value={representative.phone} onChange={(event) => setRepresentativeField('phone', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              <label className="block text-[10px] font-bold text-slate-600">
                Ownership share (%), if applicable
                <input type="number" min="0" max="100" step="0.01" value={representative.ownership_share} onChange={(event) => setRepresentativeField('ownership_share', event.target.value)} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs text-app-dark outline-none focus:border-app-accent" />
              </label>
              </>
            )}
          </Section>

          <Section title="Supporting documents">
              <p className="text-[10px] leading-relaxed text-app-muted md:col-span-2 xl:col-span-3">
                {isEdit
                  ? 'Current files are listed below. Choose a new file only when you need to upload a replacement or an additional version.'
                  : 'Upload documents now or later from the enterprise profile. Uploaded files remain pending until a verification officer reviews them; all current documents must be accepted before approval.'}
              </p>
              <div className="border border-app-muted/20 bg-slate-50 p-3 md:col-span-2 xl:col-span-3">
                <p className="text-[9px] font-bold uppercase text-slate-600">Approval-required documents</p>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {approvalRequiredDocumentTypes.map((type) => (
                    <li key={type} className="text-[10px] text-app-muted">
                      {getEnterpriseDocumentTypeLabel(type)}: {documentFiles[type] ? 'pending review after upload' : currentDocumentsByType.get(type)?.status ?? 'missing'}
                    </li>
                  ))}
                </ul>
              </div>
              {ENTERPRISE_DOCUMENT_TYPES.map(([type, label]) => {
                const requiredForApproval = approvalRequiredDocumentTypes.includes(type);
                const currentDocument = currentDocumentsByType.get(type);
                return (
                  <label key={type} className="block text-[10px] font-bold text-slate-600">
                    {label}
                    <span className="ml-1 font-normal text-app-muted">{requiredForApproval ? 'Required before approval' : 'Optional'}</span>
                    {currentDocument && <span className="mt-1 block font-normal text-app-muted">Current: {currentDocument.original_name} ({currentDocument.status})</span>}
                    {(!isEdit || canManageDocuments) && (
                      <>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          onChange={(event) => setDocumentFiles((current) => {
                            const next = { ...current };
                            const file = event.target.files?.[0];
                            if (file) next[type] = file;
                            else delete next[type];
                            return next;
                          })}
                          className="mt-1 block w-full border border-app-muted/30 bg-white px-2 py-2 text-xs"
                        />
                        <span className="mt-1 block font-normal text-app-muted">PDF, JPG or PNG; max 10 MB</span>
                      </>
                    )}
                  </label>
                );
              })}
          </Section>

          <div className="flex flex-wrap items-center justify-between gap-3 border border-app-muted/30 bg-white p-4">
            <p className="text-[10px] text-app-muted">Drafts can be saved incomplete. Add an active representative before submission; required supporting documents must be accepted before approval.</p>
            <button type="submit" disabled={mutation.isPending || (isEdit ? !canEdit : !canRegister)} className="bg-app-accent px-5 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {mutation.isPending ? 'Saving...' : isEdit ? 'Save changes' : 'Save enterprise draft'}
            </button>
          </div>
        </form>
      )}
      </div>
    </div>
  );
}
