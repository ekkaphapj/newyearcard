import type { FlexMessage } from '../flex/types';
import { validateFlexMessage } from '../flex/validator';
import { productionLiffAdapter } from './client';
import type { LiffSdkAdapter, LiffStatusSnapshot, ShareCardOutcome } from './types';

export interface LiffServiceConfig {
  liffId?: string;
  adapter?: LiffSdkAdapter;
}

function extractErrorDetails(error: unknown): { code?: string; message: string } {
  if (error && typeof error === 'object') {
    const record = error as { code?: unknown; message?: unknown };
    const code = typeof record.code === 'string' ? record.code : undefined;
    const rawMessage = typeof record.message === 'string' ? record.message : '';

    if (code === 'INIT_FAILED') {
      return {
        code,
        message: 'ไม่สามารถเชื่อมต่อ LINE LIFF ได้ กรุณาตรวจสอบ VITE_LIFF_ID และ Endpoint URL',
      };
    }
    if (code === 'FORBIDDEN' || code === 'UNAUTHORIZED') {
      return {
        code,
        message:
          'ยังไม่ได้เปิดสิทธิ์ Share Target Picker ใน LINE Developers Console หรือยังไม่ได้เข้าสู่ระบบ LINE',
      };
    }
    if (code === 'INVALID_ARGUMENT') {
      return {
        code,
        message:
          'รูปแบบข้อมูล Flex Message ไม่ผ่านเงื่อนไขของ LINE (ตรวจสอบ URL รูปภาพ HTTPS และความยาวข้อความ)',
      };
    }
    if (rawMessage.toLowerCase().includes('network') || rawMessage.toLowerCase().includes('fetch')) {
      return {
        code,
        message: 'เกิดปัญหาการเชื่อมต่อเครือข่าย กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง',
      };
    }
    if (rawMessage) {
      return { code, message: rawMessage };
    }
  }
  return { message: 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุในการเชื่อมต่อ LINE' };
}

export class LiffGreetingService {
  private readonly liffId: string;
  private readonly adapter: LiffSdkAdapter;
  private initialized = false;

  constructor(config: LiffServiceConfig = {}) {
    this.liffId = (config.liffId ?? '').trim();
    this.adapter = config.adapter ?? productionLiffAdapter;
  }

  public isPreviewMode(): boolean {
    return this.liffId.length === 0;
  }

  public async initialize(): Promise<LiffStatusSnapshot> {
    if (this.isPreviewMode()) {
      return {
        mode: 'preview',
        state: 'preview-mode',
        isInClient: false,
        isLoggedIn: false,
        canShareTargetPicker: false,
        profile: null,
        errorMessage: null,
      };
    }

    try {
      if (!this.initialized) {
        await this.adapter.init({ liffId: this.liffId });
        this.initialized = true;
      }

      const isLoggedIn = this.adapter.isLoggedIn();
      const isInClient = this.adapter.isInClient();
      const canShareTargetPicker = this.adapter.isApiAvailable('shareTargetPicker');

      let profile: { displayName: string; pictureUrl?: string } | null = null;
      if (isLoggedIn) {
        try {
          profile = await this.adapter.getProfile();
        } catch {
          // Profile scope is optional; failure should not block Share Target Picker
          profile = null;
        }
      }

      return {
        mode: 'liff',
        state: isLoggedIn ? 'ready' : 'needs-login',
        isInClient,
        isLoggedIn,
        canShareTargetPicker,
        profile,
        errorMessage: null,
      };
    } catch (error) {
      const details = extractErrorDetails(error);
      return {
        mode: 'liff',
        state: 'error',
        isInClient: false,
        isLoggedIn: false,
        canShareTargetPicker: false,
        profile: null,
        errorMessage: details.message,
      };
    }
  }

  public triggerLogin(): void {
    if (this.isPreviewMode()) return;
    this.adapter.login();
  }

  /**
   * Sends a validated Flex Message via LINE Share Target Picker.
   * Never returns `sent` unless LINE SDK explicitly resolves with a truthy result object.
   */
  public async shareGreetingCard(message: FlexMessage): Promise<ShareCardOutcome> {
    if (this.isPreviewMode()) {
      return {
        status: 'preview-mode',
        message:
          'ขณะนี้อยู่ใน Preview Mode (ยังไม่ได้ตั้งค่า VITE_LIFF_ID) คุณสามารถ Copy หรือ Export Flex JSON เพื่อนำไปทดสอบต่อได้',
      };
    }

    const validation = validateFlexMessage(message);
    if (!validation.valid) {
      return {
        status: 'error',
        code: 'FLEX_VALIDATION_ERROR',
        message: validation.errors[0]?.message ?? 'ข้อมูล Flex Message ไม่ถูกต้องตามข้อกำหนด LINE',
      };
    }

    try {
      if (!this.initialized) {
        await this.adapter.init({ liffId: this.liffId });
        this.initialized = true;
      }

      if (!this.adapter.isLoggedIn()) {
        this.adapter.login();
        return { status: 'login-redirect' };
      }

      if (!this.adapter.isApiAvailable('shareTargetPicker')) {
        return {
          status: 'unavailable',
          message:
            'ไม่รองรับ Share Target Picker ในเบราว์เซอร์นี้ กรุณาเปิดผ่านแอป LINE เวอร์ชันล่าสุด และตรวจสอบว่าเปิดใช้งาน Share Target Picker ใน LINE Developers Console แล้ว',
        };
      }

      const result = await this.adapter.shareTargetPicker([message], {
        isMultiple: true,
      });

      // Per latest LINE LIFF SDK specification:
      // - Resolves to `{ status: "success" }` when user confirms sharing.
      // - Resolves to `undefined` when user closes/cancels the picker without sending.
      if (result && result.status === 'success') {
        return { status: 'sent' };
      }

      return { status: 'cancelled' };
    } catch (error) {
      const details = extractErrorDetails(error);
      return {
        status: 'error',
        code: details.code,
        message: details.message,
      };
    }
  }
}
