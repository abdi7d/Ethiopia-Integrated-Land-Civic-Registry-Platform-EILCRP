import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ApplicationStatusBadge } from '../components/ApplicationStatusBadge';

describe('ApplicationStatusBadge', () => {
  const statuses = [
    { value: 'draft',            label: 'Draft' },
    { value: 'submitted',        label: 'Submitted' },
    { value: 'in_progress',      label: 'In Progress' },
    { value: 'awaiting_citizen', label: 'Awaiting Citizen' },
    { value: 'under_review',     label: 'Under Review' },
    { value: 'approved',         label: 'Approved' },
    { value: 'rejected',         label: 'Rejected' },
    { value: 'cancelled',        label: 'Cancelled' },
    { value: 'closed',           label: 'Closed' },
  ];

  statuses.forEach(({ value, label }) => {
    it(`renders correct label for status=${value}`, () => {
      render(<ApplicationStatusBadge status={value} label={label} />);
      expect(screen.getByText(label)).toBeInTheDocument();
    });

    it(`has aria-label for status=${value}`, () => {
      render(<ApplicationStatusBadge status={value} label={label} />);
      const badge = screen.getByRole('status');
      expect(badge).toHaveAttribute('aria-label');
      expect(badge.getAttribute('aria-label')).toContain('Status:');
    });
  });

  it('renders with role=status for accessibility', () => {
    render(<ApplicationStatusBadge status="submitted" label="Submitted" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('uses status value as display text when label is not provided', () => {
    render(<ApplicationStatusBadge status="in_progress" />);
    expect(screen.getByText('in progress')).toBeInTheDocument();
  });

  it('applies pulsing animation class for awaiting_citizen', () => {
    const { container } = render(
      <ApplicationStatusBadge status="awaiting_citizen" label="Awaiting Citizen" />
    );
    const dot = container.querySelector('.animate-pulse');
    expect(dot).toBeInTheDocument();
  });
});
