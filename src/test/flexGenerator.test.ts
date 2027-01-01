import { describe, expect, it } from 'vitest';
import { createDefaultCardData, DEFAULT_CLOSING_TEXT, DEFAULT_SENDER_NAME } from '../constants/defaults';
import { GREETING_CATEGORIES, GREETING_TEMPLATES } from '../data/templates';
import {
  CARD_THEMES,
  generateFlexMessage,
  LINE_FLEX_LIMITS,
  validateFlexMessage,
  validateHttpsUrl,
} from '../lib/flex';
import type { FlexComponent } from '../lib/flex';
import type { GreetingCardData, YearFormat } from '../types/card';

function collectAllTextNodes(node: unknown, out: Array<{ text: string; wrap?: boolean }> = []) {
  if (!node || typeof node !== 'object') return out;
  const record = node as Record<string, unknown>;
  if (record.type === 'text' && typeof record.text === 'string') {
    out.push({ text: record.text, wrap: record.wrap as boolean | undefined });
  }
  if (Array.isArray(record.contents)) {
    for (const child of record.contents) {
      collectAllTextNodes(child, out);
    }
  }
  for (const key of ['header', 'hero', 'body', 'footer']) {
    if (record[key] && typeof record[key] === 'object') {
      collectAllTextNodes(record[key], out);
    }
  }
  return out;
}

