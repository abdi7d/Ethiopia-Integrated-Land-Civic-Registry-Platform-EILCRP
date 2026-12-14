import type { FieldValues, UseFormSetError, Path } from 'react-hook-form';
import type { AxiosError } from 'axios';

/**
 * Maps Laravel validation errors (HTTP 422) to React Hook Form field errors.
 *
 * Usage in a mutation onError callback:
 *   onError: (error) => {
 *     handleApiErrors(error as AxiosError, setError);
 *     // Optionally also show a toast for non-field errors
 *   }
 *
 * The Laravel error response shape is:
 *   { success: false, message: "...", errors: { field: ["message1", ...] } }
 */
export function handleApiErrors<T extends FieldValues>(
  error: AxiosError<{ errors?: Record<string, string[]>; message?: string }>,
  setError: UseFormSetError<T>
): void {
  const errors = error.response?.data?.errors;
  if (!errors) return;

  Object.entries(errors).forEach(([field, messages]) => {
    if (messages.length > 0) {
      setError(field as Path<T>, {
        type:    'server',
        message: messages[0],
      });
    }
  });
}

/**
 * Extract a human-readable error message from an Axios error.
 * Falls back to a generic message if the response body has no message.
 */
export function getApiErrorMessage(
  error: AxiosError<{ message?: string }>,
  fallback = 'An unexpected error occurred. Please try again.'
): string {
  return error.response?.data?.message ?? fallback;
}
