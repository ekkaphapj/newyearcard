import liff from '@line/liff';
import type { FlexMessage } from '../flex/types';
import type { LiffSdkAdapter } from './types';

/**
 * Official `@line/liff` production adapter.
 * Never persists LINE access tokens or credentials to localStorage.
 */
export const productionLiffAdapter: LiffSdkAdapter = {
  init: (config) => liff.init(config),
  isLoggedIn: () => liff.isLoggedIn(),
  login: (config) => liff.login(config),
  isInClient: () => liff.isInClient(),
  isApiAvailable: (apiName) => liff.isApiAvailable(apiName),
  getProfile: async () => {
    const profile = await liff.getProfile();
    return {
      displayName: profile.displayName,
      pictureUrl: profile.pictureUrl,
    };
  },
  shareTargetPicker: (messages: FlexMessage[], options?: { isMultiple?: boolean }) =>
    // Cast aligns our strict FlexMessage with @line/liff's Messaging API union type
    liff.shareTargetPicker(
      messages as Parameters<typeof liff.shareTargetPicker>[0],
      options,
    ),
};
