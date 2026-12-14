import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Enterprise, EnterpriseDocument, EnterpriseRepresentative } from '../api/enterprises';
import { enterpriseApi } from '../api/enterprises';
import type { Jurisdiction } from '../api/jurisdictions';
import EnterpriseRegistrationPage from '../E-service/land_administration/Admin/EnterpriseRegistrationPage';

const mocks = vi.hoisted(() => ({ useEnterprise: vi.fn() }));

vi.mock('../api/enterprises', () => ({
  enterpriseApi: {
    jurisdictions: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    addRepresentative: vi.fn(),
    updateRepresentative: vi.fn(),
    uploadDocument: vi.fn(),
  },
}));

vi.mock('../hooks/useEnterprises', () => ({
  useEnterprise: mocks.useEnterprise,
  useEnterprisePermissions: () => ({ data: { register: true } }),
}));

function renderPage(initialEntry = '/la/dashboard/enterprises/new') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/la/dashboard/enterprises/new" element={<EnterpriseRegistrationPage />} />
          <Route path="/la/dashboard/enterprises/registry/:id/edit" element={<EnterpriseRegistrationPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('EnterpriseRegistrationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useEnterprise.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
  });

  it('saves an initial representative and selected supporting documents with the enterprise draft', async () => {
    const jurisdiction: Jurisdiction = {
      id: 1,
      public_id: 'jurisdiction-1',
      name: 'Example Region',
      type: 'region',
      code: 'ER',
      level: 1,
      parent_id: null,
      full_path: 'Example Region',
      full_path_code: 'ER',
      latitude: null,
      longitude: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const savedEnterprise: Enterprise = {
      id: 42,
      public_id: 'enterprise-42',
      enterprise_number: 'ENT-042',
      name: 'Example Enterprise',
      trade_name: null,
      registration_number: null,
      enterprise_type: null,
      business_category: null,
      industry: null,
      description: null,
      business_activities: null,
      established_at: null,
      registration_date: null,
      legal_entity_type: null,
      business_license_number: null,
      tax_identification_number: null,
      registration_authority: null,
      legal_status: null,
      official_email: null,
      phone_number: null,
      alternative_phone: null,
      website: null,
      jurisdiction_public_id: 'jurisdiction-1',
      jurisdiction: null,
      specific_address: null,
      latitude: null,
      longitude: null,
      status: 'draft',
      registered_by: null,
      submitted_at: null,
      verified_at: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const savedRepresentative: EnterpriseRepresentative = {
      id: 10,
      person_id: null,
      name: 'Authorized Contact',
      representative_type: 'authorized_representative',
      position: null,
      email: null,
      phone: null,
      ownership_share: null,
      is_primary: true,
      is_active: true,
    };
    const savedDocument: EnterpriseDocument = {
      id: 20,
      document_type: 'registration_certificate',
      original_name: 'registration.pdf',
      mime_type: 'application/pdf',
      size_bytes: 10,
      status: 'pending',
      review_remarks: null,
      created_at: '2026-01-01T00:00:00Z',
    };

    vi.mocked(enterpriseApi.jurisdictions).mockResolvedValue([jurisdiction]);
    vi.mocked(enterpriseApi.create).mockResolvedValue(savedEnterprise);
    vi.mocked(enterpriseApi.addRepresentative).mockResolvedValue(savedRepresentative);
    vi.mocked(enterpriseApi.uploadDocument).mockResolvedValue(savedDocument);

    renderPage();

    fireEvent.change(await screen.findByLabelText(/Enterprise name/), { target: { value: 'Example Enterprise' } });
    fireEvent.change(screen.getByLabelText(/Jurisdiction/), { target: { value: 'jurisdiction-1' } });
    fireEvent.change(screen.getByLabelText(/Business category/), { target: { value: 'Solar and Distribution' } });
    fireEvent.change(screen.getByLabelText(/Industry/), { target: { value: 'Renewable Energy Services' } });
    fireEvent.change(screen.getByLabelText(/Representative name/), { target: { value: 'Authorized Contact' } });
    fireEvent.change(screen.getByLabelText(/Representative role/), { target: { value: 'regional-signatory' } });
    const file = new File(['synthetic test document'], 'registration.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText(/Business registration certificate/), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Save enterprise draft' }));

    await waitFor(() => {
      expect(enterpriseApi.create).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Example Enterprise',
        jurisdiction_public_id: 'jurisdiction-1',
        business_category: 'Solar and Distribution',
        industry: 'Renewable Energy Services',
      }));
      expect(enterpriseApi.addRepresentative).toHaveBeenCalledWith(42, expect.objectContaining({
        name: 'Authorized Contact',
        representative_type: 'regional-signatory',
        is_primary: true,
      }));
      expect(enterpriseApi.uploadDocument).toHaveBeenCalledWith(42, 'registration_certificate', file);
    });
  });

  it('loads optional enterprise, representative, and document fields when editing', async () => {
    const jurisdiction: Jurisdiction = {
      id: 1,
      public_id: 'jurisdiction-1',
      name: 'Example Region',
      type: 'region',
      code: 'ER',
      level: 1,
      parent_id: null,
      full_path: 'Example Region',
      full_path_code: 'ER',
      latitude: null,
      longitude: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const alternateJurisdiction: Jurisdiction = {
      ...jurisdiction,
      id: 2,
      public_id: 'jurisdiction-2',
      name: 'Another Example Region',
      code: 'AER',
      full_path: 'Another Example Region',
      full_path_code: 'AER',
    };
    const representative: EnterpriseRepresentative = {
      id: 10,
      person_id: null,
      name: 'Existing Signatory',
      representative_type: 'regional-signatory',
      position: 'Director',
      email: 'signatory@example.test',
      phone: '+251900000000',
      ownership_share: '25.50',
      is_primary: true,
      is_active: true,
    };
    const document: EnterpriseDocument = {
      id: 20,
      document_type: 'registration_certificate',
      original_name: 'registration.pdf',
      mime_type: 'application/pdf',
      size_bytes: 10,
      status: 'accepted',
      review_remarks: null,
      created_at: '2026-01-01T00:00:00Z',
    };
    const enterprise: Enterprise = {
      id: 42,
      public_id: 'enterprise-42',
      enterprise_number: 'ENT-042',
      name: 'Existing Enterprise',
      trade_name: 'Example Trading',
      registration_number: 'REG-8402',
      enterprise_type: 'Cooperative',
      business_category: 'Renewable energy',
      industry: 'Solar distribution',
      description: 'Optional detail already stored.',
      business_activities: 'Panel installation and maintenance.',
      established_at: '2018-03-12',
      registration_date: '2018-04-02',
      legal_entity_type: 'Cooperative',
      business_license_number: 'BL-9182',
      tax_identification_number: 'TIN-2807',
      registration_authority: 'Regional Commerce Office',
      legal_status: 'active',
      official_email: 'office@example.test',
      phone_number: '+251911111111',
      alternative_phone: '+251922222222',
      website: 'https://example.test',
      jurisdiction_public_id: 'jurisdiction-1',
      jurisdiction: null,
      specific_address: 'Building 12, Example Region',
      latitude: '9.145',
      longitude: '40.489',
      status: 'draft',
      registered_by: null,
      submitted_at: null,
      verified_at: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      representatives: [representative],
      documents: [document],
      permissions: { edit: true, manage_representatives: true, manage_documents: true },
    };
    vi.mocked(enterpriseApi.jurisdictions).mockResolvedValue([jurisdiction, alternateJurisdiction]);
    vi.mocked(enterpriseApi.update).mockResolvedValue(enterprise);
    vi.mocked(enterpriseApi.updateRepresentative).mockResolvedValue(representative);
    vi.mocked(enterpriseApi.uploadDocument).mockResolvedValue(document);
    mocks.useEnterprise.mockReturnValue({
      data: enterprise,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderPage('/la/dashboard/enterprises/registry/42/edit');

    expect(await screen.findByDisplayValue('Existing Enterprise')).toBeInTheDocument();
    expect(screen.getByLabelText(/Trade name/)).toHaveValue('Example Trading');
    expect(screen.getByLabelText(/Registration number/)).toHaveValue('REG-8402');
    expect(screen.getByLabelText(/Date established/)).toHaveValue('2018-03-12');
    expect(screen.getByLabelText(/Representative role/)).toHaveValue('regional-signatory');
    expect(screen.getByText(/Current: registration\.pdf \(accepted\)/)).toBeInTheDocument();
    expect(screen.getAllByText('Required before approval')).toHaveLength(3);

    fireEvent.change(screen.getByLabelText(/Business license number/), { target: { value: '' } });
    expect(screen.getAllByText('Required before approval')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText(/Tax Identification Number/), { target: { value: '' } });
    expect(screen.getAllByText('Required before approval')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText(/Business license number/), { target: { value: 'BL-9182' } });
    fireEvent.change(screen.getByLabelText(/Tax Identification Number/), { target: { value: 'TIN-2807' } });
    expect(screen.getAllByText('Required before approval')).toHaveLength(3);

    fireEvent.change(screen.getByLabelText(/Jurisdiction/), { target: { value: 'jurisdiction-2' } });
    expect(screen.getByLabelText(/Jurisdiction/)).toHaveValue('jurisdiction-2');
    fireEvent.change(screen.getByLabelText(/Business category/), { target: { value: 'Solar manufacturing' } });
    fireEvent.change(screen.getByLabelText(/Representative role/), { target: { value: 'national-signatory' } });
    const updatedDocument = new File(['replacement document'], 'registration-new.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText(/Business registration certificate/), { target: { files: [updatedDocument] } });
    expect(screen.getByText(/Business registration certificate: pending review after upload/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(enterpriseApi.update).toHaveBeenCalledWith(42, expect.objectContaining({
        trade_name: 'Example Trading',
        jurisdiction_public_id: 'jurisdiction-2',
        business_category: 'Solar manufacturing',
        business_license_number: 'BL-9182',
        latitude: '9.145',
        longitude: '40.489',
      }));
      expect(enterpriseApi.updateRepresentative).toHaveBeenCalledWith(42, 10, expect.objectContaining({
        name: 'Existing Signatory',
        representative_type: 'national-signatory',
      }));
      expect(enterpriseApi.uploadDocument).toHaveBeenCalledWith(42, 'registration_certificate', updatedDocument);
    });
  });
});
