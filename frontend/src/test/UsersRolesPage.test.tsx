import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminUser } from '../api/adminUsers';
import { adminUsersApi } from '../api/adminUsers';
import type { PaginatedResponse } from '../api/pagination';
import UsersRolesPage from '../E-service/land_administration/Admin/UsersRolesPage';

vi.mock('../api/adminUsers', () => ({
  adminUsersApi: { list: vi.fn() },
}));

function response(page: number, user: AdminUser): PaginatedResponse<AdminUser> {
  return {
    data: [user],
    meta: {
      current_page: page,
      per_page: 20,
      total: 2,
      last_page: 2,
      from: page,
      to: page,
    },
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <UsersRolesPage />
    </QueryClientProvider>,
  );
}

describe('UsersRolesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user identity and role data as a read-only directory', async () => {
    vi.mocked(adminUsersApi.list).mockResolvedValue(response(1, {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.test',
      roles: ['superadmin'],
    }));

    renderPage();

    expect(await screen.findByText('Admin User')).toBeInTheDocument();
    expect(screen.getByText('admin@example.test')).toBeInTheDocument();
    expect(screen.getByText('superadmin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create|edit|delete/i })).not.toBeInTheDocument();
  });

  it('requests the next paginated page', async () => {
    vi.mocked(adminUsersApi.list)
      .mockResolvedValueOnce(response(1, {
        id: 1,
        name: 'First User',
        email: 'first@example.test',
        roles: [],
      }))
      .mockResolvedValueOnce(response(2, {
        id: 2,
        name: 'Second User',
        email: 'second@example.test',
        roles: ['officer'],
      }));

    renderPage();

    expect(await screen.findByText('First User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('Second User')).toBeInTheDocument();
    expect(adminUsersApi.list).toHaveBeenLastCalledWith({ page: 2, per_page: 20 });
  });
});
