const MAX_URL_LENGTH = 2000;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Sanitizes single-line user input (names, titles, salutations, button labels).
 * Removes ASCII control characters and normalizes internal newlines into spaces.
 */
export function sanitizeSingleLine(input: string, maxLength = 160): string {
  return input
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes multi-line Thai greeting text while preserving intentional paragraph breaks.
 */
export function sanitizeMultiline(input: string, maxLength = 1200): string {
  return input
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  reason?: string;
}

/**
 * Validates that a URL is a strict, publicly usable HTTPS URL for LINE Flex Messages.
 * Explicitly blocks Base64 data URIs, Blob URLs, JavaScript URLs, and insecure HTTP URLs.
 */
export function validateHttpsUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: '', reason: 'ยังไม่ได้ระบุ URL' };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('data:')) {
    return {
      valid: false,
      normalizedUrl: '',
      reason: 'LINE Flex Message ไม่อนุญาตให้ใช้รูปภาพแบบ Base64 (data:)',
    };
  }
  if (lower.startsWith('blob:')) {
    return {
      valid: false,
      normalizedUrl: '',
      reason: 'LINE Flex Message ไม่อนุญาตให้ใช้ Blob URL',
    };
  }
  if (lower.startsWith('javascript:')) {
    return {
      valid: false,
      normalizedUrl: '',
      reason: 'URL ไม่ปลอดภัย',
    };
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      valid: false,
      normalizedUrl: '',
      reason: `URL ยาวเกินกำหนด (${MAX_URL_LENGTH} ตัวอักษร)`,
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'LINE Flex Message รองรับเฉพาะลิงก์ HTTPS เท่านั้น',
      };
    }
    if (!parsed.hostname || parsed.hostname.includes(' ')) {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'รูปแบบโดเมนของ URL ไม่ถูกต้อง',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      reason: 'รูปแบบ URL ไม่ถูกต้อง กรุณาระบุขึ้นต้นด้วย https://',
    };
  }
}

/**
 * Checks whether a hostname is a local/loopback host unreachable from LINE servers.
 */
export function isLocalhostUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname.endsWith('.local')
    );
  } catch {
    return false;
  }
}

/**
 * Resolves a theme's relative artwork path (`/assets/cards/...`) to an absolute URL.
 * Prefers explicit `publicOrigin` (e.g. `VITE_PUBLIC_ORIGIN`), then browser `window.location.origin`.
 * If running on local HTTP dev, returns an `https://` fallback preview origin for JSON validity
 * while callers can separately display the local asset path in the browser UI.
 */
export function resolveThemeAssetUrl(
  assetPath: string,
  options?: { publicOrigin?: string; forPreview?: boolean },
): { url: string; isProductionHttps: boolean } {
  const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;

  if (options?.forPreview) {
    return { url: cleanPath, isProductionHttps: true };
  }

  const configuredOrigin = options?.publicOrigin?.trim().replace(/\/+$/, '');
  if (configuredOrigin) {
    const check = validateHttpsUrl(`${configuredOrigin}${cleanPath}`);
    if (check.valid && !isLocalhostUrl(check.normalizedUrl)) {
      return { url: check.normalizedUrl, isProductionHttps: true };
    }
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    const currentOrigin = window.location.origin.replace(/\/+$/, '');
    const check = validateHttpsUrl(`${currentOrigin}${cleanPath}`);
    if (check.valid && !isLocalhostUrl(check.normalizedUrl)) {
      return { url: check.normalizedUrl, isProductionHttps: true };
    }
  }

  // Fallback HTTPS placeholder origin during localhost development so generated JSON stays structurally valid;
  // validator flags this with an advisory warning until deployed to Cloudflare Pages HTTPS.
  return {
    url: `https://example.pages.dev${cleanPath}`,
    isProductionHttps: false,
  };
}
