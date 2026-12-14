import { HttpErrorResponse } from '@angular/common/http';

/** The backend (FastAPI) puts its message in `detail`: a string, or a list for invalid input. */
export function apiError(err: unknown, fallback: string): string {
  const detail = err instanceof HttpErrorResponse ? err.error?.detail : null;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') {
    const field = detail[0].loc?.at(-1);
    return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
  }
  return fallback;
}
