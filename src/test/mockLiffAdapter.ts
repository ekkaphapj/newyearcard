import { vi } from 'vitest';
import type { LiffSdkAdapter } from '../lib/liff/types';

export interface MockLiffOptions {
  initError?: Error | { code: string; message: string };
  isLoggedIn?: boolean;
  isInClient?: boolean;
  shareTargetPickerAvailable?: boolean;
  profile?: { displayName: string; pictureUrl?: string } | null;
  shareResult?: { status: 'success' } | undefined;
  shareError?: Error | { code: string; message: string };
}

/**
 * Isolated Mock LIFF SDK Adapter strictly for automated tests.
 * Never imported by production bundles.
 */
export function createMockLiffAdapter(options: MockLiffOptions = {}) {
  const {
    initError,
    isLoggedIn = true,
    isInClient = true,
    shareTargetPickerAvailable = true,
    profile = { displayName: 'ผู้ทดสอบ LINE' },
    shareError,
  } = options;
  const shareResult =
    'shareResult' in options ? options.shareResult : { status: 'success' as const };

  const adapter: LiffSdkAdapter = {
    init: vi.fn(async () => {
      if (initError) throw initError;
    }),
    isLoggedIn: vi.fn(() => isLoggedIn),
    login: vi.fn(() => {}),
    isInClient: vi.fn(() => isInClient),
    isApiAvailable: vi.fn((apiName: string) =>
      apiName === 'shareTargetPicker' ? shareTargetPickerAvailable : false,
    ),
    getProfile: vi.fn(async () => {
      if (!profile) throw new Error('Profile unavailable');
      return profile;
    }),
    shareTargetPicker: vi.fn(async () => {
      if (shareError) throw shareError;
      return shareResult;
    }),
  };

  return adapter;
}
