import type { AxiosError } from 'axios';

/**
 * Pull a human-readable error message out of an axios error / DRF response.
 *
 * DRF returns errors in any of these shapes:
 *   { detail: "string" }                 // single error
 *   { non_field_errors: ["string"] }     // form-level validation
 *   { field_name: ["string", ...] }      // field validation
 *   "string"                             // raw text
 *
 * We walk through these in priority order and return the first message we
 * find. Falls back to the supplied default (or a generic Bengali message) if
 * nothing useful is in the response.
 */
export function extractApiError(err: unknown, fallback = 'একটি সমস্যা হয়েছে'): string {
  const axiosErr = err as AxiosError<unknown> | undefined;
  const data = axiosErr?.response?.data;

  if (!data) {
    if (axiosErr?.message?.includes('Network')) return 'নেটওয়ার্ক সমস্যা';
    return fallback;
  }
  if (typeof data === 'string') return data;
  if (typeof data !== 'object') return fallback;

  const obj = data as Record<string, unknown>;

  // 1. detail (single error)
  if (typeof obj.detail === 'string' && obj.detail) return obj.detail;

  // 2. non_field_errors
  const nfe = obj.non_field_errors;
  if (Array.isArray(nfe) && typeof nfe[0] === 'string') return nfe[0];

  // 3. first field error (skip 'detail' and 'non_field_errors' since handled)
  for (const key of Object.keys(obj)) {
    if (key === 'detail' || key === 'non_field_errors') continue;
    const value = obj[key];
    if (Array.isArray(value) && value.length && typeof value[0] === 'string') {
      return value[0];
    }
    if (typeof value === 'string' && value) return value;
  }

  return fallback;
}
