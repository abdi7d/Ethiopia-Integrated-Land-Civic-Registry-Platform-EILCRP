import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SpatialMapEngine, type SpatialMapEngineMarker } from '../../../components/gis';
import { enterpriseApi } from '../../../api/enterprises';
import { useEnterprisePermissions } from '../../../hooks/useEnterprises';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseEmpty, EnterpriseError, EnterpriseLoading, EnterprisePageHeader } from './EnterpriseUi';

function DetailGrid({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[9px] font-bold uppercase tracking-wide text-app-muted">{item.label}</dt>
          <dd className="mt-1 break-words text-xs font-semibold capitalize text-app-dark">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function EnterpriseAssetDetailPage() {
  const navigate = useNavigate();
  const { assetId: assetIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const permissions = useEnterprisePermissions();
  const assetId = Number(assetIdParam);
  const enterpriseId = Number(searchParams.get('enterprise'));
  const hasValidIds = Number.isInteger(assetId) && assetId > 0 && Number.isInteger(enterpriseId) && enterpriseId > 0;
  const assetQuery = useQuery({
    queryKey: queryKeys.enterprises.asset(enterpriseId || 0, assetId || 0),
    queryFn: () => enterpriseApi.asset(enterpriseId, assetId),
    enabled: Boolean(hasValidIds && permissions.data?.view_assets),
  });

  if (permissions.isLoading) return <EnterpriseLoading />;
  if (permissions.isError || !permissions.data) return <EnterpriseError onRetry={() => void permissions.refetch()} />;
  if (!permissions.data.view_assets) {
    return <EnterpriseEmpty title="Asset details unavailable" description="You do not have permission to view enterprise assets." />;
  }
  if (!hasValidIds) {
    return <EnterpriseEmpty title="Asset details unavailable" description="Open an asset from its enterprise registry to view its complete details." />;
  }
  if (assetQuery.isLoading) return <EnterpriseLoading label="Loading asset details..." />;
  if (assetQuery.isError || !assetQuery.data) return <EnterpriseError onRetry={() => void assetQuery.refetch()} />;

  const asset = assetQuery.data;
  const coordinates = asset.latitude && asset.longitude
    ? `${asset.latitude}, ${asset.longitude}`
    : 'Not provided';
  const markers: SpatialMapEngineMarker[] = asset.latitude && asset.longitude
    ? [{
      id: `enterprise-asset-${asset.id}`,
      position: [Number(asset.longitude), Number(asset.latitude)],
      label: `${asset.asset_number} — ${asset.name}`,
      color: asset.status === 'in_service' ? '#16a34a' : '#f59e0b',
      size: 20,
    }]
    : [];
  const detailItems = [
    { label: 'Asset ID', value: `#${asset.id}` },
    { label: 'Public ID', value: asset.public_id },
    { label: 'Enterprise ID', value: `#${asset.enterprise_id}` },
    { label: 'Organizational unit ID', value: asset.organizational_unit_id ? `#${asset.organizational_unit_id}` : 'Enterprise-wide' },
    { label: 'Asset number', value: asset.asset_number },
    { label: 'Name', value: asset.name },
    { label: 'Asset type', value: asset.asset_type.replaceAll('_', ' ') },
    { label: 'Serial number', value: asset.serial_number ?? 'Not provided' },
    { label: 'Status', value: asset.status.replaceAll('_', ' ') },
    { label: 'Verification status', value: asset.verification_status.replaceAll('_', ' ') },
  ];
  const locationItems = [
    { label: 'Organizational unit', value: asset.organizational_unit?.name ?? 'Enterprise-wide' },
    { label: 'Unit code', value: asset.organizational_unit?.unit_code ?? 'Not assigned' },
    { label: 'Unit type', value: asset.organizational_unit?.unit_type.replaceAll('_', ' ') ?? 'Not assigned' },
    { label: 'Jurisdiction', value: asset.jurisdiction?.name ?? 'Not available' },
    { label: 'Jurisdiction ID', value: asset.jurisdiction?.public_id ?? 'Not available' },
    { label: 'Road', value: asset.road?.name ?? 'Not assigned' },
    { label: 'Road ID', value: asset.road ? `#${asset.road.id}` : 'Not assigned' },
    { label: 'Road code', value: asset.road?.code ?? 'Not provided' },
    { label: 'Linked property', value: asset.property?.full_code ?? 'No property linked' },
    { label: 'Property ID', value: asset.property ? `#${asset.property.id}` : 'Not linked' },
    { label: 'Property number', value: asset.property ? String(asset.property.property_number) : 'Not linked' },
    { label: 'Property status', value: asset.property?.status ?? 'Not available' },
    { label: 'Address', value: asset.specific_address ?? 'Not provided' },
    { label: 'Coordinates', value: coordinates },
  ];
  const lifecycleItems = [
    { label: 'Commissioned date', value: asset.commissioned_at?.slice(0, 10) ?? 'Not recorded' },
    { label: 'Retired date', value: asset.retired_at?.slice(0, 10) ?? 'Not recorded' },
    { label: 'Data source', value: asset.source_name ?? 'Not recorded' },
    { label: 'Source URL', value: asset.source_url ?? 'Not recorded' },
  ];
  const linkedPropertyId = asset.property?.id;

  return (
    <div className="space-y-4 pb-8">
      <EnterprisePageHeader
        title="Asset Details"
        description={`Complete registry record for ${asset.name}.`}
        onBack={() => navigate(`/la/dashboard/enterprises/assets?enterprise=${enterpriseId}`)}
        stats={[
          { label: 'ASSET NUMBER', value: asset.asset_number },
          { label: 'TYPE', value: asset.asset_type.replaceAll('_', ' ') },
          { label: 'STATUS', value: asset.status.replaceAll('_', ' ') },
        ]}
      />

      <section className="border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Asset overview</h2>
        <DetailGrid items={detailItems} />
      </section>

      <section className="border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Assignment and location</h2>
        <DetailGrid items={locationItems} />
        {linkedPropertyId && (
          <div className="border-t border-app-muted/20 p-4">
            <button type="button" onClick={() => navigate(`/la/dashboard/properties/${linkedPropertyId}`)} className="bg-app-accent px-3 py-2 text-[10px] font-bold text-white">
              View linked property
            </button>
          </div>
        )}
      </section>

      <section className="border border-app-muted/30 bg-white">
        <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Lifecycle and source</h2>
        <DetailGrid items={lifecycleItems} />
        {asset.source_url && (
          <div className="border-t border-app-muted/20 px-4 py-3">
            <a href={asset.source_url} target="_blank" rel="noopener noreferrer" className="break-all text-xs font-semibold text-app-accent hover:underline">
              Open source record
            </a>
          </div>
        )}
      </section>

      {asset.technical_details && Object.keys(asset.technical_details).length > 0 && (
        <section className="border border-app-muted/30 bg-white">
          <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Technical details</h2>
          <DetailGrid items={Object.entries(asset.technical_details).map(([key, value]) => ({
            label: key.replaceAll('_', ' '),
            value: typeof value === 'string' ? value : JSON.stringify(value) ?? String(value),
          }))} />
        </section>
      )}

      {markers.length > 0 && (
        <section className="overflow-hidden border border-app-muted/30 bg-white">
          <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Asset location map</h2>
          <SpatialMapEngine context="property-detail" mode="view" initialCenter={markers[0].position} initialZoom={14} markers={markers} height="420px" />
        </section>
      )}
    </div>
  );
}
