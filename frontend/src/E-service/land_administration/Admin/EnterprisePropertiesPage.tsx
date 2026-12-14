import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { DataTable, type ColumnDef } from '../../../components/common/DataTable';
import type { EnterprisePropertyAssociation } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import { useEnterprise, useEnterprises } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { RowActionsMenu } from '../shared/RowActionsMenu';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader } from './EnterpriseUi';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

function getPropertyJurisdictionName(property: EnterprisePropertyAssociation['property']): string {
  const jurisdiction = property?.jurisdiction;
  return typeof jurisdiction === 'string' ? jurisdiction : jurisdiction?.name ?? 'Not available';
}

export default function EnterprisePropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [propertySearch, setPropertySearch] = useState('');
  const [associationSearch, setAssociationSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [propertyId, setPropertyId] = useState<number | null>(null);
  const [relationshipType, setRelationshipType] = useState<EnterprisePropertyAssociation['relationship_type']>('lease');
  const [legalReference, setLegalReference] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [notes, setNotes] = useState('');
  const queryClient = useQueryClient();
  const enterprises = useEnterprises({ page: 1, per_page: 100, sort: 'name', direction: 'asc' });
  const requestedEnterpriseId = Number(searchParams.get('enterprise'));
  const selectedEnterprise = enterprises.data?.data.find((item) => item.id === requestedEnterpriseId) ?? enterprises.data?.data[0];
  const enterpriseId = selectedEnterprise?.id ?? null;
  const enterpriseDetail = useEnterprise(enterpriseId ?? undefined);
  const canManageProperties = Boolean(enterpriseDetail.data?.permissions?.manage_properties);

  const associations = useQuery({
    queryKey: queryKeys.enterprises.properties(enterpriseId ?? 0),
    queryFn: () => enterpriseApi.propertyAssociations(enterpriseId!),
    enabled: Boolean(enterpriseId),
  });
  const propertyResults = useQuery({
    queryKey: queryKeys.enterprises.propertySearch(propertySearch.trim()),
    queryFn: () => enterpriseApi.propertySearch(propertySearch.trim()),
    enabled: propertySearch.trim().length >= 2 && canManageProperties,
  });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.properties(enterpriseId ?? 0) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.detail(enterpriseId ?? 0) }),
    ]);
  };
  const attachMutation = useMutation({
    mutationFn: () => {
      if (!propertyId) throw new Error('Select a property before creating an association.');
      return enterpriseApi.attachProperty(enterpriseId!, {
        property_id: propertyId,
        relationship_type: relationshipType,
        legal_reference: legalReference || undefined,
        starts_at: startsAt || undefined,
        ends_at: endsAt || undefined,
        notes: notes || undefined,
      });
    },
    onSuccess: async () => {
      toast.success('Property association recorded.');
      setPropertyId(null);
      setPropertySearch('');
      setLegalReference('');
      setStartsAt('');
      setEndsAt('');
      setNotes('');
      await invalidate();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Property association could not be saved.')),
  });
  const detachMutation = useMutation({
    mutationFn: (associationId: number) => enterpriseApi.detachProperty(enterpriseId!, associationId),
    onSuccess: async () => { toast.success('Property relationship ended.'); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Property relationship could not be ended.')),
  });
  const normalizedAssociationSearch = associationSearch.trim().toLocaleLowerCase();
  const filteredAssociations = (associations.data ?? []).filter((association) => {
    const matchesSearch = !normalizedAssociationSearch || [
      association.property?.full_code,
      association.property_id,
      association.id,
      association.relationship_type,
      getPropertyJurisdictionName(association.property),
      association.property?.status,
      association.property?.verification_status,
      association.legal_reference,
      association.status,
    ].some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedAssociationSearch));
    return matchesSearch && (!statusFilter || association.status === statusFilter);
  });
  const associationStatuses = [...new Set((associations.data ?? []).map((association) => association.status))].sort();
  const associationColumns: ColumnDef<EnterprisePropertyAssociation>[] = [
    {
      id: 'property',
      header: 'Property',
      cell: (association) => (
        <div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/la/dashboard/properties/${association.property_id}`);
            }}
            className="text-left font-bold text-app-dark hover:text-app-accent hover:underline"
          >
            {association.property?.full_code ?? `Property #${association.property_id}`}
          </button>
          {association.legal_reference && <p className="mt-1 text-[10px] text-app-muted">Legal ref: {association.legal_reference}</p>}
        </div>
      ),
    },
    {
      id: 'relationship',
      header: 'Relationship',
      className: 'capitalize text-slate-600',
      cell: (association) => association.relationship_type,
    },
    {
      id: 'jurisdiction',
      header: 'Jurisdiction',
      className: 'text-slate-600',
      cell: (association) => getPropertyJurisdictionName(association.property),
    },
    {
      id: 'property_status',
      header: 'Property status',
      className: 'capitalize text-slate-600',
      cell: (association) => association.property?.status ?? 'Not available',
    },
    {
      id: 'verification',
      header: 'Verification',
      className: 'text-slate-600',
      cell: (association) => association.property?.verification_status === 'verified'
        ? `Verified${association.property.verified_at ? ` (${association.property.verified_at.slice(0, 10)})` : ''}`
        : 'Not verified',
    },
    {
      id: 'period',
      header: 'Period',
      className: 'text-[10px] text-slate-600',
      cell: (association) => `${association.starts_at ?? 'Start not set'} to ${association.ends_at ?? 'Ongoing'}`,
    },
    {
      id: 'status',
      header: 'Relationship status',
      className: 'capitalize',
      cell: (association) => (
        <span className={association.status === 'active' ? 'font-bold text-emerald-700' : 'font-bold text-slate-500'}>
          {association.status.replaceAll('_', ' ')}
        </span>
      ),
    },
    {
      id: 'actions',
      header: <span className="block text-right">Actions</span>,
      className: 'whitespace-nowrap text-right',
      cell: (association) => (
        <div className="flex justify-end whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
          <RowActionsMenu
            label="Action"
            buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
            actions={[
              {
                label: 'View Property',
                icon: Eye,
                onClick: () => navigate(`/la/dashboard/properties/${association.property_id}`),
              },
              ...(canManageProperties && association.status === 'active' ? [{
                label: 'End Relationship',
                icon: X,
                destructive: true,
                divider: true,
                onClick: () => detachMutation.mutate(association.id),
              }] : []),
            ]}
          />
        </div>
      ),
    },
  ];

  if (enterprises.isLoading) return <EnterpriseLoading />;
  if (enterprises.isError || !enterprises.data) return <EnterpriseError onRetry={() => void enterprises.refetch()} />;
  if (!enterprises.data.data.length) return <EnterpriseEmpty title="No enterprises available" description="Create an enterprise before associating land or properties." />;
  if (enterpriseDetail.isLoading) return <EnterpriseLoading />;
  if (enterpriseDetail.isError || !enterpriseDetail.data) return <EnterpriseError onRetry={() => void enterpriseDetail.refetch()} />;
  if (!enterpriseDetail.data.permissions?.view_records) return <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">You do not have permission to view this enterprise.</div>;
  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Enterprise Property Associations"
        description="Record legally supported property relationships without assuming ownership."
        stats={[
          { label: 'LINKED PROPERTIES', value: associations.data?.length ?? '—' },
          { label: 'ACTIVE RELATIONSHIPS', value: associations.data?.filter((item) => item.status === 'active').length ?? '—' },
          { label: 'SELECTED ENTERPRISE', value: selectedEnterprise?.name ?? '—' },
        ]}
      />
      <label className="flex flex-wrap items-center gap-2 border border-app-muted/30 bg-white p-3 text-[10px] font-bold uppercase text-app-muted">
        Enterprise
        <select value={selectedEnterprise!.id} onChange={(event) => {
          const nextId = Number(event.target.value);
          setSearchParams({ enterprise: String(nextId) });
          setPropertyId(null);
        }} className="min-w-[220px] border border-app-muted/30 bg-white px-3 py-2 text-xs font-normal normal-case text-app-dark">
          {enterprises.data.data.map((enterprise) => <option key={enterprise.id} value={enterprise.id}>{enterprise.name} ({enterprise.enterprise_number})</option>)}
        </select>
        <Link to={`/la/dashboard/enterprises/registry/${selectedEnterprise!.id}`} className="ml-auto text-[10px] font-bold normal-case text-app-accent">Open enterprise profile</Link>
      </label>

      {canManageProperties && <section className="border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Associate an existing property</h2>
        <form onSubmit={(event) => { event.preventDefault(); attachMutation.mutate(); }} className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-[9px] font-bold text-slate-600 md:col-span-2">Search property by cadastral reference
            <div className="relative mt-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
              <input value={propertySearch} onChange={(event) => { setPropertySearch(event.target.value); setPropertyId(null); }} placeholder="Enter at least 2 characters" className="w-full border border-app-muted/30 px-3 py-2 pl-9 text-xs" />
            </div>
            {propertySearch.trim().length >= 2 && propertyResults.isLoading && <p className="mt-1 text-[10px] text-app-muted">Searching properties...</p>}
            {propertyResults.data && propertyResults.data.length > 0 && <select aria-label="Select existing property" value={propertyId ?? ''} onChange={(event) => setPropertyId(event.target.value ? Number(event.target.value) : null)} className="mt-2 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
              <option value="">Select a property</option>
              {propertyResults.data.map((property) => <option key={property.id} value={property.id}>{property.full_code} | {property.jurisdiction ?? 'Jurisdiction unavailable'} | {property.status}</option>)}
            </select>}
            {propertyResults.data?.length === 0 && <p className="mt-1 text-[10px] text-app-muted">No matching property in the accessible jurisdiction.</p>}
            {propertyId && <p className="mt-1 text-[10px] font-semibold text-emerald-700">Selected existing property. The server will verify jurisdiction consistency.</p>}
          </label>
          <label className="text-[9px] font-bold text-slate-600">Relationship type *
            <select required value={relationshipType} onChange={(event) => setRelationshipType(event.target.value as EnterprisePropertyAssociation['relationship_type'])} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
              <option value="ownership">Ownership</option><option value="lease">Lease</option><option value="occupancy">Occupancy</option><option value="other">Other legally supported relationship</option>
            </select>
          </label>
          <label className="text-[9px] font-bold text-slate-600">Legal reference
            <input value={legalReference} onChange={(event) => setLegalReference(event.target.value)} maxLength={255} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Relationship start date
            <input type="date" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600">Relationship end date
            <input type="date" value={endsAt} min={startsAt || undefined} onChange={(event) => setEndsAt(event.target.value)} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
          </label>
          <label className="text-[9px] font-bold text-slate-600 md:col-span-2">Notes
            <input value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
          </label>
          <button type="submit" disabled={!propertyId || attachMutation.isPending} className="self-end bg-app-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-40">Record association</button>
        </form>
      </section>}

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[10px] font-black uppercase tracking-wider text-app-dark">
            Associated properties ({filteredAssociations.length}{normalizedAssociationSearch || statusFilter ? ` of ${associations.data?.length ?? 0}` : ''})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[220px] flex-1 sm:max-w-md">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
              <input
                type="search"
                value={associationSearch}
                onChange={(event) => setAssociationSearch(event.target.value)}
                placeholder="Search properties..."
                aria-label="Search property associations"
                className="w-full border border-app-muted/30 py-1.5 pl-7 pr-3 text-[12px] outline-none focus:border-app-accent bg-white font-medium text-app-dark"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by relationship status"
              className="border border-app-muted/30 bg-white px-2.5 py-1.5 text-[12px] font-medium text-app-dark outline-none focus:border-app-accent"
            >
              <option value="">All Status</option>
              {associationStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
            </select>
            {(associationSearch || statusFilter) && (
              <button
                type="button"
                onClick={() => { setAssociationSearch(''); setStatusFilter(''); }}
                className="px-2.5 py-1.5 text-[11px] font-bold text-app-accent border border-app-accent/30 hover:bg-app-accent/10"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
        <DataTable<EnterprisePropertyAssociation>
          data={filteredAssociations}
          columns={associationColumns}
          getRowId={(association) => association.id}
          isLoading={associations.isLoading}
          isError={associations.isError}
          onRetry={() => void associations.refetch()}
          showCheckbox={false}
          showRowNumber
          onRowClick={(association) => navigate(`/la/dashboard/properties/${association.property_id}`)}
          emptyState={
            <div className="py-2">
              <p className="text-xs font-semibold text-app-dark">
                {!associations.data?.length ? 'No property associations' : 'No property associations match your filters'}
              </p>
              <p className="mt-1 text-[11px] text-app-muted">
                {!associations.data?.length
                  ? 'An enterprise can be linked to existing properties using an appropriate legal relationship.'
                  : 'Try a different search or clear the selected filters.'}
              </p>
            </div>
          }
        />
      </section>
    </div>
  );
}
