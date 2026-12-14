import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import UserDashboard from '../pages/UserDashboard/index';

// ─── Mock hooks ───────────────────────────────────────────────────────────────

vi.mock('../hooks/useApplications', () => ({
  useDashboardSummary: vi.fn(),
  useApplicationList:  vi.fn(),
}));

vi.mock('../hooks/public/usePublicServices', () => ({
  usePublicServices: vi.fn(),
}));

vi.mock('../hooks/public/usePublicAuth', () => ({
  useGetMe: vi.fn(),
}));

import { useDashboardSummary, useApplicationList } from '../hooks/useApplications';
import { usePublicServices } from '../hooks/public/usePublicServices';
import { useGetMe } from '../hooks/public/usePublicAuth';

const mockSummary = {
  active_count:          3,
  pending_actions_count: 1,
  approved_today_count:  0,
};

const mockApplications = [
  {
    id:           1,
    reference_no: 'GS-20240520-001',
    status:       { value: 'in_progress', label: 'In Progress' },
    is_terminal:  false,
    is_citizen_actionable: false,
    is_overdue:   false,
    progress:     { completed: 2, total: 5, percent: 40 },
    service:      { id: 1, name: 'Trade License Renewal', slug: 'trade-license' },
    submitted_at: '2024-05-20T10:00:00Z',
    due_at:       null,
    created_at:   '2024-05-20T10:00:00Z',
    updated_at:   '2024-05-20T10:00:00Z',
  },
];

function renderDashboard() {
  return render(
    <MemoryRouter>
      <UserDashboard />
    </MemoryRouter>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('UserDashboard', () => {
  beforeEach(() => {
    vi.mocked(usePublicServices).mockReturnValue({
      data: { data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 3, from: 0, to: 0 } },
      isLoading: false,
    } as any);
    vi.mocked(useGetMe).mockReturnValue({
      data: { user: { name: 'Gelan Test Citizen' } },
      isLoading: false,
    } as any);
  });

  it('renders stat cards with correct counts from summary data', () => {
    vi.mocked(useDashboardSummary).mockReturnValue({
      data: mockSummary,
      isLoading: false,
    } as any);
    vi.mocked(useApplicationList).mockReturnValue({
      data: { data: mockApplications, meta: { current_page: 1, last_page: 1, total: 1, per_page: 15, from: 1, to: 1 } },
      isLoading: false,
    } as any);

    renderDashboard();

    // Stat cards show correct counts
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1); // active_count
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1); // pending_actions_count
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(1); // approved_today_count

    // Stat card labels — use getAllByText since "Active Applications" appears in both stat card and table header
    expect(screen.getAllByText('Active Applications').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Pending Actions').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Approved Today').length).toBeGreaterThanOrEqual(1);
  });

  it('renders Active Applications table with application rows', () => {
    vi.mocked(useDashboardSummary).mockReturnValue({
      data: mockSummary,
      isLoading: false,
    } as any);
    vi.mocked(useApplicationList).mockReturnValue({
      data: { data: mockApplications, meta: { current_page: 1, last_page: 1, total: 1, per_page: 15, from: 1, to: 1 } },
      isLoading: false,
    } as any);

    renderDashboard();

    // Application row data — may appear in both desktop table and mobile card list
    expect(screen.getAllByText('GS-20240520-001').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Trade License Renewal').length).toBeGreaterThanOrEqual(1);

    // View link
    expect(screen.getAllByText('View').length).toBeGreaterThanOrEqual(1);
  });

  it('renders empty state with CTA when no active applications', () => {
    vi.mocked(useDashboardSummary).mockReturnValue({
      data: { active_count: 0, pending_actions_count: 0, approved_today_count: 0 },
      isLoading: false,
    } as any);
    vi.mocked(useApplicationList).mockReturnValue({
      data: { data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 15, from: 0, to: 0 } },
      isLoading: false,
    } as any);

    renderDashboard();

    // Empty state message — may appear in both desktop and mobile views
    expect(screen.getAllByText('No active applications').length).toBeGreaterThanOrEqual(1);
    // CTA link to services
    expect(screen.getAllByText('Browse Services →').length).toBeGreaterThanOrEqual(1);
  });

  it('renders skeleton loading state when summary is loading', () => {
    vi.mocked(useDashboardSummary).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);
    vi.mocked(useApplicationList).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    const { container } = renderDashboard();

    // Skeleton elements should be present
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders page title and subtitle', () => {
    vi.mocked(useDashboardSummary).mockReturnValue({
      data: mockSummary,
      isLoading: false,
    } as any);
    vi.mocked(useApplicationList).mockReturnValue({
      data: { data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 15, from: 0, to: 0 } },
      isLoading: false,
    } as any);

    renderDashboard();

    // Use getByRole('heading') to target the h1 greeting, not the 'Gelan Sub-City' location badge
    expect(screen.getByRole('heading', { name: /Gelan/i })).toBeInTheDocument();
    expect(screen.getByText(/Manage your civic applications/)).toBeInTheDocument();
  });
});
