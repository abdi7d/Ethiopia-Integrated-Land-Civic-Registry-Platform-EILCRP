import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Edit3, Eye, Search, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { SpatialMapEngine, type SpatialMapEngineMarker } from '../../../components/gis';
import { DataTable, type ColumnDef } from '../../../components/common/DataTable';
import { RowActionsMenu } from '../shared/RowActionsMenu';
import type { EnterpriseOrganizationalUnit, EnterpriseOrganizationalUnitPayload, EnterpriseRole } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import { useEnterprisePermissions, useEnterprises } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader } from './EnterpriseUi';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const initialUnitForm = {
  unit_code: '',
  name: '',
  unit_type: 'regional_branch',
  parent_id: '',
  jurisdiction_public_id: '',
  specific_address: '',
  email: '',
  phone: '',
  latitude: '',
  longitude: '',
  road_id: '',
  served_jurisdiction_public_ids: [] as string[],
};

const roleLabels: Record<EnterpriseRole, string> = {
  enterprise_administrator: 'Enterprise administrator',
  registration_officer: 'Registration officer',
  verification_officer: 'Verification officer',
  data_entry_officer: 'Data entry officer',
  report_officer: 'Report officer',
  auditor: 'Auditor',
};

function sortUnitsTree(units: EnterpriseOrganizationalUnit[]): Array<{ unit: EnterpriseOrganizationalUnit; depth: number }> {
  const ids = new Set(units.map((unit) => unit.id));
  const children = new Map<number | null, EnterpriseOrganizationalUnit[]>();
  for (const unit of units) {
    const parentId = unit.parent_id !== null && ids.has(unit.parent_id) ? unit.parent_id : null;
    children.set(parentId, [...(children.get(parentId) ?? []), unit]);
  }

  const result: Array<{ unit: EnterpriseOrganizationalUnit; depth: number }> = [];
  const visited = new Set<number>();
  const append = (parentId: number | null, depth: number) => {
    for (const unit of (children.get(parentId) ?? []).sort((left, right) => left.unit_code.localeCompare(right.unit_code))) {
      if (visited.has(unit.id)) continue;
      visited.add(unit.id);
      result.push({ unit, depth });
      append(unit.id, depth + 1);
    }
  };
  append(null, 0);
  for (const unit of units) {
    if (!visited.has(unit.id)) {
      visited.add(unit.id);
      result.push({ unit, depth: 0 });
      append(unit.id, 1);
    }
  }
  return result;
}

