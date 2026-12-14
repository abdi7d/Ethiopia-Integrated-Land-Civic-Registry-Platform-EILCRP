import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Apply from '../pages/Applications/Apply';

// ─── Mock hooks ───────────────────────────────────────────────────────────────

vi.mock('../hooks/useApplications', () => ({
  useApplyForm:          vi.fn(),
  useSubmitApplication:  vi.fn(),
}));

vi.mock('../components/DynamicField', () => ({
  DynamicField: ({ field, onChange }: any) => (
    <div>
      <label htmlFor={field.field_key}>{field.label}</label>
      <input
        id={field.field_key}
        aria-label={field.label}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid="false"
      />
    </div>
  ),
}));

import { useApplyForm, useSubmitApplication } from '../hooks/useApplications';

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockFormData = {
  service: {
    id:          1,
    name:        'Trade License Renewal',
    slug:        'trade-license',
    fee:         '250',
    description: 'Renew your trade license',
    days_max:    14,
  },
  intake_fields: [
    {
      id:                 1,
      field_key:          'full_name',
      label:              'Full Name',
      field_type:         'text' as const,
      placeholder:        'Enter your full name',
      help_text:          null,
      is_required:        true,
      sort_order:         1,
      options:            null,
      allowed_file_types: null,
      max_file_size_kb:   null,
    },
  ],
  step_1_documents: [
    {
      document_id:        1,
      name:               'Identity Document',
      code:               'ID',
      help_text:          null,
      is_required:        true,
      allowed_file_types: ['pdf', 'jpg'],
      max_file_size_kb:   2048,
    },
  ],
};

function renderApply(slug = 'trade-license') {
  return render(
    <MemoryRouter initialEntries={[`/e-services/${slug}/apply`]}>
      <Routes>
        <Route path="/e-services/:slug/apply" element={<Apply />} />
      </Routes>
    </MemoryRouter>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Apply page enhancements', () => {
  beforeEach(() => {
    vi.mocked(useApplyForm).mockReturnValue({
      data:      mockFormData,
      isLoading: false,
      error:     null,
    } as any);

    vi.mocked(useSubmitApplication).mockReturnValue({
      mutate:    vi.fn(),
      isPending: false,
    } as any);
  });

  it('renders service summary card with service name and fee', () => {
    renderApply();
    // Service name appears in both the summary card and the breadcrumb
    expect(screen.getAllByText('Trade License Renewal').length).toBeGreaterThanOrEqual(1);
    // Fee displayed somewhere on the page
    expect(screen.getAllByText(/250.*ETB|ETB.*250/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders step indicator with both sections', () => {
    renderApply();
    expect(screen.getAllByText('Your Information').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Required Documents').length).toBeGreaterThanOrEqual(1);
  });

  it('renders form completion indicator', () => {
    renderApply();
    // "X of Y required fields completed"
    expect(screen.getByText(/required fields completed/)).toBeInTheDocument();
  });

  it('renders Required Documents checklist sidebar on desktop', () => {
    renderApply();
    // The sidebar shows document names with required/optional badges
    // There may be multiple instances (form section + sidebar)
    const identityDocs = screen.getAllByText('Identity Document');
    expect(identityDocs.length).toBeGreaterThanOrEqual(1);
  });

  it('submit button is enabled when not submitting', () => {
    renderApply();
    const submitBtn = screen.getByRole('button', { name: /Submit Application/i });
    expect(submitBtn).not.toBeDisabled();
  });

  it('submit button is disabled while submitting', () => {
    vi.mocked(useSubmitApplication).mockReturnValue({
      mutate:    vi.fn(),
      isPending: true,
    } as any);

    renderApply();
    const submitBtn = screen.getByRole('button', { name: /Submitting/i });
    expect(submitBtn).toBeDisabled();
  });

  it('shows client-side error for invalid file type', async () => {
    renderApply();

    // Find the file input for the document
    const fileInput = screen.getByLabelText(/Identity Document/i, { selector: 'input[type="file"]' });

    // Create a file with disallowed extension
    const invalidFile = new File(['content'], 'document.exe', { type: 'application/octet-stream' });
    Object.defineProperty(fileInput, 'files', { value: [invalidFile] });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText(/Invalid file type/i)).toBeInTheDocument();
    });
  });

  it('renders loading skeleton when form data is loading', () => {
    vi.mocked(useApplyForm).mockReturnValue({
      data:      undefined,
      isLoading: true,
      error:     null,
    } as any);

    const { container } = renderApply();
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders error state when form data fails to load', () => {
    vi.mocked(useApplyForm).mockReturnValue({
      data:      undefined,
      isLoading: false,
      error:     new Error('Failed to load'),
    } as any);

    renderApply();
    expect(screen.getByText(/Unable to load application form/i)).toBeInTheDocument();
  });

  it('renders intake fields section', () => {
    renderApply();
    expect(screen.getAllByText('Your Information').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
  });

  it('renders required documents section', () => {
    renderApply();
    expect(screen.getAllByText('Required Documents').length).toBeGreaterThanOrEqual(1);
  });
});
