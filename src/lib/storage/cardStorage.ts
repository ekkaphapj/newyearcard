import { createDefaultCardData } from '../../constants/defaults';
import type { GreetingCardData, SavedCardRecord } from '../../types/card';

export const STORAGE_KEYS = {
  draft: 'ny2027_flex_card_draft_v10',
  savedCards: 'ny2027_flex_saved_cards_v1',
} as const;

const VALID_THEMES = new Set([
  'royal-ivory-arch-animated',
  'royal-ivory-arch-salute',
  'royal-thai-crimson-salute',
  'royal-thai-navy-salute',
  'formal-navy-salute',
  'formal-crimson-standing',
  'formal-ivory-salute',
  'formal-emerald-hero',
  'theme-police',
  'theme-golfer',
  'theme-adventurer',
  'seamless-colorful',
  'seamless-luxury',
  'portrait-smart-casual',
  'portrait-split-smart',
  'portrait-navy-gold',
  'portrait-royal-thai',
  'midnight-navy-gold',
  'black-gold',
  'ivory-gold',
  'emerald-gold',
  'thai-elegant',
  'modern-celebration',
]);

const VALID_BUBBLE_SIZES = new Set(['giga', 'mega']);

const VALID_YEAR_FORMATS = new Set(['2027', '2570', '๒๕๗๐']);
const VALID_IMAGE_MODES = new Set(['theme', 'custom', 'none']);

function normalizeStoredCard(raw: unknown): GreetingCardData {
  const defaults = createDefaultCardData();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  return {
    recipientName: typeof obj.recipientName === 'string' ? obj.recipientName : defaults.recipientName,
    salutation: typeof obj.salutation === 'string' ? obj.salutation : defaults.salutation,
    cardTitle: typeof obj.cardTitle === 'string' ? obj.cardTitle : defaults.cardTitle,
    message: typeof obj.message === 'string' ? obj.message : defaults.message,
    closingText: typeof obj.closingText === 'string' ? obj.closingText : defaults.closingText,
    senderName: typeof obj.senderName === 'string' ? obj.senderName : defaults.senderName,
    senderTitle: typeof obj.senderTitle === 'string' ? obj.senderTitle : defaults.senderTitle,
    imageMode:
      typeof obj.imageMode === 'string' && VALID_IMAGE_MODES.has(obj.imageMode)
        ? (obj.imageMode as GreetingCardData['imageMode'])
        : defaults.imageMode,
    customImageUrl:
      typeof obj.customImageUrl === 'string' ? obj.customImageUrl : defaults.customImageUrl,
    showRecipient:
      typeof obj.showRecipient === 'boolean' ? obj.showRecipient : defaults.showRecipient,
    showSender: typeof obj.showSender === 'boolean' ? obj.showSender : defaults.showSender,
    themeId:
      typeof obj.themeId === 'string' && VALID_THEMES.has(obj.themeId)
        ? (obj.themeId as GreetingCardData['themeId'])
        : defaults.themeId,
    bubbleSize:
      typeof obj.bubbleSize === 'string' && VALID_BUBBLE_SIZES.has(obj.bubbleSize)
        ? (obj.bubbleSize as GreetingCardData['bubbleSize'])
        : defaults.bubbleSize,
    yearFormat:
      typeof obj.yearFormat === 'string' && VALID_YEAR_FORMATS.has(obj.yearFormat)
        ? (obj.yearFormat as GreetingCardData['yearFormat'])
        : defaults.yearFormat,
    showActionButton:
      typeof obj.showActionButton === 'boolean'
        ? obj.showActionButton
        : defaults.showActionButton,
    actionButtonLabel:
      typeof obj.actionButtonLabel === 'string'
        ? obj.actionButtonLabel
        : defaults.actionButtonLabel,
    actionButtonUrl:
      typeof obj.actionButtonUrl === 'string' ? obj.actionButtonUrl : defaults.actionButtonUrl,
  };
}

export function loadDraftCard(storage: Storage | null = getBrowserStorage()): GreetingCardData {
  if (!storage) return createDefaultCardData();
  try {
    const raw = storage.getItem(STORAGE_KEYS.draft);
    if (!raw) return createDefaultCardData();
    return normalizeStoredCard(JSON.parse(raw));
  } catch {
    return createDefaultCardData();
  }
}

export function saveDraftCard(
  card: GreetingCardData,
  storage: Storage | null = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEYS.draft, JSON.stringify(card));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedCards(storage: Storage | null = getBrowserStorage()): SavedCardRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.savedCards);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : createCardRecordId(),
        label: typeof item.label === 'string' && item.label.trim() ? item.label : 'การ์ดอวยพรปีใหม่',
        card: normalizeStoredCard(item.card),
        isFavorite: Boolean(item.isFavorite),
        updatedAt:
          typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        sentCount: typeof item.sentCount === 'number' && item.sentCount >= 0 ? item.sentCount : 0,
      }));
  } catch {
    return [];
  }
}

export function saveSavedCards(
  records: SavedCardRecord[],
  storage: Storage | null = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEYS.savedCards, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export function createCardRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
