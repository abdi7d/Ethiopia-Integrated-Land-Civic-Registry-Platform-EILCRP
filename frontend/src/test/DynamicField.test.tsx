import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DynamicField } from '../components/DynamicField';
import type { IntakeField } from '../api/applications';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeField(overrides: Partial<IntakeField> = {}): IntakeField {
  return {
    id: 1,
    field_key: 'test_field',
    label: 'Test Field',
    field_type: 'text',
    placeholder: null,
    help_text: null,
    is_required: false,
    sort_order: 1,
    options: null,
    allowed_file_types: null,
    max_file_size_kb: null,
    ...overrides,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('DynamicField', () => {
  it('renders a text input for field_type=text', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'text' })}
        value=""
        onChange={vi.fn()}
      />
    );
    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
  });

  it('renders a textarea for field_type=textarea', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'textarea' })}
        value=""
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole('textbox').tagName).toBe('TEXTAREA');
  });

  it('renders a number input for field_type=number', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'number' })}
        value=""
        onChange={vi.fn()}
      />
    );
    const input = screen.getByRole('spinbutton');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'number');
  });

  it('renders a date input for field_type=date', () => {
    const { container } = render(
      <DynamicField
        field={makeField({ field_type: 'date' })}
        value=""
        onChange={vi.fn()}
      />
    );
    const input = container.querySelector('input[type="date"]');
    expect(input).toBeInTheDocument();
  });

  it('renders a select for field_type=select', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'select', options: ['Option A', 'Option B'] })}
        value=""
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByText('Option A')).toBeInTheDocument();
    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('renders a checkbox for field_type=checkbox', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'checkbox' })}
        value={false}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('renders a file input for field_type=file', () => {
    const { container } = render(
      <DynamicField
        field={makeField({ field_type: 'file', allowed_file_types: ['pdf', 'doc'] })}
        value={null}
        onChange={vi.fn()}
      />
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
  });

  it('renders a file input for field_type=image', () => {
    const { container } = render(
      <DynamicField
        field={makeField({ field_type: 'image' })}
        value={null}
        onChange={vi.fn()}
      />
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('accept', 'image/*');
  });

  it('renders a file input with camera capture for field_type=photo', () => {
    const { container } = render(
      <DynamicField
        field={makeField({ field_type: 'photo' })}
        value={null}
        onChange={vi.fn()}
      />
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('capture', 'environment');
  });

  it('shows error message when error prop is provided', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'text' })}
        value=""
        onChange={vi.fn()}
        error="This field is required"
      />
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/This field is required/)).toBeInTheDocument();
  });

  it('file input has correct accept attribute from allowed_file_types', () => {
    const { container } = render(
      <DynamicField
        field={makeField({ field_type: 'file', allowed_file_types: ['pdf', 'jpg', 'png'] })}
        value={null}
        onChange={vi.fn()}
      />
    );
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute('accept', '.pdf,.jpg,.png');
  });

  it('renders label with htmlFor matching input id', () => {
    render(
      <DynamicField
        field={makeField({ field_key: 'my_field', label: 'My Label', field_type: 'text' })}
        value=""
        onChange={vi.fn()}
      />
    );
    const label = screen.getByText('My Label');
    expect(label.tagName).toBe('LABEL');
    expect(label).toHaveAttribute('for', 'field-my_field');
  });

  it('shows required indicator when is_required is true', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'text', is_required: true })}
        value=""
        onChange={vi.fn()}
      />
    );
    // Required indicator is a span with aria-label="required"
    expect(screen.getByLabelText('required')).toBeInTheDocument();
  });

  it('shows help text when provided', () => {
    render(
      <DynamicField
        field={makeField({ field_type: 'text', help_text: 'Enter your full legal name' })}
        value=""
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Enter your full legal name')).toBeInTheDocument();
  });
});
