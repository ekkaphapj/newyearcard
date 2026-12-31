import { describe, expect, it } from 'vitest';
import { createDefaultCardData, DEFAULT_SENDER_NAME } from '../constants/defaults';
import {
  createCardRecordId,
  loadDraftCard,
  loadSavedCards,
  saveDraftCard,
  saveSavedCards,
  STORAGE_KEYS,
} from '../lib/storage/cardStorage';
import type { SavedCardRecord } from '../types/card';

describe('LocalStorage Card Persistence', () => {
  it('saves and reloads draft card accurately', () => {
    const customDraft = {
      ...createDefaultCardData(),
      recipientName: 'อาจารย์สมศรี',
      themeId: 'thai-elegant' as const,
      yearFormat: '2570' as const,
    };

    expect(saveDraftCard(customDraft)).toBe(true);
    const loaded = loadDraftCard();

    expect(loaded.recipientName).toBe('อาจารย์สมศรี');
    expect(loaded.themeId).toBe('thai-elegant');
    expect(loaded.yearFormat).toBe('2570');
    expect(loaded.senderName).toBe(DEFAULT_SENDER_NAME);
  });

  it('recovers gracefully from corrupted LocalStorage data without throwing', () => {
    window.localStorage.setItem(STORAGE_KEYS.draft, '{not-valid-json');
    window.localStorage.setItem(STORAGE_KEYS.savedCards, 'corrupted');

    const draft = loadDraftCard();
    const saved = loadSavedCards();

    expect(draft.senderName).toBe(DEFAULT_SENDER_NAME);
    expect(saved).toEqual([]);
  });

  it('persists multiple recipient cards and favorites without storing any LINE tokens', () => {
    const records: SavedCardRecord[] = [
      {
        id: createCardRecordId(),
        label: 'ท่าน ผบก.',
        card: { ...createDefaultCardData(), recipientName: 'พล.ต.ต.วิชัย', themeId: 'midnight-navy-gold' },
        isFavorite: true,
        updatedAt: '2026-12-31T10:00:00.000Z',
        sentCount: 1,
      },
      {
        id: createCardRecordId(),
        label: 'อาจารย์ที่เคารพ',
        card: { ...createDefaultCardData(), recipientName: 'ศ.ดร.มานะ', themeId: 'ivory-gold' },
        isFavorite: false,
        updatedAt: '2026-12-31T11:00:00.000Z',
        sentCount: 0,
      },
    ];

    expect(saveSavedCards(records)).toBe(true);
    const loaded = loadSavedCards();
    expect(loaded).toHaveLength(2);
    expect(loaded[0].isFavorite).toBe(true);
    expect(loaded[1].card.themeId).toBe('ivory-gold');

    // Security check: confirm no LINE access token keys exist in LocalStorage
    const allKeys = Object.keys(window.localStorage);
    expect(allKeys.some((k) => k.toLowerCase().includes('token'))).toBe(false);
  });
});
