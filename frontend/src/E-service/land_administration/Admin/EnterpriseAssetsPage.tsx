import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Search } from 'lucide-react';
import { SpatialMapEngine, type SpatialMapEngineMarker } from '../../../components/gis';
import { DataTable, type ColumnDef } from '../../../components/common/DataTable';
import type { EnterpriseAsset, EnterpriseAssetPayload } from '../../../api/enterprises';
import { enterpriseApi } from '../../../api/enterprises';
import { useEnterprisePermissions, useEnterprises } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { RowActionsMenu } from '../shared/RowActionsMenu';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader } from './EnterpriseUi';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const initialForm = {
  asset_number: '',
  asset_type: 'transformer',
  name: '',
  organizational_unit_id: '',
  jurisdiction_public_id: '',
  road_id: '',
  property_id: '',
  serial_number: '',
  status: 'unknown',
  address: '',
  latitude: '',
  longitude: '',
  capacityKva: '',
  source_name: '',
  source_url: '',
};

export default function EnterpriseAssetsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [propertySearch, setPropertySearch] = useState('');
  const [filters, setFilters] = useState({ search: '', asset_type: '', status: '' });
  const [isAssetFormOpen, setIsAssetFormOpen] = useState(false);
  const queryClient = useQueryClient();
  const permissions = useEnterprisePermissions();
  const enterprises = useEnterprises(
    { page: 1, per_page: 100, sort: 'name', direction: 'asc' },
    Boolean(permissions.data?.view_records)
  );
  const assignedUnits = useQuery({
    queryKey: queryKeys.enterprises.assignedUnits(),
    queryFn: enterpriseApi.assignedUnits,
    enabled: Boolean(permissions.data?.view_assets),
  });
  const enterpriseOptions = useMemo(() => {
    const options = new Map<number, { id: number; name: string; number: string }>();
    for (const enterprise of enterprises.data?.data ?? []) {
      options.set(enterprise.id, { id: enterprise.id, name: enterprise.name, number: enterprise.enterprise_number });
    }
    for (const unit of assignedUnits.data ?? []) {
      options.set(unit.enterprise_id, {
        id: unit.enterprise_id,
        name: unit.enterprise_name ?? `Enterprise ${unit.enterprise_id}`,
        number: unit.enterprise_number ?? '',
      });
    }
    return [...options.values()];
  }, [assignedUnits.data, enterprises.data?.data]);
  const requestedEnterpriseId = Number(searchParams.get('enterprise'));
  const selectedEnterprise = enterpriseOptions.find((item) => item.id === requestedEnterpriseId) ?? enterpriseOptions[0];
  const enterpriseId = selectedEnterprise?.id ?? null;
  const units = useQuery({
    queryKey: queryKeys.enterprises.organizationalUnits(enterpriseId ?? 0),
    queryFn: () => enterpriseApi.organizationalUnits(enterpriseId!),
    enabled: Boolean(enterpriseId && permissions.data?.view_assets),
  });
  const permittedUnits = units.data ?? [];
  const selectedUnit = permittedUnits.find((unit) => unit.id === Number(form.organizational_unit_id))
    ?? permittedUnits.find((unit) => unit.permissions.manage_assets)
    ?? permittedUnits[0];
  const effectiveJurisdictions = useMemo(() => {
    if (!selectedUnit) return [];
    const all = new Map<string, { public_id: string; name: string }>();
    if (selectedUnit.jurisdiction) {
      all.set(selectedUnit.jurisdiction.public_id, {
        public_id: selectedUnit.jurisdiction.public_id,
        name: selectedUnit.jurisdiction.full_path ?? selectedUnit.jurisdiction.name,
      });
    }
    for (const jurisdiction of selectedUnit.served_jurisdictions) {
      all.set(jurisdiction.public_id, { public_id: jurisdiction.public_id, name: jurisdiction.name });
    }
    return [...all.values()];
  }, [selectedUnit]);
  const selectedJurisdiction = effectiveJurisdictions.find((item) => item.public_id === form.jurisdiction_public_id)
    ?? effectiveJurisdictions[0];
  const roads = useQuery({
    queryKey: [...queryKeys.enterprises.organizationalUnits(enterpriseId ?? 0), selectedUnit?.id ?? 0, 'roads'],
    queryFn: () => enterpriseApi.unitRoads(enterpriseId!, selectedUnit!.id),
    enabled: Boolean(enterpriseId && selectedUnit),
  });
  const propertyResults = useQuery({
    queryKey: [...queryKeys.enterprises.unitProperties(enterpriseId ?? 0, selectedUnit?.id ?? 0), 'asset-search', propertySearch],
    queryFn: () => enterpriseApi.searchUnitProperties(enterpriseId!, selectedUnit!.id, propertySearch.trim()),
    enabled: Boolean(enterpriseId && selectedUnit && propertySearch.trim().length >= 2),
  });
  const assets = useQuery({
    queryKey: queryKeys.enterprises.assets(enterpriseId ?? 0, filters),
    queryFn: () => enterpriseApi.assets(enterpriseId!, {
      search: filters.search || undefined,
      asset_type: filters.asset_type || undefined,
      status: filters.status || undefined,
      per_page: 100,
    }),
    enabled: Boolean(enterpriseId && permissions.data?.view_assets),
  });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.assets(enterpriseId ?? 0) }),
      queryClient.invalidateQueries({ queryKey: [...queryKeys.enterprises.all, 'assets', enterpriseId ?? 0] }),
    ]);
  };
  const createAsset = useMutation({
    mutationFn: (payload: EnterpriseAssetPayload) => enterpriseApi.createAsset(enterpriseId!, payload),
    onSuccess: async () => { toast.success('Enterprise asset recorded.'); setForm(initialForm); setPropertySearch(''); setIsAssetFormOpen(false); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Enterprise asset could not be saved.')),
  });
  const updateAsset = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => enterpriseApi.updateAsset(enterpriseId!, id, { status }),
    onSuccess: async () => { toast.success('Asset status updated.'); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Asset status could not be updated.')),
  });
  const verifyAsset = useMutation({
    mutationFn: ({ id, verification_status }: { id: number; verification_status: 'verified' | 'needs_review' }) =>
      enterpriseApi.verifyAsset(enterpriseId!, id, verification_status),
    onSuccess: async () => { toast.success('Asset verification updated.'); await invalidate(); },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Asset verification could not be updated.')),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedUnit || !selectedJurisdiction) {
      toast.error('Select a unit and a jurisdiction assigned to it.');
      return;
    }
    const payload: EnterpriseAssetPayload = {
      asset_number: form.asset_number.trim(),
      asset_type: form.asset_type,
      name: form.name.trim(),
      organizational_unit_id: selectedUnit.id,
      jurisdiction_public_id: selectedJurisdiction.public_id,
      road_id: form.road_id ? Number(form.road_id) : null,
      property_id: form.property_id ? Number(form.property_id) : null,
      serial_number: form.serial_number || null,
      status: form.status,
      specific_address: form.address || null,
      technical_details: form.capacityKva ? { capacity_kva: Number(form.capacityKva) } : null,
      source_name: form.source_name || null,
      source_url: form.source_url || null,
      verification_status: 'unverified',
    };
    if (selectedUnit.permissions.manage_asset_locations) {
      payload.latitude = form.latitude ? Number(form.latitude) : null;
      payload.longitude = form.longitude ? Number(form.longitude) : null;
    }
    createAsset.mutate(payload);
  };

  if (permissions.isLoading) return <EnterpriseLoading />;
  if (permissions.isError || !permissions.data) return <EnterpriseError onRetry={() => void permissions.refetch()} />;
  if (enterprises.isLoading || assignedUnits.isLoading) return <EnterpriseLoading />;
  if (!enterpriseOptions.length) return <EnterpriseEmpty title="No Enterprise scope available" description="An Enterprise administrator must assign you to an Enterprise or organizational unit." />;
  if (units.isLoading) return <EnterpriseLoading />;
  if (units.isError || assets.isError || (!assets.data && !assets.isLoading)) return <EnterpriseError onRetry={() => { void units.refetch(); void assets.refetch(); }} />;

  const assetRows = assets.data?.data ?? [];
  const mapMarkers = assetRows.flatMap((asset): SpatialMapEngineMarker[] => {
    if (!asset.latitude || !asset.longitude) return [];
    return [{
      id: `enterprise-asset-${asset.id}`,
      position: [Number(asset.longitude), Number(asset.latitude)],
      label: `${asset.asset_number} — ${asset.name}`,
      color: asset.status === 'in_service' ? '#16a34a' : '#f59e0b',
      size: 20,
    }];
  });
  const canCreateAsset = Boolean(selectedUnit?.permissions.manage_assets);
  const canManageAssetLocations = Boolean(selectedUnit?.permissions.manage_asset_locations);
  const assetColumns: ColumnDef<EnterpriseAsset>[] = [
    {
      id: 'asset',
      header: 'Asset',
      cell: (asset) => (
        <div>
          <strong className="block text-app-dark">{asset.name}</strong>
          <span className="font-mono text-[10px] text-app-muted">{asset.asset_number}{asset.serial_number ? ` | ${asset.serial_number}` : ''}</span>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      className: 'capitalize text-slate-600',
      cell: (asset) => asset.asset_type.replaceAll('_', ' '),
    },
    {
      id: 'unit',
      header: 'Organizational unit',
      className: 'text-slate-600',
      cell: (asset) => asset.organizational_unit?.name ?? 'Enterprise-wide',
    },
    {
      id: 'jurisdiction',
      header: 'Jurisdiction / road',
      className: 'text-slate-600',
      cell: (asset) => (
        <>
          {asset.jurisdiction?.name ?? 'Not available'}{asset.road?.name ? ` / ${asset.road.name}` : ''}
          {asset.latitude && asset.longitude && <span className="block text-[9px] text-app-muted">{asset.latitude}, {asset.longitude}</span>}
        </>
      ),
    },
    {
      id: 'property',
      header: 'Property reference',
      className: 'font-mono text-[10px] text-slate-600',
      cell: (asset) => asset.property?.full_code ?? 'No property linked',
    },
    {
      id: 'status',
      header: 'Status',
      cell: (asset) => canCreateAsset ? (
        <select
          aria-label={`Update status for ${asset.asset_number}`}
          value={asset.status}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => updateAsset.mutate({ id: asset.id, status: event.target.value })}
          className="border border-app-muted/30 bg-white px-2 py-1 text-[10px]"
        >
          <option value="unknown">Unknown</option><option value="planned">Planned</option><option value="in_service">In service</option><option value="out_of_service">Out of service</option><option value="maintenance">Maintenance</option><option value="retired">Retired</option>
        </select>
      ) : <span className="capitalize text-slate-600">{asset.status.replaceAll('_', ' ')}</span>,
    },
    {
      id: 'verification',
      header: 'Verification',
      cell: (asset) => permittedUnits.find((unit) => unit.id === asset.organizational_unit_id)?.permissions.verify_assets ? (
        <select
          aria-label={`Verify ${asset.asset_number}`}
          value={asset.verification_status}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            if (event.target.value === 'verified' || event.target.value === 'needs_review') {
              verifyAsset.mutate({ id: asset.id, verification_status: event.target.value });
            }
          }}
          className="border border-app-muted/30 bg-white px-2 py-1 text-[10px] capitalize"
        >
          <option value="unverified">Unverified</option><option value="verified">Verified</option><option value="needs_review">Needs review</option>
        </select>
      ) : <span className="capitalize text-slate-600">{asset.verification_status.replaceAll('_', ' ')}</span>,
    },
    {
      id: 'source',
      header: 'Source',
      className: 'text-slate-600',
      cell: (asset) => asset.source_name ?? 'No source recorded',
    },
    {
      id: 'actions',
      header: <span className="block text-right">Actions</span>,
      className: 'whitespace-nowrap text-right',
      cell: (asset) => {
        const propertyId = asset.property?.id;
        return (
          <div className="flex justify-end whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
            <RowActionsMenu
              label="Action"
              buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
              actions={[
                { label: 'View Details', icon: Eye, onClick: () => navigate(`/la/dashboard/enterprises/assets/${asset.id}?enterprise=${enterpriseId}`) },
                ...(propertyId ? [{
                  label: 'View Property',
                  icon: Eye,
                  onClick: () => navigate(`/la/dashboard/properties/${propertyId}`),
                }] : []),
              ]}
            />
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Enterprise Asset Registry"
        description="Manage equipment separately from land records, using verified locations and existing jurisdictions, roads, and properties."
        stats={[
          { label: 'TOTAL ASSETS', value: assets.data?.meta.total ?? '—' },
          { label: 'VERIFIED ASSETS ON PAGE', value: assets.data?.data.filter((asset) => asset.verification_status === 'verified').length ?? '—' },
          { label: 'SELECTED ENTERPRISE', value: selectedEnterprise?.name ?? '—' },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border border-app-muted/30 bg-white p-3">
        <label className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase text-app-muted">
          Enterprise
          <select value={enterpriseId ?? ''} onChange={(event) => setSearchParams({ enterprise: event.target.value })} className="min-w-[220px] border border-app-muted/30 bg-white px-3 py-2 text-xs font-normal normal-case text-app-dark">
            {enterpriseOptions.map((item) => <option key={item.id} value={item.id}>{item.name} {item.number && `(${item.number})`}</option>)}
          </select>
        </label>
        {canCreateAsset && permittedUnits.length > 0 && (
          <button
            type="button"
            aria-expanded={isAssetFormOpen}
            onClick={() => setIsAssetFormOpen((isOpen) => !isOpen)}
            className="bg-app-accent px-3 py-2 text-[10px] font-bold text-white hover:bg-app-accent-dark"
          >
            {isAssetFormOpen ? 'Close registration form' : 'Register equipment asset'}
          </button>
        )}
      </div>

      {canCreateAsset && permittedUnits.length > 0 && isAssetFormOpen && (
        <section className="border border-app-muted/30 bg-white">
          <div className="flex items-center justify-between border-b border-app-muted/20 bg-slate-50 px-4 py-3">
            <h2 className="text-[10px] font-black uppercase tracking-wider text-app-dark">Register equipment asset</h2>
            <button type="button" onClick={() => { setForm(initialForm); setPropertySearch(''); setIsAssetFormOpen(false); }} className="text-[10px] font-bold text-app-muted hover:text-app-dark">Cancel</button>
          </div>
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="text-[9px] font-bold text-slate-600">Organizational unit *
              <select required value={selectedUnit?.id ?? ''} onChange={(event) => setForm((current) => ({ ...current, organizational_unit_id: event.target.value, jurisdiction_public_id: '', road_id: '', property_id: '' }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                {permittedUnits.filter((unit) => unit.permissions.manage_assets).map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.unit_code})</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Jurisdiction *
              <select required value={selectedJurisdiction?.public_id ?? ''} onChange={(event) => setForm((current) => ({ ...current, jurisdiction_public_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                {effectiveJurisdictions.map((item) => <option key={item.public_id} value={item.public_id}>{item.name}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Asset number *
              <input required value={form.asset_number} onChange={(event) => setForm((current) => ({ ...current, asset_number: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Asset type *
              <select value={form.asset_type} onChange={(event) => setForm((current) => ({ ...current, asset_type: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="transformer">Transformer</option><option value="substation">Substation</option><option value="generator">Generator</option><option value="switchgear">Switchgear</option><option value="meter">Meter</option><option value="pole">Pole</option><option value="other">Other</option>
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Name *
              <input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Serial number
              <input value={form.serial_number} onChange={(event) => setForm((current) => ({ ...current, serial_number: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Status
              <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="unknown">Unknown</option><option value="planned">Planned</option><option value="in_service">In service</option><option value="out_of_service">Out of service</option><option value="maintenance">Maintenance</option><option value="retired">Retired</option>
              </select>
            </label>
            {form.asset_type === 'transformer' && <label className="text-[9px] font-bold text-slate-600">Capacity (kVA)
              <input type="number" min="0" step="any" value={form.capacityKva} onChange={(event) => setForm((current) => ({ ...current, capacityKva: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>}
            <label className="text-[9px] font-bold text-slate-600">Existing road (optional)
              <select value={form.road_id} onChange={(event) => setForm((current) => ({ ...current, road_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="">No road selected</option>
                {(roads.data ?? []).filter((road) => road.jurisdiction_public_id === selectedJurisdiction?.public_id).map((road) => <option key={road.id} value={road.id}>{road.name}{road.code ? ` (${road.code})` : ''}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Existing property (optional)
              <input value={propertySearch} onChange={(event) => { setPropertySearch(event.target.value); setForm((current) => ({ ...current, property_id: '' })); }} placeholder="Search parcel code" className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
              <select value={form.property_id} onChange={(event) => setForm((current) => ({ ...current, property_id: event.target.value }))} className="mt-1 w-full border border-app-muted/30 bg-white px-3 py-2 text-xs">
                <option value="">No property selected</option>
                {(propertyResults.data ?? []).map((property) => <option key={property.id} value={property.id}>{property.full_code} — {property.jurisdiction}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-bold text-slate-600">Address
              <input value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            {canManageAssetLocations && <label className="text-[9px] font-bold text-slate-600">Latitude
              <input type="number" step="any" min="-90" max="90" value={form.latitude} onChange={(event) => setForm((current) => ({ ...current, latitude: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>}
            {canManageAssetLocations && <label className="text-[9px] font-bold text-slate-600">Longitude
              <input type="number" step="any" min="-180" max="180" value={form.longitude} onChange={(event) => setForm((current) => ({ ...current, longitude: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>}
            <label className="text-[9px] font-bold text-slate-600">Data source
              <input value={form.source_name} onChange={(event) => setForm((current) => ({ ...current, source_name: event.target.value }))} placeholder="Source / field survey" className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <label className="text-[9px] font-bold text-slate-600">Source URL
              <input type="url" value={form.source_url} onChange={(event) => setForm((current) => ({ ...current, source_url: event.target.value }))} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs" />
            </label>
            <p className="self-end text-[10px] text-app-muted sm:col-span-2">Asset location does not establish land ownership. Record verified source information; do not enter guessed coordinates.</p>
            <button type="submit" disabled={createAsset.isPending || !selectedJurisdiction} className="self-end bg-app-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-50">Save asset</button>
          </form>
        </section>
      )}

      <div className="py-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[180px] max-w-[280px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              aria-label="Search assets"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              placeholder="Search assets..."
              className="w-full border border-app-muted/30 bg-white py-1.5 pl-7 pr-3 text-[12px] font-medium text-app-dark outline-none focus:border-app-accent"
            />
          </div>
          <select aria-label="Filter asset type" value={filters.asset_type} onChange={(event) => setFilters((current) => ({ ...current, asset_type: event.target.value }))} className="border border-app-muted/30 bg-white px-2.5 py-1.5 text-[12px] font-medium text-app-dark outline-none focus:border-app-accent">
            <option value="">All Types</option><option value="transformer">Transformer</option><option value="substation">Substation</option><option value="generator">Generator</option><option value="switchgear">Switchgear</option><option value="meter">Meter</option><option value="pole">Pole</option><option value="other">Other</option>
          </select>
          <select aria-label="Filter asset status" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} className="border border-app-muted/30 bg-white px-2.5 py-1.5 text-[12px] font-medium text-app-dark outline-none focus:border-app-accent">
            <option value="">All Status</option><option value="unknown">Unknown</option><option value="planned">Planned</option><option value="in_service">In service</option><option value="out_of_service">Out of service</option><option value="maintenance">Maintenance</option><option value="retired">Retired</option>
          </select>
          {(filters.search || filters.asset_type || filters.status) && (
            <button
              type="button"
              onClick={() => setFilters({ search: '', asset_type: '', status: '' })}
              className="px-2.5 py-1.5 text-[11px] font-bold text-app-accent border border-app-accent/30 hover:bg-app-accent/10"
            >
              Clear Filters
            </button>
          )}
        </div>
        <span className="text-[10px] font-bold text-app-muted">Assets: {assets.data?.meta.total ?? '—'}</span>
      </div>

      {mapMarkers.length > 0 && <section className="overflow-hidden border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Authorized asset map</h2>
        <SpatialMapEngine context="property-detail" mode="view" initialCenter={[38.7578, 8.9806]} initialZoom={7} markers={mapMarkers} height="420px" />
      </section>}

      <DataTable<EnterpriseAsset>
        data={assetRows}
        columns={assetColumns}
        getRowId={(asset) => asset.id}
        isLoading={assets.isLoading}
        isError={assets.isError}
        onRetry={() => void assets.refetch()}
        showCheckbox={false}
        showRowNumber
        onRowClick={(asset) => navigate(`/la/dashboard/enterprises/assets/${asset.id}?enterprise=${enterpriseId}`)}
        emptyState={
          <div className="py-2">
            <p className="text-xs font-semibold text-app-dark">{filters.search || filters.asset_type || filters.status ? 'No assets match your filters' : 'No assets found'}</p>
            <p className="mt-1 text-[11px] text-app-muted">Register equipment assets under an organizational unit or clear filters to see all assets.</p>
          </div>
        }
      />

    </div>
  );
}
