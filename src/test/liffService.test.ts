import { describe, expect, it } from 'vitest';
import { createDefaultCardData } from '../constants/defaults';
import { generateFlexMessage } from '../lib/flex';
import { LiffGreetingService } from '../lib/liff/service';
import { createMockLiffAdapter } from './mockLiffAdapter';

describe('LiffGreetingService (with isolated Mock LIFF SDK)', () => {
  const sampleMessage = generateFlexMessage(createDefaultCardData(), {
    publicOrigin: 'https://newyear2027.pages.dev',
  });

  it('operates in Preview Mode when VITE_LIFF_ID is not configured', async () => {
    const adapter = createMockLiffAdapter();
    const service = new LiffGreetingService({ liffId: '', adapter });

    const status = await service.initialize();
    expect(status.mode).toBe('preview');
    expect(status.state).toBe('preview-mode');
    expect(adapter.init).not.toHaveBeenCalled();

    const outcome = await service.shareGreetingCard(sampleMessage);
    expect(outcome.status).toBe('preview-mode');
    expect(adapter.shareTargetPicker).not.toHaveBeenCalled();
  });

  it('handles LIFF initialization failure cleanly without crashing', async () => {
    const adapter = createMockLiffAdapter({
      initError: { code: 'INIT_FAILED', message: 'Invalid LIFF ID' },
    });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    const status = await service.initialize();
    expect(status.state).toBe('error');
    expect(status.errorMessage).toContain('VITE_LIFF_ID');
  });

  it('triggers LINE Login when user is not logged in', async () => {
    const adapter = createMockLiffAdapter({ isLoggedIn: false });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    const status = await service.initialize();
    expect(status.state).toBe('needs-login');

    const outcome = await service.shareGreetingCard(sampleMessage);
    expect(outcome.status).toBe('login-redirect');
    expect(adapter.login).toHaveBeenCalledTimes(1);
    expect(adapter.shareTargetPicker).not.toHaveBeenCalled();
  });

  it('reports unavailable when Share Target Picker is disabled or unsupported', async () => {
    const adapter = createMockLiffAdapter({ shareTargetPickerAvailable: false });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    await service.initialize();
    const outcome = await service.shareGreetingCard(sampleMessage);

    expect(outcome.status).toBe('unavailable');
    expect(adapter.shareTargetPicker).not.toHaveBeenCalled();
  });

  it('returns "sent" ONLY when shareTargetPicker resolves with { status: "success" }', async () => {
    const adapter = createMockLiffAdapter({ shareResult: { status: 'success' } });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    const status = await service.initialize();
    expect(status.state).toBe('ready');
    expect(status.profile?.displayName).toBe('ผู้ทดสอบ LINE');

    const outcome = await service.shareGreetingCard(sampleMessage);
    expect(outcome.status).toBe('sent');
    expect(adapter.shareTargetPicker).toHaveBeenCalledWith([sampleMessage], { isMultiple: true });
  });

  it('returns "cancelled" (never "sent") when user closes Share Target Picker (undefined)', async () => {
    const adapter = createMockLiffAdapter({ shareResult: undefined });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    await service.initialize();
    const outcome = await service.shareGreetingCard(sampleMessage);

    expect(outcome.status).toBe('cancelled');
  });

  it('handles network or SDK errors during shareTargetPicker gracefully', async () => {
    const adapter = createMockLiffAdapter({
      shareError: new Error('Network request failed'),
    });
    const service = new LiffGreetingService({ liffId: '2000000000-test', adapter });

    await service.initialize();
    const outcome = await service.shareGreetingCard(sampleMessage);

    expect(outcome.status).toBe('error');
    if (outcome.status === 'error') {
      expect(outcome.message).toContain('เครือข่าย');
    }
  });
});
