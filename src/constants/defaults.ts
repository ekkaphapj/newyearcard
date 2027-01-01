import type { GreetingCardData, YearFormat } from '../types/card';

/**
 * Reusable yearly configuration — change these values when adapting the app for future years.
 */
export const EVENT_CONFIG = {
  ceYear: '2027',
  beYearArabic: '2570',
  beYearThai: '๒๕๗๐',
  appTitle: 'สวัสดีปีใหม่ ๒๕๗๐',
  appSubtitle: 'New Year 2027 LINE Flex Greeting Card',
} as const;

export const YEAR_OPTIONS: { value: YearFormat; label: string; caption: string }[] = [
  { value: '๒๕๗๐', label: '๒๕๗๐', caption: 'เลขไทย (พ.ศ.)' },
  { value: '2570', label: '2570', caption: 'เลขอารบิก (พ.ศ.)' },
  { value: '2027', label: '2027', caption: 'ค.ศ. สากล' },
];

export const SALUTATION_PRESETS: readonly string[] = [
  'กราบเรียน',
  'เรียน',
  'แด่',
  'ขอกราบอาราธนา',
  'ด้วยความเคารพแด่',
  'ถึง',
  'สวัสดี',
];

export const CLOSING_PRESETS: readonly string[] = [
  'ด้วยความเคารพและปรารถนาดี',
  'ด้วยความเคารพอย่างสูง',
  'ด้วยความรักและเคารพอย่างสูง',
  'ด้วยความปรารถนาดีอย่างยิ่ง',
  'ขอแสดงความนับถือและปรารถนาดี',
  'ด้วยความระลึกถึงและปรารถนาดี',
];

export const DEFAULT_SENDER_NAME = 'พ.ต.ท.ดร.เอกภาพ จุลโนนยาง (เอก)';
export const DEFAULT_CLOSING_TEXT = 'ด้วยความเคารพและปรารถนาดี';

export const DEFAULT_GREETING_MESSAGE =
  'เนื่องในวารดิถีขึ้นปีใหม่ ๒๕๗๐ ขออำนาจคุณพระศรีรัตนตรัยและสิ่งศักดิ์สิทธิ์ทั้งหลาย โปรดดลบันดาลให้ท่านและครอบครัวประสบแต่ความสุข มีสุขภาพแข็งแรง และสมปรารถนาในสิ่งอันพึงประสงค์ทุกประการ';

export function formatYearPrefix(yearFormat: YearFormat): string {
  return yearFormat === '2027' ? `ค.ศ. ${yearFormat}` : `พ.ศ. ${yearFormat}`;
}

export function formatYearTag(yearFormat: YearFormat): string {
  return yearFormat === '2027' ? 'HAPPY NEW YEAR 2027' : `สวัสดีปีใหม่ ${yearFormat}`;
}

export const RECIPIENT_PLACEHOLDER = '{{ชื่อผู้รับ}}';

export function replaceYearTokens(text: string, nextYear: YearFormat): string {
  return text
    .replaceAll('{{YEAR}}', nextYear)
    .replace(/๒๕๗๐|2570|2027/g, nextYear);
}

export function replaceRecipientToken(text: string, recipientName: string): string {
  const cleanName = recipientName.trim();
  const replacement = cleanName || 'ท่าน';
  return text
    .replaceAll(RECIPIENT_PLACEHOLDER, replacement)
    .replaceAll('{{RECIPIENT}}', replacement);
}

export function createDefaultCardData(): GreetingCardData {
  return {
    recipientName: '',
    salutation: 'กราบเรียน',
    cardTitle: 'สวัสดีปีใหม่ ๒๕๗๐',
    message: DEFAULT_GREETING_MESSAGE,
    closingText: DEFAULT_CLOSING_TEXT,
    senderName: DEFAULT_SENDER_NAME,
    senderTitle: '',
    imageMode: 'theme',
    customImageUrl: '',
    showRecipient: true,
    showSender: true,
    themeId: 'royal-ivory-arch-animated',
    bubbleSize: 'giga',
    yearFormat: '๒๕๗๐',
    showActionButton: false,
    actionButtonLabel: 'สร้างการ์ดส่งต่อ',
    actionButtonUrl: '',
  };
}
