import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Enterprise, EnterpriseDocument } from '../api/enterprises';
import { enterpriseApi } from '../api/enterprises';
import EnterpriseVerificationPage from '../E-service/land_administration/Admin/EnterpriseVerificationPage';

vi.mock('../api/enterprises', () => ({
  enterpriseApi: {
    verificationQueue: vi.fn(),
    reviewDocument: vi.fn(),
    decide: vi.fn(),
  },
}));

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <EnterpriseVerificationPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('EnterpriseVerificationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows the reviewer to accept a rejected current document from the queue', async () => {
    const document: EnterpriseDocument = {
      id: 2,
      document_type: 'registration_certificate',
      original_name: 'registration.pdf',
      mime_type: 'application/pdf',
      size_bytes: 100,
      status: 'rejected',
      review_remarks: 'Please verify this file.',
      created_at: '2026-01-01T00:00:00Z',
    };
    const enterprise: Enterprise = {
      id: 1,
      public_id: 'enterprise-public-id',
      enterprise_number: 'ENT-001',
      name: 'Example Enterprise',
      trade_name: null,
      registration_number: 'REG-001',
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
      jurisdiction_public_id: 'jurisdiction-public-id',
      jurisdiction: { id: 1, public_id: 'jurisdiction-public-id', name: 'Example Jurisdiction' },
      specific_address: null,
      latitude: null,
      longitude: null,
      status: 'pending_verification',
      registered_by: null,
      submitted_at: '2026-01-01T00:00:00Z',
      verified_at: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      representatives: [],
      documents: [document],
    };

    vi.mocked(enterpriseApi.verificationQueue).mockResolvedValue({
      data: [enterprise],
      meta: { current_page: 1, per_page: 20, total: 1, last_page: 1, from: 1, to: 1 },
    });
    vi.mocked(enterpriseApi.reviewDocument).mockResolvedValue(document);

    renderPage();

    expect(await screen.findByText(/registration certificate · rejected · current/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));

    await waitFor(() => {
      expect(enterpriseApi.reviewDocument).toHaveBeenCalledWith(1, 2, 'accepted');
    });
  });
});
