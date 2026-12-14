/**
 * Shared pagination types used across all paginated API responses.
 * Backend returns: { status, message, data: T[], meta: PaginationMeta }
 */

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number;
  to: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface PaginationParams {
  page?: number;
  per_page?: number;
}

export const PER_PAGE_OPTIONS = [5, 10, 15, 25, 50] as const;
export type PerPageOption = typeof PER_PAGE_OPTIONS[number];

export const DEFAULT_PER_PAGE: PerPageOption = 15;
