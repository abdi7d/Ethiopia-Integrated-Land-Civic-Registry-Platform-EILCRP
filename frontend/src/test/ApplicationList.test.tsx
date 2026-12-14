import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ApplicationList from '../pages/Applications/ApplicationList';

// ─── Mock hooks ───────────────────────────────────────────────────────────────

vi.mock('../hooks/useApplications', () => ({
  useApplicationList: vi.fn(),
}));

vi.mock('../components/ui/Pagination', () => ({
  Pagination: ({ currentPage, total }: { currentPage: number; total: number }) => (
    <div data-testid="pagination">Page {currentPage} of {total}</div>
  ),
}));

import { useApplicationList } from '../hooks/useApplications';

const mockApp = {
  id:           1,
  reference_no: 'GS-20240520-001',
  status:       { value: 'in_progress', label: 'In Progress' },
  is_terminal:  false,
  is_citizen_actionable: false,
  is_overdue:   false,
  progress:     { completed: 3, total: 5, percent: 60 },
  service:      { id: 1, name: 'Trade License Renewal', slug: 'trade-license' },
  submitted_at: '2024-05-20T10:00:00Z',
  due_at:       null,
  created_at:   '2024-05-20T10:00:00Z',
  updated_at:   '2024-05-20T10:00:00Z',
};

const mockMeta = {
  current_page: 1,
  last_page:    1,
  total:        1,
  per_page:     15,
  from:         1,
  to:           1,
};

function renderList() {
  return render(
    <MemoryRouter>
      <ApplicationList />
    </MemoryRouter>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('ApplicationList', () => {
  beforeEach(() => {
    vi.mocked(useApplicationList).mockReturnValue({
      data:       { data: [mockApp], meta: mockMeta },
      isLoading:  false,
      isFetching: false,
    } as any);
  });

  it('renders page title and subtitle', () => {
    renderList();
    expect(screen.getByText('My Applications')).toBeInTheDocument();
    expect(screen.getByText(/Track and manage/)).toBeInTheDocument();
  });

  it('renders status filter tabs', () => {
    renderList();
    expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Submitted' })).toBeInTheDocument();
    // "In Progress" appears in both the tab and the status badge — use role to be specific
    expect(screen.getByRole('tab', { name: 'In Progress' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Approved' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Rejected' })).toBeInTheDocument();
  });

  it('clicking a status tab calls useApplicationList with that status', () => {
    renderList();

    // Click "Submitted" tab
    fireEvent.click(screen.getByRole('tab', { name: 'Submitted' }));

    // The hook should have been called with status=submitted
    expect(vi.mocked(useApplicationList)).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'submitted' })
    );
  });

  it('clicking "All" tab calls useApplicationList with no status filter', () => {
    renderList();

    // First click Submitted to set a filter
    fireEvent.click(screen.getByRole('tab', { name: 'Submitted' }));
    // Then click All to clear it
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));

    expect(vi.mocked(useApplicationList)).toHaveBeenCalledWith(
      expect.objectContaining({ status: undefined })
    );
  });

  it('renders application rows with service name and reference number', () => {
    renderList();
    // Content appears in both desktop table and mobile card list
    expect(screen.getAllByText('Trade License Renewal').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('GS-20240520-001').length).toBeGreaterThanOrEqual(1);
  });

  it('renders progress bar with correct Step X/Y and percentage', () => {
    renderList();
    // Progress bar label appears in both desktop and mobile — use getAllByText
    expect(screen.getAllByText(/Step 3\/5/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/60%/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders "View Details" action button', () => {
    renderList();
    // Desktop table shows "View Details", mobile shows "View" — check desktop label
    expect(screen.getAllByText(/View Details?/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders skeleton rows during loading', () => {
    vi.mocked(useApplicationList).mockReturnValue({
      data:       undefined,
      isLoading:  true,
      isFetching: true,
    } as any);

    const { container } = renderList();
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders skeleton rows during re-fetch (isFetching)', () => {
    vi.mocked(useApplicationList).mockReturnValue({
      data:       { data: [mockApp], meta: mockMeta },
      isLoading:  false,
      isFetching: true,
    } as any);

    const { container } = renderList();
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders empty state when no applications match filters', () => {
    vi.mocked(useApplicationList).mockReturnValue({
      data:       { data: [], meta: { ...mockMeta, total: 0, from: 0, to: 0 } },
      isLoading:  false,
      isFetching: false,
    } as any);

    renderList();
    // Desktop shows 'No applications yet', mobile shows 'No applications yet'
    expect(screen.getAllByText(/No applications yet/).length).toBeGreaterThanOrEqual(1);
    // Desktop CTA link text is 'Browse Services', mobile is 'Browse Services →'
    expect(screen.getAllByText(/Browse Services/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders "No applications match your filters" when filters are active and no results', () => {
    vi.mocked(useApplicationList).mockReturnValue({
      data:       { data: [], meta: { ...mockMeta, total: 0, from: 0, to: 0 } },
      isLoading:  false,
      isFetching: false,
    } as any);

    renderList();

    // Click a filter tab to activate a filter
    fireEvent.click(screen.getByRole('tab', { name: 'Submitted' }));

    expect(screen.getByText('No applications match your filters')).toBeInTheDocument();
    expect(screen.getAllByText('Clear filters')[0]).toBeInTheDocument();
  });

  it('renders date range filter inputs', () => {
    renderList();
    expect(screen.getByLabelText('From')).toBeInTheDocument();
    expect(screen.getByLabelText('To')).toBeInTheDocument();
  });
});
