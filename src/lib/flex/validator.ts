import { isLocalhostUrl, validateHttpsUrl } from './sanitizer';
import type { FlexBox, FlexBubble, FlexComponent, FlexMessage } from './types';

export const LINE_FLEX_LIMITS = {
  /** Max size of a single Flex Bubble JSON payload in bytes (30 KB) */
  maxBubbleBytes: 30 * 1024,
  /** Safe universal max character count for altText across LINE API versions */
  maxAltTextLength: 400,
  /** Max nested box depth allowed by LINE Flex Message */
  maxBoxDepth: 20,
  /** Max button action label length */
  maxActionLabelLength: 40,
} as const;

export interface FlexValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export interface FlexValidationReport {
  valid: boolean;
  byteSize: number;
  maxBytes: number;
  altTextLength: number;
  maxBoxDepth: number;
  errors: FlexValidationIssue[];
  warnings: FlexValidationIssue[];
}

const DISALLOWED_CSS_HTML_KEYS = new Set([
  'className',
  'class',
  'styleName',
  'css',
  'html',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'boxShadow',
  'borderRadius',
  'display',
  'padding',
]);

function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
}

function inspectComponentTree(
  component: FlexComponent,
  depth: number,
  issues: FlexValidationIssue[],
): number {
  const keys = Object.keys(component);
  for (const key of keys) {
    if (DISALLOWED_CSS_HTML_KEYS.has(key)) {
      issues.push({
        severity: 'error',
        code: 'UNSUPPORTED_PROPERTY',
        message: `พบ property ที่ LINE Flex ไม่รองรับ: "${key}"`,
      });
    }
  }

  if (component.type === 'text') {
    if (!component.text || component.text.trim().length === 0) {
      issues.push({
        severity: 'error',
        code: 'EMPTY_TEXT',
        message: 'LINE Flex ไม่อนุญาตให้มี Text ที่เป็นค่าว่าง',
      });
    }
    return depth;
  }

  if (component.type === 'image') {
    const check = validateHttpsUrl(component.url);
    if (!check.valid) {
      issues.push({
        severity: 'error',
        code: 'INVALID_IMAGE_URL',
        message: check.reason ?? 'URL รูปภาพไม่ถูกต้องสำหรับ LINE Flex Message',
      });
    } else if (
      isLocalhostUrl(check.normalizedUrl) ||
      check.normalizedUrl.startsWith('https://example.pages.dev/')
    ) {
      issues.push({
        severity: 'warning',
        code: 'NON_PUBLIC_ASSET_ORIGIN',
        message:
          'URL รูปภาพกำลังใช้โดเมนตัวอย่าง/โลคอล เมื่อ Deploy ขึ้น Cloudflare Pages (HTTPS) ระบบจะใช้ URL จริงโดยอัตโนมัติ',
      });
    }
    return depth;
  }

  if (component.type === 'button') {
    if (component.action.label.length > LINE_FLEX_LIMITS.maxActionLabelLength) {
      issues.push({
        severity: 'error',
        code: 'BUTTON_LABEL_TOO_LONG',
        message: `ข้อความบนปุ่มยาวเกิน ${LINE_FLEX_LIMITS.maxActionLabelLength} ตัวอักษร`,
      });
    }
    const uriCheck = validateHttpsUrl(component.action.uri);
    if (!uriCheck.valid) {
      issues.push({
        severity: 'error',
        code: 'INVALID_ACTION_URI',
        message: uriCheck.reason ?? 'ลิงก์ของปุ่มต้องขึ้นต้นด้วย https://',
      });
    }
    return depth;
  }

  if (component.type === 'box') {
    const nextDepth = depth + 1;
    let deepest = nextDepth;
    for (const child of component.contents) {
      const childDepth = inspectComponentTree(child, nextDepth, issues);
      if (childDepth > deepest) deepest = childDepth;
    }
    return deepest;
  }

  return depth;
}

function inspectBubble(bubble: FlexBubble, issues: FlexValidationIssue[]): number {
  let maxDepth = 0;

  const boxes: (FlexBox | undefined)[] = [bubble.header, bubble.body, bubble.footer];
  for (const box of boxes) {
    if (box) {
      const d = inspectComponentTree(box, 0, issues);
      if (d > maxDepth) maxDepth = d;
    }
  }

  if (bubble.hero) {
    const d = inspectComponentTree(bubble.hero, 0, issues);
    if (d > maxDepth) maxDepth = d;
  }

  return maxDepth;
}

/**
 * Validates a generated Flex Message against LINE Messaging API limits and safety constraints.
 */
export function validateFlexMessage(message: FlexMessage): FlexValidationReport {
  const issues: FlexValidationIssue[] = [];

  if (message.type !== 'flex') {
    issues.push({
      severity: 'error',
      code: 'INVALID_MESSAGE_TYPE',
      message: 'Message type ต้องเป็น "flex"',
    });
  }

  const altTextLength = message.altText.length;
  if (altTextLength === 0) {
    issues.push({
      severity: 'error',
      code: 'MISSING_ALT_TEXT',
      message: 'ต้องระบุ altText สำหรับ LINE Flex Message',
    });
  } else if (altTextLength > LINE_FLEX_LIMITS.maxAltTextLength) {
    issues.push({
      severity: 'error',
      code: 'ALT_TEXT_TOO_LONG',
      message: `altText ยาวเกินกำหนด (${altTextLength}/${LINE_FLEX_LIMITS.maxAltTextLength} ตัวอักษร)`,
    });
  }

  const serializedBubble = JSON.stringify(message.contents);
  const byteSize = getUtf8ByteLength(serializedBubble);
  if (byteSize > LINE_FLEX_LIMITS.maxBubbleBytes) {
    issues.push({
      severity: 'error',
      code: 'BUBBLE_TOO_LARGE',
      message: `ขนาด Flex JSON เกินขีดจำกัด 30 KB (${(byteSize / 1024).toFixed(1)} KB)`,
    });
  }

  const maxBoxDepth = inspectBubble(message.contents, issues);
  if (maxBoxDepth > LINE_FLEX_LIMITS.maxBoxDepth) {
    issues.push({
      severity: 'error',
      code: 'MAX_DEPTH_EXCEEDED',
      message: `ระดับการซ้อน Box เกินขีดจำกัดของ LINE (${maxBoxDepth}/${LINE_FLEX_LIMITS.maxBoxDepth})`,
    });
  }

  const errors = issues.filter((item) => item.severity === 'error');
  const warnings = issues.filter((item) => item.severity === 'warning');

  return {
    valid: errors.length === 0,
    byteSize,
    maxBytes: LINE_FLEX_LIMITS.maxBubbleBytes,
    altTextLength,
    maxBoxDepth,
    errors,
    warnings,
  };
}