describe('Greeting Templates & Defaults', () => {
  it('provides required default sender name and closing text', () => {
    const defaults = createDefaultCardData();
    expect(defaults.senderName).toBe(DEFAULT_SENDER_NAME);
    expect(defaults.senderName).toBe('พ.ต.ท.ดร.เอกภาพ จุลโนนยาง (เอก)');
    expect(defaults.closingText).toBe(DEFAULT_CLOSING_TEXT);
    expect(defaults.closingText).toBe('ด้วยความเคารพและปรารถนาดี');
  });

  it('includes at least 20 natural Thai templates covering all 9 required categories', () => {
    expect(GREETING_TEMPLATES.length).toBeGreaterThanOrEqual(20);
    for (const cat of GREETING_CATEGORIES) {
      const count = GREETING_TEMPLATES.filter((t) => t.category === cat.id).length;
      expect(count).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('LINE Flex Message Generator & Validator', () => {
  const prodOptions = { publicOrigin: 'https://newyear2027.pages.dev' };

  it('generates valid, structurally distinct Flex JSON for all 23 themes including Animated APNG Royal Ivory Arch card', () => {
    expect(CARD_THEMES).toHaveLength(23);

    const structuralFingerprints = new Set<string>();

    for (const theme of CARD_THEMES) {
      const card: GreetingCardData = {
        ...createDefaultCardData(),
        themeId: theme.id,
        recipientName: 'พล.ต.ท.สมชาย ใจดี',
        senderTitle: 'รองผู้บังคับการฯ',
        showActionButton: true,
        actionButtonLabel: 'ส่งต่อการ์ดอวยพร',
        actionButtonUrl: 'https://newyear2027.pages.dev',
      };

      const msg = generateFlexMessage(card, prodOptions);
      const report = validateFlexMessage(msg);

      expect(report.valid, `Theme ${theme.id} errors: ${JSON.stringify(report.errors)}`).toBe(true);
      expect(report.warnings).toHaveLength(0);
      expect(msg.contents.size).toBe('giga');
      expect(report.byteSize).toBeLessThanOrEqual(LINE_FLEX_LIMITS.maxBubbleBytes);
      expect(report.maxBoxDepth).toBeLessThanOrEqual(LINE_FLEX_LIMITS.maxBoxDepth);
      expect(msg.altText.length).toBeLessThanOrEqual(LINE_FLEX_LIMITS.maxAltTextLength);

      // Verify absolute HTTPS image URL from production origin (either in hero or split/overlay body)
      const fullJson = JSON.stringify(msg.contents);
      expect(fullJson).toContain(`https://newyear2027.pages.dev${theme.assetPath}`);

      if (theme.id === 'royal-ivory-arch-animated') {
        expect(fullJson).toContain('"animated":true');
        expect(fullJson).toContain('https://newyear2027.pages.dev/assets/cards/royal-ivory-bg-flow-v3.png');
        expect(fullJson).toContain('https://newyear2027.pages.dev/assets/cards/royal-ivory-arm-v3.png');
        expect(fullJson).toContain('https://newyear2027.pages.dev/assets/cards/royal-ivory-stars-v3.png');
      }

      // Verify footer includes URI Action Button
      const footerJson = JSON.stringify(msg.contents.footer);
      expect(footerJson).toContain('"type":"button"');
      expect(footerJson).toContain('"type":"uri"');

      // Structural fingerprint (header presence + body layout + colors + nested box geometry)
      const fingerprint = JSON.stringify({
        hasHeader: Boolean(msg.contents.header),
        headerLayout: msg.contents.header?.layout ?? null,
        bodyLayout: msg.contents.body?.layout ?? null,
        bodyChildTypes: msg.contents.body?.contents.map((c: FlexComponent) =>
          c.type === 'box'
            ? `box:${c.layout}:${c.position ?? 'rel'}:${c.offsetStart ?? ''}:${Boolean(c.borderWidth)}`
            : c.type,
        ),
        bodyBg: msg.contents.body?.backgroundColor,
        heroRatio: msg.contents.hero?.type === 'image' ? msg.contents.hero.aspectRatio : null,
      });
      structuralFingerprints.add(fingerprint);
    }

    // All 23 themes must have distinct layouts/structures
    expect(structuralFingerprints.size).toBe(23);
  });

  it('handles very long multi-line Thai greeting text safely with wrap: true and valid altText', () => {
    const longThaiMessage = Array.from({ length: 6 })
      .map(
        (_, i) =>
          `วรรคที่ ${i + 1}: เนื่องในวารดิถีขึ้นปีใหม่ ๒๕๗๐ ขออำนาจคุณพระศรีรัตนตรัยและสิ่งศักดิ์สิทธิ์ทั้งหลาย โปรดดลบันดาลให้ท่านและครอบครัวประสบแต่ความสุขสวัสดิ์พิพัฒนมงคล`,
      )
      .join('\n\n');

    const card: GreetingCardData = {
      ...createDefaultCardData(),
      recipientName: 'ท่านผู้ทรงคุณวุฒิ',
      message: longThaiMessage,
    };

    const msg = generateFlexMessage(card, prodOptions);
    const report = validateFlexMessage(msg);

    expect(report.valid).toBe(true);
    expect(msg.altText.length).toBeLessThanOrEqual(LINE_FLEX_LIMITS.maxAltTextLength);

    const textNodes = collectAllTextNodes(msg.contents);
    const messageNode = textNodes.find((n) => n.text.includes('วรรคที่ 1'));
    expect(messageNode).toBeDefined();
    expect(messageNode?.wrap).toBe(true);
  });

  it('omits recipient line cleanly when recipient name is empty or showRecipient is false', () => {
    const noNameCard: GreetingCardData = {
      ...createDefaultCardData(),
      recipientName: '',
      showRecipient: true,
    };
    const hiddenRecipientCard: GreetingCardData = {
      ...createDefaultCardData(),
      recipientName: 'ท่าน ผบก.',
      showRecipient: false,
    };

    for (const card of [noNameCard, hiddenRecipientCard]) {
      const msg = generateFlexMessage(card, prodOptions);
      const report = validateFlexMessage(msg);
      expect(report.valid).toBe(true);

      const serialized = JSON.stringify(msg.contents);
      expect(serialized).not.toContain('กราบเรียน');
      expect(serialized).not.toContain('ท่าน ผบก.');
    }
  });

  it('omits sender name and title cleanly when showSender is false or senderName is empty', () => {
    const hiddenSenderCard: GreetingCardData = {
      ...createDefaultCardData(),
      senderName: DEFAULT_SENDER_NAME,
      senderTitle: 'ตำแหน่งทดสอบ',
      showSender: false,
    };
    const emptySenderCard: GreetingCardData = {
      ...createDefaultCardData(),
      senderName: '',
      senderTitle: 'ตำแหน่งทดสอบ',
      showSender: true,
    };

    for (const card of [hiddenSenderCard, emptySenderCard]) {
      const msg = generateFlexMessage(card, prodOptions);
      const report = validateFlexMessage(msg);
      expect(report.valid).toBe(true);

      const serialized = JSON.stringify(msg.contents);
      expect(serialized).not.toContain(DEFAULT_SENDER_NAME);
      expect(serialized).not.toContain('ตำแหน่งทดสอบ');
    }
  });

  it('generates valid Flex JSON with no hero image when imageMode is "none"', () => {
    const card: GreetingCardData = {
      ...createDefaultCardData(),
      imageMode: 'none',
    };
    const msg = generateFlexMessage(card, prodOptions);
    const report = validateFlexMessage(msg);

    expect(report.valid).toBe(true);
    expect(msg.contents.hero).toBeUndefined();
  });

  it('rejects Base64 data URIs, Blob URLs, HTTP URLs, and javascript URLs', () => {
    expect(validateHttpsUrl('data:image/png;base64,iVBORw0KGgo=').valid).toBe(false);
    expect(validateHttpsUrl('blob:https://example.com/1234').valid).toBe(false);
    expect(validateHttpsUrl('http://example.com/card.jpg').valid).toBe(false);
    expect(validateHttpsUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateHttpsUrl('https://cdn.example.com/card.jpg').valid).toBe(true);

    // Unsafe custom URL must not be emitted into Flex JSON hero
    const unsafeCard: GreetingCardData = {
      ...createDefaultCardData(),
      imageMode: 'custom',
      customImageUrl: 'data:image/jpeg;base64,/9j/4AAQ',
    };
    const msg = generateFlexMessage(unsafeCard, prodOptions);
    expect(msg.contents.hero).toBeUndefined();
    expect(validateFlexMessage(msg).valid).toBe(true);
  });

  it('supports switching year display format between 2027, 2570, and ๒๕๗๐', () => {
    const formats: YearFormat[] = ['2027', '2570', '๒๕๗๐'];
    for (const yearFormat of formats) {
      const card: GreetingCardData = {
        ...createDefaultCardData(),
        yearFormat,
        cardTitle: `สวัสดีปีใหม่ ${yearFormat}`,
      };
      const msg = generateFlexMessage(card, prodOptions);
      expect(validateFlexMessage(msg).valid).toBe(true);
      expect(JSON.stringify(msg)).toContain(yearFormat);
    }
  });

  it('dynamically replaces {{ชื่อผู้รับ}} with recipientName or defaults to "ท่าน" when empty', () => {
    const poemTemplate = GREETING_TEMPLATES.find((t) => t.id === 'exec-poem-01');
    expect(poemTemplate).toBeDefined();

    const withRecipient = generateFlexMessage(
      {
        ...createDefaultCardData(),
        recipientName: 'พี่นนท์',
        message: poemTemplate!.body,
      },
      prodOptions,
    );
    expect(validateFlexMessage(withRecipient).valid).toBe(true);
    expect(JSON.stringify(withRecipient)).toContain('ให้ พี่นนท์ และครอบครัวทุก ๆ คน');
    expect(JSON.stringify(withRecipient)).not.toContain('{{ชื่อผู้รับ}}');

    const withoutRecipient = generateFlexMessage(
      {
        ...createDefaultCardData(),
        recipientName: '',
        message: poemTemplate!.body,
      },
      prodOptions,
    );
    expect(validateFlexMessage(withoutRecipient).valid).toBe(true);
    expect(JSON.stringify(withoutRecipient)).toContain('ให้ ท่าน และครอบครัวทุก ๆ คน');
    expect(JSON.stringify(withoutRecipient)).not.toContain('{{ชื่อผู้รับ}}');
  });
});