export default function EnterpriseOrganizationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { unitId: routeUnitId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const isCreatePage = location.pathname.endsWith('/enterprises/organization/create');
  const isUnitUsersPage = location.pathname.endsWith('/users') && Boolean(routeUnitId);
  const isEditPage = location.pathname.endsWith('/edit') && Boolean(routeUnitId);
  const isDetailsPage = Boolean(routeUnitId) && !isEditPage && !isUnitUsersPage;
  const isFormPage = isCreatePage || isEditPage;
  const [unitForm, setUnitForm] = useState(initialUnitForm);
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [isUnitFormOpen, setIsUnitFormOpen] = useState(false);
  const [unitSearch, setUnitSearch] = useState('');
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<EnterpriseRole>('registration_officer');
  const [propertySearch, setPropertySearch] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [relationshipType, setRelationshipType] = useState<'ownership' | 'lease' | 'occupancy' | 'other'>('lease');
  const queryClient = useQueryClient();
  const permissions = useEnterprisePermissions();
  const canListEnterprises = Boolean(permissions.data?.view_records);
  const enterprises = useEnterprises({ page: 1, per_page: 100, sort: 'name', direction: 'asc' }, canListEnterprises);
  const assignedUnits = useQuery({
    queryKey: queryKeys.enterprises.assignedUnits(),
    queryFn: enterpriseApi.assignedUnits,
    enabled: Boolean(permissions.data?.view_units),
  });
  const enterpriseOptions = useMemo(() => {
    const options = new Map<number, { id: number; name: string; number: string; canManageUnits: boolean }>();
    for (const enterprise of enterprises.data?.data ?? []) {
      options.set(enterprise.id, {
        id: enterprise.id,
        name: enterprise.name,
        number: enterprise.enterprise_number,
        canManageUnits: Boolean(enterprise.permissions?.manage_units),
      });
    }
    for (const unit of assignedUnits.data ?? []) {
      if (!options.has(unit.enterprise_id)) {
        options.set(unit.enterprise_id, {
          id: unit.enterprise_id,
          name: unit.enterprise_name ?? `Enterprise ${unit.enterprise_id}`,
          number: unit.enterprise_number ?? '',
          canManageUnits: false,
        });
      }
    }
    return [...options.values()];
  }, [assignedUnits.data, enterprises.data?.data]);
  const requestedEnterpriseId = Number(searchParams.get('enterprise'));
  const selectedEnterprise = enterpriseOptions.find((item) => item.id === requestedEnterpriseId) ?? enterpriseOptions[0];
  const enterpriseId = selectedEnterprise?.id ?? null;
  const units = useQuery({
    queryKey: queryKeys.enterprises.organizationalUnits(enterpriseId ?? 0),
    queryFn: () => enterpriseApi.organizationalUnits(enterpriseId!),
    enabled: Boolean(enterpriseId && permissions.data?.view_units),
  });
  const editTarget = units.data?.find((unit) => unit.id === Number(routeUnitId));
  const orderedUnits = useMemo(() => sortUnitsTree(units.data ?? []), [units.data]);
  const requestedUnitId = Number(routeUnitId ?? searchParams.get('unit'));
  const selectedUnit = units.data?.find((unit) => unit.id === requestedUnitId) ?? units.data?.find((unit) => unit.permissions.manage_units) ?? units.data?.[0];
  const unitId = selectedUnit?.id ?? null;
  const jurisdictions = useQuery({
    queryKey: queryKeys.enterprises.jurisdictions(),
    queryFn: enterpriseApi.jurisdictions,
    enabled: Boolean(permissions.data?.view_units),
  });
  const unitUsers = useQuery({
    queryKey: queryKeys.enterprises.unitUsers(enterpriseId ?? 0, unitId ?? 0),
    queryFn: () => enterpriseApi.unitUsers(enterpriseId!, unitId!),
    enabled: Boolean(enterpriseId && unitId && selectedUnit?.permissions.manage_users),
  });
  const properties = useQuery({
    queryKey: queryKeys.enterprises.unitProperties(enterpriseId ?? 0, unitId ?? 0),
    queryFn: () => enterpriseApi.unitProperties(enterpriseId!, unitId!),
    enabled: Boolean(enterpriseId && unitId),
  });
  const unitRoads = useQuery({
    queryKey: [...queryKeys.enterprises.organizationalUnits(enterpriseId ?? 0), unitId ?? 0, 'roads'],
    queryFn: () => enterpriseApi.unitRoads(enterpriseId!, unitId!),
    enabled: Boolean(enterpriseId && unitId && selectedUnit?.permissions.manage_units),
  });
  const propertyResults = useQuery({
    queryKey: [...queryKeys.enterprises.unitProperties(enterpriseId ?? 0, unitId ?? 0), 'search', propertySearch],
    queryFn: () => enterpriseApi.searchUnitProperties(enterpriseId!, unitId!, propertySearch.trim()),
    enabled: Boolean(enterpriseId && unitId && selectedUnit?.permissions.manage_properties && propertySearch.trim().length >= 2),
  });
  const invalidateUnitData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.organizationalUnits(enterpriseId ?? 0) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.assignedUnits() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.unitUsers(enterpriseId ?? 0, unitId ?? 0) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.unitProperties(enterpriseId ?? 0, unitId ?? 0) }),
    ]);
  };
  const createUnit = useMutation({
    mutationFn: (payload: EnterpriseOrganizationalUnitPayload) => enterpriseApi.createOrganizationalUnit(enterpriseId!, payload),
    onSuccess: async (created) => {
      toast.success('Organizational unit created.');
      setUnitForm(initialUnitForm);
      setIsUnitFormOpen(false);
      if (isCreatePage) {
        navigate(`/la/dashboard/enterprises/organization?enterprise=${enterpriseId}&unit=${created.id}`);
      } else {
        setSearchParams({ enterprise: String(enterpriseId), unit: String(created.id) });
      }
      await invalidateUnitData();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Organizational unit could not be created.')),
  });
  const updateUnit = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<EnterpriseOrganizationalUnitPayload> }) =>
      enterpriseApi.updateOrganizationalUnit(enterpriseId!, id, payload),
    onSuccess: async () => {
      toast.success('Organizational unit updated.');
      setEditingUnitId(null);
      setUnitForm(initialUnitForm);
      setIsUnitFormOpen(false);
      if (isEditPage) {
        navigate(`/la/dashboard/enterprises/organization?enterprise=${enterpriseId}&unit=${routeUnitId}`);
      }
      await invalidateUnitData();
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Organizational unit could not be updated.')),
  });
  const closeUnit = useMutation({
    mutationFn: (id: number) => enterpriseApi.closeOrganizationalUnit(enterpriseId!, id),
    onSuccess: async () => { toast.success('Organizational unit closed.'); await invalidateUnitData(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Organizational unit could not be closed.')),
  });
  const assignUser = useMutation({
    mutationFn: () => enterpriseApi.assignUnitUser(enterpriseId!, unitId!, Number(userId), role),
    onSuccess: async () => { toast.success('Unit user assigned.'); setUserId(''); await invalidateUnitData(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Unit user could not be assigned.')),
  });
  const deactivateUser = useMutation({
    mutationFn: (membershipId: number) => enterpriseApi.deactivateUnitUser(enterpriseId!, unitId!, membershipId),
    onSuccess: async () => { toast.success('Unit access deactivated.'); await invalidateUnitData(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Unit access could not be deactivated.')),
  });
  const attachProperty = useMutation({
    mutationFn: () => enterpriseApi.attachUnitProperty(enterpriseId!, unitId!, {
      property_id: Number(propertyId),
      relationship_type: relationshipType,
    }),
    onSuccess: async () => { toast.success('Property relationship recorded.'); setPropertyId(''); setPropertySearch(''); await invalidateUnitData(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Property relationship could not be recorded.')),
  });
  const endProperty = useMutation({
    mutationFn: (associationId: number) => enterpriseApi.endUnitProperty(enterpriseId!, unitId!, associationId),
    onSuccess: async () => { toast.success('Property relationship ended.'); await invalidateUnitData(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Property relationship could not be ended.')),
  });

  const submitUnit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: EnterpriseOrganizationalUnitPayload = {
      unit_code: unitForm.unit_code.trim(),
      name: unitForm.name.trim(),
      unit_type: unitForm.unit_type,
      jurisdiction_public_id: unitForm.jurisdiction_public_id || null,
      road_id: unitForm.road_id ? Number(unitForm.road_id) : null,
      specific_address: unitForm.specific_address || null,
      email: unitForm.email || null,
      phone: unitForm.phone || null,
      latitude: unitForm.latitude ? Number(unitForm.latitude) : null,
      longitude: unitForm.longitude ? Number(unitForm.longitude) : null,
      served_jurisdiction_public_ids: unitForm.served_jurisdiction_public_ids,
    };
    if (canCreateRoot) {
      payload.parent_id = unitForm.parent_id ? Number(unitForm.parent_id) : null;
    } else if (!editingUnitId) {
      payload.parent_id = selectedUnit?.id ?? null;
    }
    if (editingUnitId) {
      updateUnit.mutate({ id: editingUnitId, payload });
    } else {
      createUnit.mutate(payload);
    }
  };

  useEffect(() => {
    if (!isEditPage || !editTarget || editingUnitId === editTarget.id) return;
    setEditingUnitId(editTarget.id);
    setUnitForm({
      unit_code: editTarget.unit_code,
      name: editTarget.name,
      unit_type: editTarget.unit_type,
      parent_id: editTarget.parent_id ? String(editTarget.parent_id) : '',
      jurisdiction_public_id: editTarget.jurisdiction_public_id ?? '',
      specific_address: editTarget.specific_address ?? '',
      email: editTarget.email ?? '',
      phone: editTarget.phone ?? '',
      latitude: editTarget.latitude ?? '',
      longitude: editTarget.longitude ?? '',
      road_id: editTarget.road?.id ? String(editTarget.road.id) : '',
      served_jurisdiction_public_ids: editTarget.served_jurisdictions
        .filter((jurisdiction) => !jurisdiction.is_primary)
        .map((jurisdiction) => jurisdiction.public_id),
    });
  }, [isEditPage, editTarget, editingUnitId]);

  if (permissions.isLoading) return <EnterpriseLoading />;
  if (permissions.isError || !permissions.data) return <EnterpriseError onRetry={() => void permissions.refetch()} />;
  if (enterprises.isLoading || assignedUnits.isLoading) return <EnterpriseLoading />;
  if (!enterpriseOptions.length) return <EnterpriseEmpty title="No Enterprise scope available" description="An Enterprise administrator must assign you to an Enterprise or organizational unit." />;
  if (units.isLoading) return <EnterpriseLoading />;
  if (units.isError || !units.data) return <EnterpriseError onRetry={() => void units.refetch()} />;
  if (isEditPage && editTarget && editingUnitId !== editTarget.id) return <EnterpriseLoading label="Loading organization details..." />;

  const canCreateRoot = Boolean(selectedEnterprise?.canManageUnits);
  const canCreateChild = Boolean(selectedUnit?.permissions.manage_units);
  const canCreateUnit = canCreateRoot || canCreateChild;
  const backToOrganization = () => navigate(`/la/dashboard/enterprises/organization?enterprise=${enterpriseId}${unitId ? `&unit=${unitId}` : ''}`);
  const backToUnitDetails = () => navigate(`/la/dashboard/enterprises/organization/${unitId}?enterprise=${enterpriseId}&unit=${unitId}`);
  const unitMapMarkers = units.data.flatMap((unit): SpatialMapEngineMarker[] => {
    if (!unit.latitude || !unit.longitude) return [];
    return [{
      id: `enterprise-unit-${unit.id}`,
      position: [Number(unit.longitude), Number(unit.latitude)],
      label: `${unit.unit_code} — ${unit.name}`,
      color: unit.status === 'active' ? '#2563eb' : '#64748b',
      size: 18,
    }];
  });
  const normalizedUnitSearch = unitSearch.trim().toLocaleLowerCase();
  const filteredOrderedUnits = normalizedUnitSearch
    ? orderedUnits.filter(({ unit }) =>
      unit.name.toLocaleLowerCase().includes(normalizedUnitSearch)
      || unit.unit_code.toLocaleLowerCase().includes(normalizedUnitSearch)
      || String(unit.id).includes(normalizedUnitSearch)
    )
    : orderedUnits;
  const unitsById = new Map(units.data.map((unit) => [unit.id, unit]));
  const unitColumns: ColumnDef<EnterpriseOrganizationalUnit>[] = [
    {
      id: 'organization',
      header: 'Organization',
      cell: (unit) => (
        <div>
          <button
            type="button"
            onClick={() => setSearchParams({ enterprise: String(enterpriseId), unit: String(unit.id) })}
            className="text-left font-bold text-app-dark hover:text-app-accent"
            aria-label={`Select ${unit.name}`}
          >
            {unit.name}
          </button>
          <p className="mt-1 font-mono text-[10px] text-app-muted">{unit.unit_code}</p>
        </div>
      ),
    },
    {
      id: 'id',
      header: 'ID',
      className: 'font-mono text-[10px] text-slate-600',
      cell: (unit) => `#${unit.id}`,
    },
    {
      id: 'unit_type',
      header: 'Type',
      className: 'capitalize text-slate-600',
      cell: (unit) => unit.unit_type.replaceAll('_', ' '),
    },
    {
      id: 'parent',
      header: 'Parent organization',
      className: 'text-slate-600',
      cell: (unit) => unit.parent_id ? unitsById.get(unit.parent_id)?.name ?? 'Unavailable' : 'Enterprise root',
    },
    {
      id: 'jurisdiction',
      header: 'Jurisdiction',
      className: 'text-slate-600',
      cell: (unit) => unit.jurisdiction?.full_path ?? unit.jurisdiction?.name ?? 'Not assigned',
    },
    {
      id: 'status',
      header: 'Status',
      className: 'capitalize',
      cell: (unit) => <span className={unit.status === 'active' ? 'font-bold text-emerald-700' : 'font-bold text-slate-500'}>{unit.status}</span>,
    },
    {
      id: 'actions',
      header: <span className="block text-right">Actions</span>,
      className: 'whitespace-nowrap text-right',
      cell: (unit) => (
        <div className="flex justify-end whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
          <RowActionsMenu
            label="Action"
            buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
            actions={[
              {
                label: 'View Details',
                icon: Eye,
                onClick: () => navigate(`/la/dashboard/enterprises/organization/${unit.id}?enterprise=${enterpriseId}&unit=${unit.id}`),
              },
              ...(unit.permissions.manage_users ? [{
                label: 'Unit Users',
                icon: Users,
                onClick: () => navigate(`/la/dashboard/enterprises/organization/${unit.id}/users?enterprise=${enterpriseId}&unit=${unit.id}`),
              }] : []),
              ...(unit.permissions.manage_units ? [{
                label: 'Edit Unit',
                icon: Edit3,
                onClick: () => navigate(`/la/dashboard/enterprises/organization/${unit.id}/edit?enterprise=${enterpriseId}&unit=${unit.id}`),
              }] : []),
            ]}
          />
        </div>
      ),
    },
  ];

  const associatedPropertiesPanel = selectedUnit ? (
    <section className="min-w-0 border border-app-muted/30 bg-white">
      <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Associated properties</h2>
      <div className="p-4">
        {selectedUnit.permissions.manage_properties && <form onSubmit={(event) => { event.preventDefault(); attachProperty.mutate(); }} className="mb-3 grid gap-2">
          <input value={propertySearch} onChange={(event) => { setPropertySearch(event.target.value); setPropertyId(''); }} placeholder="Search parcel code" className="border border-app-muted/30 px-2 py-2 text-xs" />
          <select aria-label="Select property" value={propertyId} onChange={(event) => setPropertyId(event.target.value)} className="border border-app-muted/30 bg-white px-2 py-2 text-xs">
            <option value="">Select existing property</option>
            {(propertyResults.data ?? []).map((property) => <option key={property.id} value={property.id}>{property.full_code} | {property.jurisdiction}</option>)}
          </select>
          <select aria-label="Relationship type" value={relationshipType} onChange={(event) => setRelationshipType(event.target.value as typeof relationshipType)} className="border border-app-muted/30 bg-white px-2 py-2 text-xs">
            <option value="lease">Lease</option><option value="occupancy">Occupancy</option><option value="ownership">Ownership</option><option value="other">Other</option>
          </select>
          <button disabled={!propertyId || attachProperty.isPending} className="bg-app-accent px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Record relationship</button>
        </form>}
        {properties.isLoading ? <EnterpriseLoading label="Loading unit properties..." /> : properties.isError || !properties.data ? <EnterpriseError onRetry={() => void properties.refetch()} /> : properties.data.length === 0 ? <p className="py-3 text-xs text-app-muted">No property associations recorded for this unit.</p> : properties.data.map((association) => (
          <div key={association.id} className="flex items-center justify-between gap-2 border-t border-slate-100 py-2 text-xs text-app-dark">
            <span>{association.property?.full_code ?? `Property #${association.property_id}`} <span className="text-[10px] text-app-muted">| {association.relationship_type} | {association.status}</span></span>
            {selectedUnit.permissions.manage_properties && association.status === 'active' && <button type="button" onClick={() => endProperty.mutate(association.id)} className="text-[10px] font-bold text-red-700">End relationship</button>}
          </div>
        ))}
      </div>
    </section>
  ) : null;

  if (isCreatePage && !canCreateUnit) {
    return <EnterpriseEmpty title="Organization creation unavailable" description="You do not have permission to create an organization unit in this Enterprise." />;
  }
  if (isEditPage && (!editTarget || !editTarget.permissions.manage_units)) {
    return <EnterpriseEmpty title="Organization editing unavailable" description="This organization could not be found or you do not have permission to edit it." />;
  }
  if (isUnitUsersPage && (!editTarget || !editTarget.permissions.manage_users)) {
    return <EnterpriseEmpty title="Unit users unavailable" description="This organization could not be found or you do not have permission to manage its users." />;
  }
  if (isDetailsPage && !editTarget) {
    return <EnterpriseEmpty title="Organization not found" description="The requested organization does not exist in this Enterprise." />;
  }

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title={isCreatePage ? 'Add Organization' : isEditPage ? 'Edit Organization' : isDetailsPage ? 'Organization Details' : isUnitUsersPage ? 'Unit Users' : 'Enterprise Organization'}
        description={isCreatePage ? 'Register a branch, department, or facility within the selected Enterprise.' : isEditPage ? 'Update the selected organization’s registration and location details.' : isDetailsPage ? 'Review organizational, jurisdiction, and contact details for this unit.' : isUnitUsersPage ? `Manage users assigned to ${selectedUnit?.name ?? 'this organization unit'}.` : 'Manage branches and departments within an Enterprise while reusing existing jurisdiction, road, and property records.'}
        onBack={isFormPage || isDetailsPage ? backToOrganization : isUnitUsersPage ? backToUnitDetails : undefined}
        stats={[
          ...(isFormPage ? [
            { label: 'SELECTED ENTERPRISE', value: selectedEnterprise?.name ?? '—' },
            { label: isEditPage ? 'ORGANIZATION' : 'PARENT ORGANIZATION', value: isEditPage ? editTarget?.name ?? '—' : selectedUnit?.name ?? 'Enterprise root' },
          ] : isDetailsPage ? [
            { label: 'ORGANIZATION', value: editTarget?.name ?? '—' },
            { label: 'UNIT CODE', value: editTarget?.unit_code ?? '—' },
            { label: 'STATUS', value: editTarget?.status ?? '—' },
          ] : isUnitUsersPage ? [
            { label: 'ORGANIZATION', value: editTarget?.name ?? '—' },
            { label: 'UNIT CODE', value: editTarget?.unit_code ?? '—' },
            { label: 'STATUS', value: editTarget?.status ?? '—' },
          ] : [
            { label: 'ORGANIZATIONAL UNITS', value: units.data?.length ?? '—' },
            { label: 'ACTIVE UNITS', value: units.data?.filter((unit) => unit.status === 'active').length ?? '—', valueClassName: 'text-app-success' },
            { label: 'SELECTED ENTERPRISE', value: selectedEnterprise?.name ?? '—' },
          ]),
        ]}
      />

      <label className="flex flex-wrap items-center gap-2 border border-app-muted/30 bg-white p-3 text-[10px] font-bold uppercase text-app-muted">
        Enterprise
        <select value={enterpriseId ?? ''} disabled={isEditPage || isDetailsPage || isUnitUsersPage} onChange={(event) => setSearchParams({ enterprise: event.target.value })} className="min-w-[220px] border border-app-muted/30 bg-white px-3 py-2 text-xs font-normal normal-case text-app-dark disabled:bg-slate-100">
          {enterpriseOptions.map((item) => <option key={item.id} value={item.id}>{item.name} {item.number && `(${item.number})`}</option>)}
        </select>
        {selectedUnit && <span className="ml-auto normal-case text-app-dark">Scope: {selectedUnit.name} ({selectedUnit.unit_code})</span>}
      </label>

      {isDetailsPage && selectedUnit && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <section className="border border-app-muted/30 bg-white">
            <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Organization details</h2>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2">
              {[
                { label: 'Organization name', value: selectedUnit.name },
                { label: 'Unit ID', value: `#${selectedUnit.id}` },
                { label: 'Unit code', value: selectedUnit.unit_code },
                { label: 'Unit type', value: selectedUnit.unit_type.replaceAll('_', ' ') },
                { label: 'Parent organization', value: selectedUnit.parent?.name ?? (selectedUnit.parent_id ? unitsById.get(selectedUnit.parent_id)?.name ?? 'Unavailable' : 'Enterprise root') },
                { label: 'Status', value: selectedUnit.status },
                { label: 'Primary jurisdiction', value: selectedUnit.jurisdiction?.full_path ?? selectedUnit.jurisdiction?.name ?? 'Not assigned' },
                { label: 'Served jurisdictions', value: selectedUnit.served_jurisdictions.filter((item) => !item.is_primary).map((item) => item.name).join(', ') || 'None' },
                { label: 'Road', value: selectedUnit.road?.name ?? 'Not assigned' },
                { label: 'Address', value: selectedUnit.specific_address ?? 'Not provided' },
                { label: 'Email', value: selectedUnit.email ?? 'Not provided' },
                { label: 'Phone', value: selectedUnit.phone ?? 'Not provided' },
                { label: 'Coordinates', value: selectedUnit.latitude && selectedUnit.longitude ? `${selectedUnit.latitude}, ${selectedUnit.longitude}` : 'Not provided' },
              ].map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-[9px] font-bold uppercase tracking-wide text-app-muted">{item.label}</dt>
                  <dd className="mt-1 break-words text-xs font-semibold capitalize text-app-dark">{item.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {associatedPropertiesPanel}
        </div>
      )}

      {!isFormPage && !isDetailsPage && !isUnitUsersPage && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-app-muted/30 bg-white p-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[10px] font-black uppercase tracking-wider text-app-dark">Organizations ({filteredOrderedUnits.length}{normalizedUnitSearch ? ` of ${units.data.length}` : ''})</h2>
            {canCreateUnit && (
              <button
                type="button"
                onClick={() => {
                  setEditingUnitId(null);
                  setUnitForm({ ...initialUnitForm, parent_id: unitId ? String(unitId) : '' });
                  setIsUnitFormOpen(false);
                  navigate(`/la/dashboard/enterprises/organization/create?enterprise=${enterpriseId}${unitId ? `&unit=${unitId}` : ''}`);
                }}
                className="bg-app-accent px-3 py-2 text-[10px] font-bold text-white hover:opacity-90"
              >
                Add organization
              </button>
            )}
          </div>
          <label className="relative min-w-[240px] flex-1 sm:max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={unitSearch}
              onChange={(event) => setUnitSearch(event.target.value)}
              placeholder="Search by organization name, code, or ID..."
              aria-label="Search organizations by name, code, or ID"
              className="w-full border border-app-muted/30 py-2 pl-9 pr-3 text-xs outline-none focus:border-app-accent"
            />
          </label>
        </div>
        <DataTable<EnterpriseOrganizationalUnit>
          data={filteredOrderedUnits.map(({ unit }) => unit)}
          columns={unitColumns}
          getRowId={(unit) => unit.id}
          showCheckbox={false}
          showRowNumber={false}
          selectedRowId={unitId}
          onRowClick={(unit) => setSearchParams({ enterprise: String(enterpriseId), unit: String(unit.id) })}
          rowClassName={(unit, isSelected) => isSelected ? 'bg-blue-50/60 border-l-[3.5px] border-app-accent' : 'hover:bg-slate-50'}
          emptyState={
            <div className="py-2">
              <p className="text-xs font-semibold text-app-dark">{units.data.length === 0 ? 'No organizations registered' : 'No organizations match your search'}</p>
              <p className="mt-1 text-[11px] text-app-muted">{units.data.length === 0 ? 'Create a unit to start building the enterprise organization.' : 'Try a different name, code, or ID.'}</p>
            </div>
          }
        />
          </section>
          {associatedPropertiesPanel}
        </div>
      )}

      {!isFormPage && !isDetailsPage && !isUnitUsersPage && unitMapMarkers.length > 0 && <section className="overflow-hidden border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Organizational locations</h2>
        <SpatialMapEngine context="property-detail" mode="view" initialCenter={[38.7578, 8.9806]} initialZoom={7} markers={unitMapMarkers} height="360px" />
      </section>}

      {canCreateUnit && (isUnitFormOpen || isFormPage) && (
        <section className="border border-app-muted/30 bg-white">
          <div className="flex items-center justify-between border-b border-app-muted/20 bg-slate-50 px-4 py-3">
            <h2 className="text-[10px] font-black uppercase tracking-wider text-app-dark">{isEditPage || editingUnitId ? 'Edit organization details' : 'Organization details'}</h2>
            <button type="button" onClick={() => {
              setEditingUnitId(null);
              setUnitForm(initialUnitForm);
              setIsUnitFormOpen(false);
              if (isFormPage) backToOrganization();
            }} className="text-[10px] font-bold text-app-muted">Cancel</button>
          </div>
          <form onSubmit={submitUnit} className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="text-[9px] font-bold text-slate-600">Unit code *
              <input required maxLength={80} value={unitForm.unit_code} onChange={(event) => setUnitForm((current) => ({ ...current, unit_code: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Name *
              <input required maxLength={255} value={unitForm.name} onChange={(event) => setUnitForm((current) => ({ ...current, name: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Unit type *
              <select value={unitForm.unit_type} onChange={(event) => setUnitForm((current) => ({ ...current, unit_type: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="head_office">Head office</option><option value="regional_branch">Regional branch</option><option value="district_office">District office</option><option value="department">Department</option><option value="division">Division</option><option value="service_center">Service center</option><option value="substation">Substation / facility</option><option value="depot">Depot</option><option value="other">Other</option>
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Parent unit
              <select value={canCreateRoot ? unitForm.parent_id : (editingUnitId ? unitForm.parent_id : String(selectedUnit?.id ?? ''))} disabled={!canCreateRoot} onChange={(event) => setUnitForm((current) => ({ ...current, parent_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs disabled:bg-slate-100">
                {canCreateRoot && <option value="">Enterprise root</option>}
                {units.data.filter((unit) => unit.status === 'active' && unit.id !== editingUnitId).map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.unit_code})</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Primary jurisdiction
              <select value={unitForm.jurisdiction_public_id} onChange={(event) => setUnitForm((current) => ({ ...current, jurisdiction_public_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="">No physical jurisdiction</option>
                {(jurisdictions.data ?? []).map((jurisdiction) => <option key={jurisdiction.public_id} value={jurisdiction.public_id}>{jurisdiction.full_path ?? jurisdiction.name}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Served jurisdictions
              <select multiple value={unitForm.served_jurisdiction_public_ids} onChange={(event) => setUnitForm((current) => ({
                ...current,
                served_jurisdiction_public_ids: Array.from(event.currentTarget.selectedOptions, (option) => option.value),
              }))} className="mt-1 h-24 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                {(jurisdictions.data ?? []).filter((item) => item.public_id !== unitForm.jurisdiction_public_id).map((jurisdiction) => <option key={jurisdiction.public_id} value={jurisdiction.public_id}>{jurisdiction.full_path ?? jurisdiction.name}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Existing road
              <select value={unitForm.road_id} onChange={(event) => setUnitForm((current) => ({ ...current, road_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="">No road selected</option>
                {(unitRoads.data ?? []).filter((road) => road.jurisdiction_public_id === unitForm.jurisdiction_public_id).map((road) => <option key={road.id} value={road.id}>{road.name}{road.code ? ` (${road.code})` : ''}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600 sm:col-span-2">Address
              <input value={unitForm.specific_address} onChange={(event) => setUnitForm((current) => ({ ...current, specific_address: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Email
              <input type="email" value={unitForm.email} onChange={(event) => setUnitForm((current) => ({ ...current, email: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Phone
              <input value={unitForm.phone} onChange={(event) => setUnitForm((current) => ({ ...current, phone: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Latitude
              <input type="number" step="any" min="-90" max="90" value={unitForm.latitude} onChange={(event) => setUnitForm((current) => ({ ...current, latitude: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Longitude
              <input type="number" step="any" min="-180" max="180" value={unitForm.longitude} onChange={(event) => setUnitForm((current) => ({ ...current, longitude: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <p className="self-end text-[10px] text-app-muted sm:col-span-2">Departments may omit a physical location. Branches and facilities should use verified jurisdictions and coordinates only.</p>
            <button type="submit" disabled={createUnit.isPending || updateUnit.isPending} className="self-end bg-app-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{isEditPage || editingUnitId ? 'Save changes' : 'Create organization'}</button>
          </form>
        </section>
      )}

      {!isFormPage && !isUnitUsersPage && selectedUnit && (
        <div className="grid grid-cols-1 gap-4">
          {selectedUnit.permissions.manage_units && (
            <section className="flex items-center justify-between border border-app-muted/30 bg-white p-4">
              <div><h2 className="text-xs font-bold text-app-dark">{selectedUnit.name}</h2><p className="text-[10px] text-app-muted">{selectedUnit.unit_type.replaceAll('_', ' ')} | {selectedUnit.jurisdiction?.full_path ?? selectedUnit.jurisdiction?.name ?? 'No physical jurisdiction'}</p></div>
              <button type="button" onClick={() => navigate(`/la/dashboard/enterprises/organization/${selectedUnit.id}/edit?enterprise=${enterpriseId}&unit=${selectedUnit.id}`)} className="border border-app-muted/40 px-3 py-2 text-[10px] font-bold text-app-dark">Edit unit</button>
            </section>
          )}
        </div>
      )}

      {isUnitUsersPage && selectedUnit && (
        <section className="border border-app-muted/30 bg-white">
          <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Unit users</h2>
          {unitUsers.isLoading ? <EnterpriseLoading label="Loading unit users..." /> : unitUsers.isError || !unitUsers.data ? <EnterpriseError onRetry={() => void unitUsers.refetch()} /> : (
            <div className="p-4">
              <form onSubmit={(event) => { event.preventDefault(); assignUser.mutate(); }} className="mb-3 grid gap-2 sm:grid-cols-3">
                <select required aria-label="Select user" value={userId} onChange={(event) => setUserId(event.target.value)} className="border border-app-muted/30 bg-white px-2 py-2 text-xs">
                  <option value="">Select user</option>
                  {unitUsers.data.available_users.map((user) => <option key={user.id} value={user.id}>{user.name} ({user.email})</option>)}
                </select>
                <select aria-label="Select unit role" value={role} onChange={(event) => setRole(event.target.value as EnterpriseRole)} className="border border-app-muted/30 bg-white px-2 py-2 text-xs">
                  {unitUsers.data.assignable_roles.map((item) => <option key={item} value={item}>{roleLabels[item]}</option>)}
                </select>
                <button disabled={!userId || assignUser.isPending} className="bg-app-accent px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Assign user</button>
              </form>
              {unitUsers.data.members.length === 0 ? <p className="py-3 text-xs text-app-muted">No users assigned to this unit.</p> : unitUsers.data.members.map((member) => (
                <div key={member.id} className="flex items-center justify-between border-t border-slate-100 py-2">
                  <span className="text-xs text-app-dark">{member.user?.name ?? 'Unknown'} <span className="text-[10px] text-app-muted">| {roleLabels[member.role]}</span></span>
                  {member.is_active && <button type="button" onClick={() => deactivateUser.mutate(member.id)} className="text-[10px] font-bold text-red-700">Deactivate</button>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {!isFormPage && !isUnitUsersPage && selectedUnit?.permissions.manage_units && selectedUnit.status === 'active' && (
        <div className="flex justify-end">
          <button type="button" disabled={closeUnit.isPending || units.data.some((unit) => unit.parent_id === selectedUnit.id && unit.status === 'active')} onClick={() => closeUnit.mutate(selectedUnit.id)} className="border border-red-300 px-3 py-2 text-[10px] font-bold text-red-700 disabled:opacity-40">Close selected unit</button>
        </div>
      )}
    </div>
  );
}
