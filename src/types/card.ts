export type YearFormat = '2027' | '2570' | '๒๕๗๐';

export type BubbleSizeOption = 'giga' | 'mega';

export type ThemeId =
  | 'royal-ivory-arch-animated'
  | 'royal-ivory-arch-salute'
  | 'royal-thai-crimson-salute'
  | 'royal-thai-navy-salute'
  | 'formal-navy-salute'
  | 'formal-crimson-standing'
  | 'formal-ivory-salute'
  | 'formal-emerald-hero'
  | 'theme-police'
  | 'theme-golfer'
  | 'theme-adventurer'
  | 'seamless-colorful'
  | 'seamless-luxury'
  | 'portrait-smart-casual'
  | 'portrait-split-smart'
  | 'portrait-navy-gold'
  | 'portrait-royal-thai'
  | 'midnight-navy-gold'
  | 'black-gold'
  | 'ivory-gold'
  | 'emerald-gold'
  | 'thai-elegant'
  | 'modern-celebration';

export type ImageMode = 'theme' | 'custom' | 'none';

export type GreetingCategoryId =
  | 'senior-executive'
  | 'respected-elder'
  | 'close-elder'
  | 'retired-elder'
  | 'colleague'
  | 'friend-acquaintance'
  | 'concise'
  | 'formal'
  | 'warm-sincere';

export interface GreetingTemplate {
  id: string;
  category: GreetingCategoryId;
  title: string;
  recommendedSalutation: string;
  recommendedClosing: string;
  /** Uses {{YEAR}} placeholder so the chosen year format is seamlessly applied */
  body: string;
}

export interface GreetingCategory {
  id: GreetingCategoryId;
  label: string;
  shortLabel: string;
}

export interface GreetingCardData {
  recipientName: string;
  salutation: string;
  cardTitle: string;
  message: string;
  closingText: string;
  senderName: string;
  senderTitle: string;
  imageMode: ImageMode;
  customImageUrl: string;
  showRecipient: boolean;
  showSender: boolean;
  themeId: ThemeId;
  bubbleSize: BubbleSizeOption;
  yearFormat: YearFormat;
  showActionButton: boolean;
  actionButtonLabel: string;
  actionButtonUrl: string;
}

export interface SavedCardRecord {
  id: string;
  label: string;
  card: GreetingCardData;
  isFavorite: boolean;
  updatedAt: string;
  sentCount: number;
}

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}
