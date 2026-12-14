import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ApplicationDetail from '../pages/Applications/ApplicationDetail';

// ─── Mock hooks ───────────────────────────────────────────────────────────────

vi.mock('../hooks/useApplications', () => ({
  useApplicationDetail:  vi.fn(),
  useReuploadDocument:   vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useUploadStepDocument: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

import { useApplicationDetail } from '../hooks/useApplications';

// ─── Mock data ────────────────────────────────────────────────────────────────

const makeStep = (id: number, title: string, statusValue: string, statusLabel: string, completedAt?: string) => ({
  id,
  status:       { value: statusValue, label: statusLabel },
  service_step: {
    id:                 id,
    title,
    instructions:       null,
    step_type:          'submission',
    step_order:         id,
    is_optional:        false,
    required_documents: [],
  },
  documents:    [],
  completed_at: completedAt ?? null,
  created_at:   '2024-05-20T10:00:00Z',
});

const mockApplication = {
  id:           1,
  reference_no: 'GS-20240520-001',
  status:       { value: 'in_progress', label: 'In Progress' },
  is_terminal:  false,
  is_citizen_actionable: false,
  is_overdue:   false,
  progress:     { completed: 1, total: 3, percent: 33 },
  service:      { id: 1, name: 'Trade License Renewal', slug: 'trade-license', fee: null, description: null, days_max: 14 },
  submitted_at: '2024-05-20T10:00:00Z',
  due_at:       '2024-06-03T10:00:00Z',
  decided_at:   null,
  rejection_reason: null,
  field_values: [],
  steps: [
    makeStep(1, 'Document Submission', 'completed', 'Completed', '2024-05-21T10:00:00Z'),
    makeStep(2, 'Office Review',       'in_progress', 'In Progress'),
    makeStep(3, 'Final Approval',      'pending', 'Pending'),
  ],
  status_logs: [
    {
      id:         1,
      old_status: null,
      new_status: { value: 'submitted', label: 'Submitted' },
      actor_name: 'System',
      note:       null,
      created_at: '2024-05-20T10:00:00Z',
    },
  ],
  notes: [
    {
      id:                   1,
      note:                 'Your documents have been verified.',
      is_visible_to_citizen: true,
      created_by:           { id: 1, name: 'Officer Smith' },
      created_at:           '2024-05-22T10:00:00Z',
      updated_at:           '2024-05-22T10:00:00Z',
    },
  ],
  created_at: '2024-05-20T10:00:00Z',
  updated_at: '2024-05-20T10:00:00Z',
};

const mockAwaitingCitizenApp = {
  ...mockApplication,
  status: { value: 'awaiting_citizen', label: 'Awaiting Citizen' },
  is_citizen_actionable: true,
  steps: [
    makeStep(1, 'Document Submission', 'completed', 'Completed', '2024-05-21T10:00:00Z'),
    {
      ...makeStep(2, 'Office Review', 'awaiting_citizen', 'Awaiting Citizen'),
      service_step: {
        id:                 2,
        title:              'Office Review',
        instructions:       null,
        step_type:          'submission',
        step_order:         2,
        is_optional:        false,
        required_documents: [
          {
            document_id: 1,
            name: 'ID Document',
            is_required: true,
            allowed_file_types: ['pdf'],
            max_file_size_kb: 1024,
          }
        ],
      },
      documents: [
        {
          id:               1,
          application_step_id: 2,
          document:         { id: 1, name: 'ID Document', code: 'ID' },
          original_filename: 'id.pdf',
          mime_type:        'application/pdf',
          file_size_bytes:  1024,
          temporary_url:    null,
          review_status:    { value: 'requires_reupload', label: 'Re-upload Required' },
          rejection_reason: 'Document was blurry',
          reviewed_at:      null,
          created_at:       '2024-05-20T10:00:00Z',
          updated_at:       '2024-05-20T10:00:00Z',
        },
      ],
    },
    makeStep(3, 'Final Approval', 'pending', 'Pending'),
  ],
};

function renderDetail(id = '1') {
  return render(
    <MemoryRouter initialEntries={[`/dashboard/applications/${id}`]}>
      <Routes>
        <Route path="/dashboard/applications/:id" element={<ApplicationDetail />} />
      </Routes>
    </MemoryRouter>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('ApplicationDetail', () => {
  beforeEach(() => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      mockApplication,
      isLoading: false,
      error:     null,
    } as any);
  });

  it('renders header with reference number and service name', () => {
    renderDetail();
    expect(screen.getAllByText('GS-20240520-001').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Trade License Renewal').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Reference No.')).toBeInTheDocument();
  });

  it('renders all steps in the approval progress accordion', () => {
    renderDetail();
    expect(screen.getAllByText('Document Submission').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Office Review').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Final Approval').length).toBeGreaterThanOrEqual(1);
  });

  it('renders communications sidebar with visible officer notes', () => {
    renderDetail();
    expect(screen.getByText('Communications')).toBeInTheDocument();
    expect(screen.getByText('Your documents have been verified.')).toBeInTheDocument();
    expect(screen.getByText('Officer Smith')).toBeInTheDocument();
  });

  it('renders "No messages from the department yet." when no visible notes', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      { ...mockApplication, notes: [] },
      isLoading: false,
      error:     null,
    } as any);

    renderDetail();
    expect(screen.getByText('No messages from the department yet.')).toBeInTheDocument();
  });

  it('renders Status History timeline', () => {
    renderDetail();
    expect(screen.getByText(/Status History/)).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
  });

  it('renders Application Progress sidebar', () => {
    renderDetail();
    expect(screen.getByText('Application Progress')).toBeInTheDocument();
  });

  it('renders "Action Required" banner when status is awaiting_citizen', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      mockAwaitingCitizenApp,
      isLoading: false,
      error:     null,
    } as any);

    renderDetail();
    expect(screen.getByText('Action Required')).toBeInTheDocument();
  });

  it('shows rejection reason for requires_reupload document', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      mockAwaitingCitizenApp,
      isLoading: false,
      error:     null,
    } as any);

    renderDetail();
    expect(screen.getByText('Document was blurry')).toBeInTheDocument();
  });

  it('renders AccessDenied component on 403 error', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      undefined,
      isLoading: false,
      error:     { response: { status: 403 } },
    } as any);

    renderDetail();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/You don't have permission/)).toBeInTheDocument();
    expect(screen.getByText('Back to My Applications')).toBeInTheDocument();
  });

  it('renders generic error state on non-403 error', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      undefined,
      isLoading: false,
      error:     { response: { status: 500 } },
    } as any);

    renderDetail();
    expect(screen.getByText('Application not found')).toBeInTheDocument();
  });

  it('renders loading skeleton when isLoading is true', () => {
    vi.mocked(useApplicationDetail).mockReturnValue({
      data:      undefined,
      isLoading: true,
      error:     null,
    } as any);

    const { container } = renderDetail();
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
