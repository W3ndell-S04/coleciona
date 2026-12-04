export const DEFAULT_FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1608889825205-eebdb9fc5806?w=800&q=80';

/**
 * Validates that an untrusted URL string uses strictly the http: or https: protocol.
 * Blocks javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function isSafeHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  // Reject ASCII control characters (tabs, newlines, null bytes) that can bypass naive prefix checks
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Returns a sanitized http(s) URL string, or the provided fallback if invalid/unsafe.
 */
export function sanitizeHttpUrl(value: unknown, fallback: string = ''): string {
  if (!isSafeHttpUrl(value)) {
    return fallback;
  }
  return new URL((value as string).trim()).toString();
}

/**
 * Escapes HTML special characters for safe inclusion in HTML documents/tables.
 */
export function escapeHtml(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;');
}
