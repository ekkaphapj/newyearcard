import type { FlexMessage } from '../flex/types';

export type LiffConnectionState =
  | 'preview-mode'
  | 'initializing'
  | 'ready'
  | 'needs-login'
  | 'error';

export interface LiffUserProfile {
  displayName: string;
  pictureUrl?: string;
}

export interface LiffStatusSnapshot {
  mode: 'liff' | 'preview';
  state: LiffConnectionState;
  isInClient: boolean;
  isLoggedIn: boolean;
  canShareTargetPicker: boolean;
  profile: LiffUserProfile | null;
  errorMessage: string | null;
}

export type ShareCardOutcome =
  | { status: 'sent' }
  | { status: 'cancelled' }
  | { status: 'login-redirect' }
  | { status: 'preview-mode'; message: string }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string; code?: string };

/**
 * Minimal typed surface of `@line/liff` used by the application.
 * Decouples production LIFF SDK from test mocks cleanly.
 */
export interface LiffSdkAdapter {
  init(config: { liffId: string }): Promise<void>;
  isLoggedIn(): boolean;
  login(config?: { redirectUri?: string }): void;
  isInClient(): boolean;
  isApiAvailable(apiName: string): boolean;
  getProfile(): Promise<{ displayName: string; pictureUrl?: string }>;
  shareTargetPicker(
    messages: FlexMessage[],
    options?: { isMultiple?: boolean },
  ): Promise<{ status: 'success' } | void>;
}
