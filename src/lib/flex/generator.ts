import type { GreetingCardData } from '../../types/card';
import {
  formatYearPrefix,
  formatYearTag,
  replaceRecipientToken,
} from '../../constants/defaults';
import { getThemeDefinition } from './themes';
import {
  resolveThemeAssetUrl,
  sanitizeMultiline,
  sanitizeSingleLine,
  validateHttpsUrl,
} from './sanitizer';
import type {
  FlexBox,
  FlexBubble,
  FlexButton,
  FlexComponent,
  FlexImage,
  FlexMessage,
  FlexText,
} from './types';

export interface FlexGeneratorOptions {
  /** Explicit public HTTPS origin (e.g. from VITE_PUBLIC_ORIGIN) */
  publicOrigin?: string;
  /**
   * When true, theme asset URLs use local relative paths for browser Live Preview rendering.
   * For LINE Share / JSON Export / Copy, keep this false so absolute HTTPS URLs are emitted.
   */
  forLocalPreview?: boolean;
}

export interface NormalizedCardContent {
  recipientLine: string | null;
  cardTitle: string;
  message: string;
  closingText: string | null;
  senderName: string | null;
  senderTitle: string | null;
  imageUrl: string | null;
  actionButton: { label: string; uri: string } | null;
  yearDisplay: string;
  yearPrefix: string;
  yearTag: string;
}

function normalizeCardContent(
  card: GreetingCardData,
  options?: FlexGeneratorOptions,
): NormalizedCardContent {
  const theme = getThemeDefinition(card.themeId);
  const yearDisplay = card.yearFormat;
  const yearPrefix = formatYearPrefix(card.yearFormat);
  const yearTag = formatYearTag(card.yearFormat);

  const salutation = sanitizeSingleLine(card.salutation, 60);
  const recipientName = sanitizeSingleLine(card.recipientName, 120);
  let recipientLine: string | null = null;
  if (card.showRecipient && recipientName) {
    recipientLine = salutation ? `${salutation} ${recipientName}` : recipientName;
  }

  const cardTitle = sanitizeSingleLine(card.cardTitle, 100) || `สวัสดีปีใหม่ ${yearDisplay}`;
  const rawMessage = replaceRecipientToken(card.message, recipientName);
  const message =
    sanitizeMultiline(rawMessage, 1200) ||
    `ขออำนาจคุณพระศรีรัตนตรัยโปรดดลบันดาลให้ท่านและครอบครัวประสบแต่ความสุขและมีสุขภาพแข็งแรงตลอดปีใหม่ ${yearDisplay}`;

  const closingText = sanitizeSingleLine(card.closingText, 120) || null;
  const senderName = card.showSender ? sanitizeSingleLine(card.senderName, 120) || null : null;
  const senderTitle =
    card.showSender && senderName ? sanitizeSingleLine(card.senderTitle, 140) || null : null;

  let imageUrl: string | null = null;
  if (card.imageMode === 'theme') {
    const resolved = resolveThemeAssetUrl(theme.assetPath, {
      publicOrigin: options?.publicOrigin,
      forPreview: options?.forLocalPreview,
    });
    imageUrl = resolved.url;
  } else if (card.imageMode === 'custom') {
    const customCheck = validateHttpsUrl(card.customImageUrl);
    if (customCheck.valid) {
      imageUrl = customCheck.normalizedUrl;
    }
  }

  let actionButton: { label: string; uri: string } | null = null;
  if (card.showActionButton) {
    const label = sanitizeSingleLine(card.actionButtonLabel, 40) || 'เปิดการ์ดอวยพร';
    const rawUri = card.actionButtonUrl.trim();
    if (rawUri) {
      const check = validateHttpsUrl(rawUri);
      if (check.valid) {
        actionButton = { label, uri: check.normalizedUrl };
      }
    } else if (options?.publicOrigin) {
      const check = validateHttpsUrl(options.publicOrigin);
      if (check.valid) {
        actionButton = { label, uri: check.normalizedUrl };
      }
    }
  }

  return {
    recipientLine,
    cardTitle,
    message,
    closingText,
    senderName,
    senderTitle,
    imageUrl,
    actionButton,
    yearDisplay,
    yearPrefix,
    yearTag,
  };
}

function buildHeroImage(
  imageUrl: string | null,
  backgroundColor: string,
  aspectRatio = '16:9',
): FlexImage | undefined {
  if (!imageUrl) return undefined;
  return {
    type: 'image',
    url: imageUrl,
    size: 'full',
    aspectRatio,
    aspectMode: 'cover',
    backgroundColor,
  };
}

function buildActionButton(
  actionButton: { label: string; uri: string } | null,
  color: string,
): FlexButton | null {
  if (!actionButton) return null;
  return {
    type: 'button',
    style: 'primary',
    height: 'sm',
    color,
    margin: 'md',
    action: {
      type: 'uri',
      label: actionButton.label,
      uri: actionButton.uri,
    },
  };
}

function buildAltText(content: NormalizedCardContent): string {
  const parts: string[] = [content.cardTitle];
  if (content.recipientLine) {
    parts.push(content.recipientLine);
  }
  const snippet = content.message.replace(/\n+/g, ' ').trim();
  if (snippet) {
    parts.push(snippet);
  }
  if (content.senderName) {
    parts.push(`— ${content.senderName}`);
  }
  const joined = parts.join(' | ');
  if (joined.length <= 380) {
    return joined;
  }
  return `${joined.slice(0, 377).trimEnd()}...`;
}

/**
 * Measures visual Thai glyph width (excludes zero-width combining vowels and tone marks).
 */
function measureThaiVisualLength(text: string): number {
  return text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
}

/**
 * Segments a Thai string into word tokens using Intl.Segmenter when available
 * so lines NEVER break mid-word ("อย่าให้คำขาด").
 */
function segmentThaiWords(text: string): string[] {
  const intlAny = Intl as unknown as {
    Segmenter?: new (
      locale: string,
      options: { granularity: 'word' },
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };
  if (typeof intlAny.Segmenter === 'function') {
    const segmenter = new intlAny.Segmenter('th', { granularity: 'word' });
    const rawTokens = Array.from(segmenter.segment(text), (s) => s.segment);
    // Attach trailing punctuation/spaces to the preceding word so lines never start with punctuation
    const merged: string[] = [];
    for (const tok of rawTokens) {
      if (merged.length > 0 && /^[\s.,!?ๆฯ"”’)\]}>]+$/.test(tok)) {
        merged[merged.length - 1] += tok;
      } else if (merged.length > 0 && /^["“‘(\[{<]+$/.test(merged[merged.length - 1])) {
        merged[merged.length - 1] += tok;
      } else {
        merged.push(tok);
      }
    }
    return merged;
  }
  return text.split(/(\s+)/).filter(Boolean);
}

/**
 * Balances long continuous Thai paragraphs into harmonious, cleanly wrapped lines
 * using dynamic programming to minimize ragged edges and eliminate orphan trailing words.
 * Preserves short explicit lines (e.g., Thai poems) intact without splitting them.
 */
function formatThaiBalancedText(text: string, maxVisualCharsPerLine: number): string {
  const paragraphs = text.split('\n');
  const formatted: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      formatted.push('');
      continue;
    }

    // Keep short/medium explicit lines (like poem verses) completely intact
    if (measureThaiVisualLength(trimmed) <= maxVisualCharsPerLine + 2) {
      formatted.push(trimmed);
      continue;
    }

    const tokens = segmentThaiWords(trimmed);
    const n = tokens.length;
    if (n <= 1) {
      formatted.push(trimmed);
      continue;
    }

    // Precompute visual length of joined slice [i..j)
    const tokenLens = tokens.map((tok) => measureThaiVisualLength(tok));
    const lineVisualLen = (i: number, j: number): number => {
      let sum = 0;
      for (let k = i; k < j; k++) sum += tokenLens[k];
      // Trim trailing whitespace width on line end
      const last = tokens[j - 1];
      const trailingSpaces = last.length - last.trimEnd().length;
      return Math.max(0, sum - trailingSpaces);
    };

    // Estimate target balanced width across optimal line count so lines look symmetrical
    const totalLen = lineVisualLen(0, n);
    const targetLines = Math.max(2, Math.ceil(totalLen / maxVisualCharsPerLine));
    const idealLen = Math.min(maxVisualCharsPerLine, Math.ceil(totalLen / targetLines) + 1);

    // DP for minimum-raggedness balanced line breaks (avoids awkward orphan last line!)
    const dp = new Array<number>(n + 1).fill(Number.POSITIVE_INFINITY);
    const nextBreak = new Array<number>(n + 1).fill(n);
    dp[n] = 0;

    for (let i = n - 1; i >= 0; i--) {
      for (let j = i + 1; j <= n; j++) {
        const len = lineVisualLen(i, j);
        if (len > maxVisualCharsPerLine && j > i + 1) break;

        const isLast = j === n;
        const diff = idealLen - len;
        let cost = diff * diff;
        // Penalize very short orphan lines (including last line < 45% of ideal)
        if (len < idealLen * 0.45) {
          cost += (idealLen * 0.55 - len) ** 2 * 3.5;
        }
        // Slight preference for breaking right after a natural Thai clause space
        if (!isLast && /\s+$/.test(tokens[j - 1])) {
          cost *= 0.68;
        }

        const total = cost + dp[j];
        if (total < dp[i]) {
          dp[i] = total;
          nextBreak[i] = j;
        }
      }
    }

    let idx = 0;
    while (idx < n) {
      const end = nextBreak[idx];
      formatted.push(tokens.slice(idx, end).join('').trim());
      idx = end;
    }
  }

  return formatted.join('\n');
}

function formatSenderNameBalanced(senderName: string, maxVisualChars: number): string {
  const trimmed = senderName.trim();
  if (measureThaiVisualLength(trimmed) <= maxVisualChars) {
    return trimmed;
  }
  // Prefer breaking cleanly at a space boundary (e.g. between first name and surname)
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    let bestIdx = 1;
    let bestDiff = Number.POSITIVE_INFINITY;
    for (let i = 1; i < parts.length; i++) {
      const leftLen = measureThaiVisualLength(parts.slice(0, i).join(' '));
      const rightLen = measureThaiVisualLength(parts.slice(i).join(' '));
      const diff = Math.abs(leftLen - rightLen);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return `${parts.slice(0, bestIdx).join(' ')}\n${parts.slice(bestIdx).join(' ')}`;
  }
  return formatThaiBalancedText(trimmed, maxVisualChars);
}

/**
 * Royal Ivory Arch & Garland Theme (Static & Rich 3-Layer Animated APNG Variants)
 * - Expanded v3 scroll plaque with larger, balanced Thai typography (zero mid-word breaks or overflow)
 * - Prominent regal burnished-gold recipient ribbon banner cleanly elevated above the scroll plaque
 * - 3 independent <= 275 KB APNG layers: flowing background glow, arm-only salute (motionless head), twinkling stars & shooting stars
 */
function buildRoyalIvoryArchSaluteBubble(
  content: NormalizedCardContent,
  animatedOverlayUrls?: string[],
): FlexBubble {
  const isAnimated = Boolean(animatedOverlayUrls && animatedOverlayUrls.length > 0);
  const { palette } = getThemeDefinition(
    isAnimated ? 'royal-ivory-arch-animated' : 'royal-ivory-arch-salute',
  );

  // Adaptive typography calibrated precisely to the expanded v3 scroll plaque (156px x 254px on 342px mobile giga)
  const rawVisualLen = measureThaiVisualLength(content.message);
  const rawLines = content.message.split('\n');
  const rawLineCount = rawLines.length;
  const maxExplicitLineVisual = Math.max(...rawLines.map((l) => measureThaiVisualLength(l.trim())));
  const isMultiVersePoem = rawLineCount >= 6;

  let msgFontSize: `${number}px`;
  let msgLineSpacing: `${number}px`;
  let maxVisualCharsPerLine: number;
  let closingSize: `${number}px`;
  let senderSize: `${number}px`;

  if (isMultiVersePoem) {
    // 8-line poems: 11px fits 25-char verses cleanly on a single line with zero orphan words
    msgFontSize = maxExplicitLineVisual > 26 || rawLineCount > 10 ? '11px' : '11px';
    msgLineSpacing = '2px';
    maxVisualCharsPerLine = 25;
    closingSize = '10px';
    senderSize = '11px';
  } else if (rawVisualLen <= 105) {
    msgFontSize = '14px';
    msgLineSpacing = '4px';
    maxVisualCharsPerLine = 16;
    closingSize = '11px';
    senderSize = '12px';
  } else if (rawVisualLen <= 185) {
    msgFontSize = '13px';
    msgLineSpacing = '3px';
    maxVisualCharsPerLine = 18;
    closingSize = '11px';
    senderSize = '11px';
  } else if (rawVisualLen <= 265) {
    msgFontSize = '12px';
    msgLineSpacing = '2px';
    maxVisualCharsPerLine = 20;
    closingSize = '10px';
    senderSize = '11px';
  } else {
    msgFontSize = '11px';
    msgLineSpacing = '2px';
    maxVisualCharsPerLine = 22;
    closingSize = '10px';
    senderSize = '10px';
  }

  const formattedMessage = formatThaiBalancedText(content.message, maxVisualCharsPerLine);
  const formattedSender = content.senderName
    ? formatSenderNameBalanced(content.senderName, 20)
    : null;

  const scrollChildren: FlexComponent[] = [
    {
      type: 'text',
      text: formattedMessage,
      size: msgFontSize,
      color: palette.textSecondary,
      align: 'center',
      wrap: true,
      lineSpacing: msgLineSpacing,
    },
  ];

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || formattedSender) {
    sigGroup.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'sm',
    });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: closingSize,
      color: palette.textMuted,
      align: 'center',
      margin: 'sm',
      wrap: true,
    });
  }
  if (formattedSender) {
    sigGroup.push({
      type: 'text',
      text: formattedSender,
      size: senderSize,
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      margin: 'xs',
      wrap: true,
      lineSpacing: '2px',
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: '9px',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  if (sigGroup.length > 0) {
    scrollChildren.push({
      type: 'box',
      layout: 'vertical',
      margin: 'xs',
      contents: sigGroup,
    });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    const fallbackContents: FlexComponent[] = [];
    if (content.recipientLine) {
      fallbackContents.push({
        type: 'text',
        text: content.recipientLine,
        size: 'lg',
        weight: 'bold',
        color: palette.accentGold,
        align: 'center',
        margin: 'none',
        wrap: true,
      });
    }
    fallbackContents.push(...scrollChildren);
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        spacing: 'sm',
        contents: fallbackContents,
      },
      footer,
    };
  }

  const bodyLayers: FlexComponent[] = [
    {
      type: 'image',
      url: content.imageUrl,
      size: 'full',
      aspectRatio: '3:4',
      aspectMode: 'cover',
      backgroundColor: palette.surfacePrimary,
    },
  ];

  if (animatedOverlayUrls && animatedOverlayUrls.length > 0) {
    for (const overlayUrl of animatedOverlayUrls) {
      bodyLayers.push({
        type: 'box',
        layout: 'vertical',
        position: 'absolute',
        offsetTop: '0px',
        offsetBottom: '0px',
        offsetStart: '0px',
        offsetEnd: '0px',
        paddingAll: '0px',
        contents: [
          {
            type: 'image',
            url: overlayUrl,
            animated: true,
            size: 'full',
            aspectRatio: '3:4',
            aspectMode: 'cover',
          },
        ],
      });
    }
  }

  // Prominent Regal Burnished-Gold Recipient Banner cleanly positioned ABOVE the scroll plaque (zero overlap!)
  if (content.recipientLine) {
    const recipientVisualLen = measureThaiVisualLength(content.recipientLine);
    const recipientFontSize: `${number}px` = recipientVisualLen > 18 ? '13px' : '15px';
    const formattedRecipient =
      recipientVisualLen > 16
        ? formatSenderNameBalanced(content.recipientLine, 16)
        : content.recipientLine;

    bodyLayers.push({
      type: 'box',
      layout: 'horizontal',
      position: 'absolute',
      offsetTop: '24.2%',
      offsetStart: '46.2%',
      offsetEnd: '3.2%',
      backgroundColor: '#8B5A12',
      background: {
        type: 'linearGradient',
        angle: '135deg',
        startColor: '#7D4E0E',
        centerColor: '#BD892B',
        centerPosition: '50%',
        endColor: '#6D4109',
      },
      borderColor: '#F3D68A',
      borderWidth: '2px',
      cornerRadius: 'xl',
      paddingTop: '4px',
      paddingBottom: '4px',
      paddingStart: '8px',
      paddingEnd: '8px',
      alignItems: 'center',
      spacing: 'xs',
      contents: [
        {
          type: 'text',
          text: '✦',
          size: '10px',
          color: '#FCE8A6',
          flex: 0,
        },
        {
          type: 'text',
          text: formattedRecipient,
          size: recipientFontSize,
          weight: 'bold',
          color: '#FFFDF7',
          align: 'center',
          wrap: true,
          flex: 1,
          lineSpacing: '1px',
        },
        {
          type: 'text',
          text: '✦',
          size: '10px',
          color: '#FCE8A6',
          flex: 0,
        },
      ],
    });
  }

  // Spacious expanded v3 scroll plaque interior for larger balanced Thai blessing + full sender name
  bodyLayers.push({
    type: 'box',
    layout: 'vertical',
    position: 'absolute',
    offsetTop: '36.2%',
    offsetBottom: '8.2%',
    offsetStart: '49.2%',
    offsetEnd: '3.6%',
    paddingAll: '3px',
    justifyContent: 'center',
    contents: scrollChildren,
  });

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: bodyLayers,
    },
    footer,
  };
}

/**
 * Royal Thai Gold Calligraphy Themes (Top 3D Gold Thai Calligraphy + Officer Saluting on Lower-Right + Editable Blessing on Lower-Left)
 */
function buildRoyalThaiCalligraphySaluteBubble(
  themeId: 'royal-thai-crimson-salute' | 'royal-thai-navy-salute',
  content: NormalizedCardContent,
): FlexBubble {
  const { palette } = getThemeDefinition(themeId);

  // Since top artwork already renders grand gold calligraphy "สวัสดีปีใหม่ ๒๕๗๐",
  // show the personalized recipient line prominently, or "ส่งความสุข" (or custom title if edited)
  const isDefaultTitle = /^สวัสดีปีใหม่\s*(๒๕๗๐|2570|2027)?$/.test(content.cardTitle.trim());
  const leftHeading = content.recipientLine
    ? content.recipientLine
    : isDefaultTitle
      ? 'ส่งความสุข'
      : content.cardTitle;

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: leftHeading,
      size: content.recipientLine ? 'sm' : 'lg',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
    {
      type: 'text',
      text: '──── ✦ ────',
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      margin: 'xs',
    },
  ];

  const middleGroup: FlexComponent[] = [
    {
      type: 'text',
      text: content.message,
      size: '12px',
      color: palette.textSecondary,
      align: 'center',
      wrap: true,
      lineSpacing: '4px',
    },
  ];

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({
      type: 'text',
      text: '──── ✦ ────',
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
    });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: '11px',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: '12px',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: '10px',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', alignItems: 'center', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'xs', contents: middleGroup },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({
      type: 'box',
      layout: 'vertical',
      alignItems: 'center',
      margin: 'xs',
      contents: sigGroup,
    });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '3:4',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '32%',
          offsetBottom: '4%',
          offsetStart: '5%',
          offsetEnd: '44%',
          paddingAll: '4px',
          justifyContent: 'space-evenly',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Formal Elder Theme 1: Royal Midnight Navy & Champagne Gold (3:4 Saluting Seamless Overlay)
 */
function buildFormalNavySaluteBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('formal-navy-salute');

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  ${content.yearTag}`,
      size: 'xxs',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'lg',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '42px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: '12px',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '4px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({ type: 'separator', color: palette.separatorColor, margin: 'xs' });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: '11px',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: '12px',
      weight: 'bold',
      color: palette.accentGold,
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: '10px',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'xs', contents: middleGroup },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({ type: 'box', layout: 'vertical', margin: 'xs', contents: sigGroup });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '3:4',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '5%',
          offsetBottom: '5%',
          offsetStart: '48%',
          offsetEnd: '5%',
          paddingAll: '6px',
          justifyContent: 'space-evenly',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Formal Elder Theme 2: Royal Thai Police Crimson-Maroon & Antique Gold (3:4 Standing Seamless Overlay)
 */
function buildFormalCrimsonStandingBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('formal-crimson-standing');

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: `❖  ${content.yearPrefix}`,
      size: 'xxs',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'lg',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '44px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: '12px',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '4px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({ type: 'separator', color: palette.separatorColor, margin: 'xs' });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: '11px',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: '12px',
      weight: 'bold',
      color: palette.accentGold,
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: '10px',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'xs', contents: middleGroup },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({ type: 'box', layout: 'vertical', margin: 'xs', contents: sigGroup });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '3:4',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '5%',
          offsetBottom: '5%',
          offsetStart: '48%',
          offsetEnd: '5%',
          paddingAll: '6px',
          justifyContent: 'space-evenly',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Formal Elder Theme 3: Ivory Silk & Champagne Gold Stationery (3:4 Saluting Light Luxury Overlay)
 */
function buildFormalIvorySaluteBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('formal-ivory-salute');

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: `❖  ${content.yearPrefix}`,
      size: 'xxs',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'lg',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '42px',
      height: '2px',
      backgroundColor: palette.accentGoldSoft,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: 'xs',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '7px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({ type: 'separator', color: palette.separatorColor, margin: 'sm' });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'sm',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.textPrimary,
      margin: content.closingText ? 'xs' : 'sm',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'md', contents: middleGroup },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({ type: 'box', layout: 'vertical', margin: 'md', contents: sigGroup });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '3:4',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '6%',
          offsetBottom: '6%',
          offsetStart: '48%',
          offsetEnd: '5%',
          paddingAll: '6px',
          justifyContent: 'space-evenly',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Formal Elder Theme 4: Imperial Emerald & Antique Gold Prestige (4:3 Centered Portrait Hero + Velvet Emerald Card)
 */
function buildFormalEmeraldHeroBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('formal-emerald-hero');

  const plaqueItems: FlexComponent[] = [];
  if (content.recipientLine) {
    plaqueItems.push({
      type: 'text',
      text: content.recipientLine,
      size: 'lg',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    });
    plaqueItems.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'md',
    });
  }
  plaqueItems.push({
    type: 'text',
    text: content.message,
    size: 'md',
    color: palette.textSecondary,
    align: 'center',
    wrap: true,
    lineSpacing: '9px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'text',
      text: `❖  ${content.yearTag}  ❖`,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xxl',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'horizontal',
      justifyContent: 'center',
      margin: 'md',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '64px',
          height: '2px',
          backgroundColor: palette.accentGold,
          contents: [{ type: 'filler' }],
        },
      ],
    },
    {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: '20px',
      margin: 'lg',
      contents: plaqueItems,
    },
  ];

  const sigItems: FlexComponent[] = [];
  if (content.closingText) {
    sigItems.push({
      type: 'text',
      text: content.closingText,
      size: 'sm',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigItems.push({
      type: 'text',
      text: content.senderName,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (sigItems.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'xl',
      contents: sigItems,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `ด้วยความเคารพและปรารถนาดี  •  ${content.yearPrefix}`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary, '4:3'),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      background: {
        type: 'linearGradient',
        angle: '180deg',
        startColor: '#08241C',
        centerColor: '#0E362B',
        centerPosition: '50%',
        endColor: '#061B15',
      },
      paddingTop: '18px',
      paddingBottom: '22px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '11px',
      paddingBottom: '13px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Special Theme 1: Royal Thai Police Officer Crimson & Gold (4:5 Seamless Overlay)
 */
function buildThemePoliceBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('theme-police');

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: `❖  ${content.yearTag}`,
      size: 'xxs',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '48px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: 'xs',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '7px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'sm',
    });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'sm',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      margin: content.closingText ? 'xs' : 'sm',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'md', contents: middleGroup },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({ type: 'box', layout: 'vertical', margin: 'md', contents: sigGroup });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '4:5',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '0px',
          offsetBottom: '0px',
          offsetStart: '46%',
          offsetEnd: '0px',
          paddingTop: '24px',
          paddingBottom: '22px',
          paddingStart: '8px',
          paddingEnd: '18px',
          justifyContent: 'space-between',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Special Theme 2: Golfer Fairway & Gold (4:5 Seamless Overlay)
 */
function buildThemeGolferBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('theme-golfer');

  const topGroup: FlexComponent[] = [
    {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: '#134E2E',
      cornerRadius: 'xl',
      paddingTop: '3px',
      paddingBottom: '3px',
      paddingStart: '10px',
      paddingEnd: '10px',
      flex: 0,
      contents: [
        {
          type: 'text',
          text: `⛳  ${content.yearPrefix}`,
          size: 'xxs',
          weight: 'bold',
          color: '#FCE79C',
          align: 'center',
        },
      ],
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'sm',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '44px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'xs',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGoldSoft,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: 'xs',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '6px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigItems: FlexComponent[] = [];
  if (content.closingText) {
    sigItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigItems.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    { type: 'box', layout: 'vertical', alignItems: 'flex-start', contents: topGroup },
    { type: 'box', layout: 'vertical', margin: 'md', contents: middleGroup },
  ];
  if (sigItems.length > 0) {
    overlayChildren.push({
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#FCF8EA',
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'md',
      paddingTop: '7px',
      paddingBottom: '7px',
      paddingStart: '9px',
      paddingEnd: '9px',
      margin: 'md',
      contents: sigItems,
    });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '16px',
        paddingEnd: '16px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceCard,
        paddingAll: '20px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '4:5',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '0px',
          offsetBottom: '0px',
          offsetStart: '44%',
          offsetEnd: '0px',
          paddingTop: '20px',
          paddingBottom: '18px',
          paddingStart: '8px',
          paddingEnd: '16px',
          justifyContent: 'space-between',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Special Theme 3: Mountain Adventurer & Gold (4:3 Panoramic Hero + Forest Pine Gradient Card)
 */
function buildThemeAdventurerBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('theme-adventurer');

  const cardItems: FlexComponent[] = [];
  if (content.recipientLine) {
    cardItems.push({
      type: 'text',
      text: content.recipientLine,
      size: 'lg',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
    cardItems.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'md',
    });
  }
  cardItems.push({
    type: 'text',
    text: content.message,
    size: 'md',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '9px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'text',
      text: `⛰  ${content.yearTag}  ✦`,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xxl',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: '18px',
      margin: 'lg',
      contents: cardItems,
    },
  ];

  const sigItems: FlexComponent[] = [];
  if (content.closingText) {
    sigItems.push({
      type: 'text',
      text: content.closingText,
      size: 'sm',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigItems.push({
      type: 'text',
      text: content.senderName,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (sigItems.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'xl',
      contents: sigItems,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `NEW HORIZONS & NEW BLESSINGS  •  ${content.yearPrefix}`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary, '4:3'),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      background: {
        type: 'linearGradient',
        angle: '180deg',
        startColor: '#0D1F1A',
        centerColor: '#132D25',
        centerPosition: '50%',
        endColor: '#091612',
      },
      paddingTop: '16px',
      paddingBottom: '22px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '11px',
      paddingBottom: '13px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Seamless Full-Bleed Overlay Theme A: Colorful Festive (Person on Left blending seamlessly into right-side floating text)
 */
function buildSeamlessColorfulBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('seamless-colorful');

  const topGroup: FlexComponent[] = [
    {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: '#123D88',
      cornerRadius: 'xl',
      paddingTop: '3px',
      paddingBottom: '3px',
      paddingStart: '10px',
      paddingEnd: '10px',
      flex: 0,
      contents: [
        {
          type: 'text',
          text: `✦  ${content.yearPrefix}  ✦`,
          size: 'xxs',
          weight: 'bold',
          color: '#FFE38E',
          align: 'center',
        },
      ],
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'sm',
      wrap: true,
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: '#B81D38',
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: 'xs',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '6px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const ribbonItems: FlexComponent[] = [];
  if (content.closingText) {
    ribbonItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    });
  }
  if (content.senderName) {
    ribbonItems.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    ribbonItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    {
      type: 'box',
      layout: 'vertical',
      alignItems: 'flex-start',
      contents: topGroup,
    },
    {
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: middleGroup,
    },
  ];

  if (ribbonItems.length > 0) {
    overlayChildren.push({
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#FFF6D8',
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'md',
      paddingTop: '7px',
      paddingBottom: '7px',
      paddingStart: '9px',
      paddingEnd: '9px',
      margin: 'md',
      contents: ribbonItems,
    });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFF5D6',
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '16px',
        paddingEnd: '16px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFF8E8',
        paddingAll: '20px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '4:5',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '0px',
          offsetBottom: '0px',
          offsetStart: '43%',
          offsetEnd: '0px',
          paddingTop: '18px',
          paddingBottom: '16px',
          paddingStart: '8px',
          paddingEnd: '14px',
          justifyContent: 'space-between',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Seamless Full-Bleed Overlay Theme B: Luxury Midnight Navy & Gold (Person on Left blending seamlessly into right-side floating text)
 */
function buildSeamlessLuxuryBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('seamless-luxury');

  const topGroup: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  ${content.yearTag}`,
      size: 'xxs',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '44px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  const middleGroup: FlexComponent[] = [];
  if (content.recipientLine) {
    middleGroup.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  middleGroup.push({
    type: 'text',
    text: content.message,
    size: 'xs',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '7px',
    margin: content.recipientLine ? 'xs' : 'none',
  });

  const sigGroup: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    sigGroup.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'sm',
    });
  }
  if (content.closingText) {
    sigGroup.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'sm',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigGroup.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      margin: content.closingText ? 'xs' : 'sm',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigGroup.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const overlayChildren: FlexComponent[] = [
    {
      type: 'box',
      layout: 'vertical',
      contents: topGroup,
    },
    {
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: middleGroup,
    },
  ];
  if (sigGroup.length > 0) {
    overlayChildren.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: sigGroup,
    });
  }

  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  const footer: FlexBox | undefined = btn
    ? {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceSecondary,
        paddingTop: '8px',
        paddingBottom: '12px',
        paddingStart: '18px',
        paddingEnd: '18px',
        contents: [btn],
      }
    : undefined;

  if (!content.imageUrl) {
    return {
      type: 'bubble',
      size: 'giga',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfacePrimary,
        paddingAll: '22px',
        contents: overlayChildren,
      },
      footer,
    };
  }

  return {
    type: 'bubble',
    size: 'giga',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: palette.surfacePrimary,
      contents: [
        {
          type: 'image',
          url: content.imageUrl,
          size: 'full',
          aspectRatio: '4:5',
          aspectMode: 'cover',
          backgroundColor: palette.surfacePrimary,
        },
        {
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: '0px',
          offsetBottom: '0px',
          offsetStart: '45%',
          offsetEnd: '0px',
          paddingTop: '24px',
          paddingBottom: '22px',
          paddingStart: '8px',
          paddingEnd: '18px',
          justifyContent: 'space-between',
          contents: overlayChildren,
        },
      ],
    },
    footer,
  };
}

/**
 * Flagship Smart Casual Theme: Warm Editorial Split (Left Smart Casual Portrait + Right Ivory Linen Greeting, Full-screen Giga)
 * Structure: Warm Ivory Header -> Horizontal Split Body (Left: 9:16 Smart Casual Portrait + Year Tag | Champagne Hairline | Right: Wider flex:7 Ivory Linen Greeting & Signature) -> Warm Sand Footer
 */
function buildPortraitSmartCasualBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('portrait-smart-casual');

  const header: FlexBox = {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: palette.surfaceSecondary,
    paddingTop: '11px',
    paddingBottom: '11px',
    paddingStart: '18px',
    paddingEnd: '18px',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: `✦  ${content.yearTag}`,
        size: 'xs',
        weight: 'bold',
        color: palette.accentGold,
        flex: 1,
        wrap: true,
      },
      {
        type: 'text',
        text: content.yearPrefix,
        size: 'xxs',
        color: palette.textMuted,
        align: 'end',
        flex: 0,
      },
    ],
  };

  const rightTopItems: FlexComponent[] = [
    {
      type: 'text',
      text: content.cardTitle,
      size: 'lg',
      weight: 'bold',
      color: palette.textPrimary,
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '44px',
      height: '2px',
      backgroundColor: palette.accentGoldSoft,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  if (content.recipientLine) {
    rightTopItems.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      margin: 'md',
      wrap: true,
    });
  }

  rightTopItems.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '8px',
    margin: content.recipientLine ? 'sm' : 'md',
  });

  const rightSignatureItems: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    rightSignatureItems.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'lg',
    });
  }
  if (content.closingText) {
    rightSignatureItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      margin: 'md',
      wrap: true,
    });
  }
  if (content.senderName) {
    rightSignatureItems.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.textPrimary,
      margin: content.closingText ? 'xs' : 'md',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    rightSignatureItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const rightColumnContents: FlexComponent[] = [
    {
      type: 'box',
      layout: 'vertical',
      contents: rightTopItems,
    },
  ];
  if (rightSignatureItems.length > 0) {
    rightColumnContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: rightSignatureItems,
    });
  }

  const bodyContents: FlexComponent[] = [];
  if (content.imageUrl) {
    bodyContents.push(
      {
        type: 'box',
        layout: 'vertical',
        flex: 4,
        backgroundColor: '#EFE6D8',
        paddingAll: '0px',
        contents: [
          {
            type: 'image',
            url: content.imageUrl,
            size: 'full',
            aspectRatio: '9:16',
            aspectMode: 'cover',
            gravity: 'top',
            backgroundColor: '#EFE6D8',
          },
          {
            type: 'box',
            layout: 'vertical',
            paddingTop: '8px',
            paddingBottom: '10px',
            paddingStart: '6px',
            paddingEnd: '6px',
            alignItems: 'center',
            contents: [
              {
                type: 'text',
                text: `— ${content.yearDisplay} —`,
                size: 'xxs',
                weight: 'bold',
                color: palette.accentGold,
                align: 'center',
              },
            ],
          },
        ],
      },
      {
        type: 'box',
        layout: 'vertical',
        width: '1px',
        backgroundColor: palette.accentBorder,
        contents: [{ type: 'filler' }],
      },
    );
  }

  bodyContents.push({
    type: 'box',
    layout: 'vertical',
    flex: 7,
    backgroundColor: palette.surfaceCard,
    background: {
      type: 'linearGradient',
      angle: '180deg',
      startColor: '#FEFDFB',
      centerColor: '#FAF5EB',
      centerPosition: '60%',
      endColor: '#F5EDE0',
    },
    paddingTop: '18px',
    paddingBottom: '18px',
    paddingStart: '15px',
    paddingEnd: '15px',
    justifyContent: 'space-between',
    contents: rightColumnContents,
  });

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `WITH WARMEST WISHES  •  ${content.yearPrefix}`,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    header,
    body: {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '0px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '10px',
      paddingBottom: '12px',
      paddingStart: '16px',
      paddingEnd: '16px',
      contents: footerContents,
    },
    styles: {
      body: {
        separator: true,
        separatorColor: palette.accentBorder,
      },
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Flagship Portrait Theme 0: Smart Executive Split (Left Portrait + Right Greeting, Full-screen Giga)
 * Structure: Slim Ceremonial Gold Header -> Horizontal Split Body (Left: 9:16 Smart Suit Portrait + Year Crest | Gold Hairline | Right: Title, Recipient, Blessing & Signature) -> Royal Footer
 */
function buildPortraitSplitSmartBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('portrait-split-smart');

  const header: FlexBox = {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: palette.surfaceSecondary,
    paddingTop: '11px',
    paddingBottom: '11px',
    paddingStart: '16px',
    paddingEnd: '16px',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: `✦  ${content.yearTag}`,
        size: 'xs',
        weight: 'bold',
        color: palette.accentGold,
        flex: 1,
        wrap: true,
      },
      {
        type: 'text',
        text: content.yearPrefix,
        size: 'xxs',
        color: palette.textMuted,
        align: 'end',
        flex: 0,
      },
    ],
  };

  const rightTopItems: FlexComponent[] = [
    {
      type: 'text',
      text: content.cardTitle,
      size: 'lg',
      weight: 'bold',
      color: palette.textPrimary,
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      width: '44px',
      height: '2px',
      backgroundColor: palette.accentGold,
      margin: 'sm',
      contents: [{ type: 'filler' }],
    },
  ];

  if (content.recipientLine) {
    rightTopItems.push({
      type: 'text',
      text: content.recipientLine,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      margin: 'md',
      wrap: true,
    });
  }

  rightTopItems.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '7px',
    margin: content.recipientLine ? 'sm' : 'md',
  });

  const rightSignatureItems: FlexComponent[] = [];
  if (content.closingText || content.senderName) {
    rightSignatureItems.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'md',
    });
  }
  if (content.closingText) {
    rightSignatureItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'md',
      wrap: true,
    });
  }
  if (content.senderName) {
    rightSignatureItems.push({
      type: 'text',
      text: content.senderName,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      margin: content.closingText ? 'xs' : 'md',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    rightSignatureItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  const rightColumnContents: FlexComponent[] = [
    {
      type: 'box',
      layout: 'vertical',
      contents: rightTopItems,
    },
  ];
  if (rightSignatureItems.length > 0) {
    rightColumnContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: rightSignatureItems,
    });
  }

  const bodyContents: FlexComponent[] = [];
  if (content.imageUrl) {
    bodyContents.push(
      {
        type: 'box',
        layout: 'vertical',
        flex: 4,
        backgroundColor: palette.surfacePrimary,
        paddingAll: '0px',
        contents: [
          {
            type: 'image',
            url: content.imageUrl,
            size: 'full',
            aspectRatio: '9:16',
            aspectMode: 'cover',
            gravity: 'top',
            backgroundColor: palette.surfacePrimary,
          },
          {
            type: 'box',
            layout: 'vertical',
            paddingTop: '8px',
            paddingBottom: '10px',
            paddingStart: '6px',
            paddingEnd: '6px',
            alignItems: 'center',
            contents: [
              {
                type: 'text',
                text: `— ${content.yearDisplay} —`,
                size: 'xxs',
                weight: 'bold',
                color: palette.accentGoldSoft,
                align: 'center',
              },
            ],
          },
        ],
      },
      {
        type: 'box',
        layout: 'vertical',
        width: '1px',
        backgroundColor: palette.accentBorder,
        contents: [{ type: 'filler' }],
      },
    );
  }

  bodyContents.push({
    type: 'box',
    layout: 'vertical',
    flex: 7,
    backgroundColor: palette.surfaceCard,
    background: {
      type: 'linearGradient',
      angle: '180deg',
      startColor: '#0E1F3F',
      centerColor: '#0B1830',
      centerPosition: '55%',
      endColor: '#081224',
    },
    paddingTop: '16px',
    paddingBottom: '16px',
    paddingStart: '15px',
    paddingEnd: '15px',
    justifyContent: 'space-between',
    contents: rightColumnContents,
  });

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `HAPPY NEW YEAR ${content.yearDisplay}  •  WITH WARMEST WISHES`,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    header,
    body: {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '0px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '10px',
      paddingBottom: '12px',
      paddingStart: '16px',
      paddingEnd: '16px',
      contents: footerContents,
    },
    styles: {
      body: {
        separator: true,
        separatorColor: palette.accentBorder,
      },
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Flagship Portrait Theme 1: Portrait Navy & Gold (Full-screen Giga Executive Card)
 * Structure: Seamless 4:3 Executive Portrait Hero -> LinearGradient Midnight Navy Body -> Bold XXL Gold Crest -> Framed Greeting Card -> Signature Strip
 */
function buildPortraitNavyGoldBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('portrait-navy-gold');

  const cardMessageItems: FlexComponent[] = [];
  if (content.recipientLine) {
    cardMessageItems.push({
      type: 'text',
      text: content.recipientLine,
      size: 'lg',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
    cardMessageItems.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'md',
    });
  }
  cardMessageItems.push({
    type: 'text',
    text: content.message,
    size: 'md',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '9px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  ${content.yearTag}  ✦`,
      size: 'xs',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xxl',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'xs',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'horizontal',
      justifyContent: 'center',
      margin: 'md',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '72px',
          height: '2px',
          backgroundColor: palette.accentGold,
          contents: [{ type: 'filler' }],
        },
      ],
    },
    {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: '20px',
      margin: 'lg',
      contents: cardMessageItems,
    },
  ];

  const sigItems: FlexComponent[] = [];
  if (content.closingText) {
    sigItems.push({
      type: 'text',
      text: content.closingText,
      size: 'sm',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    });
  }
  if (content.senderName) {
    sigItems.push({
      type: 'text',
      text: content.senderName,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  if (sigItems.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'xl',
      paddingTop: '4px',
      contents: sigItems,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `${content.yearPrefix}  •  HAPPY NEW YEAR 2027`,
      size: 'xs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary, '4:3'),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      background: {
        type: 'linearGradient',
        angle: '180deg',
        startColor: '#081124',
        centerColor: '#0E1F40',
        centerPosition: '50%',
        endColor: '#070F20',
      },
      paddingTop: '18px',
      paddingBottom: '22px',
      paddingStart: '22px',
      paddingEnd: '22px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '22px',
      paddingEnd: '22px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Flagship Portrait Theme 2: Portrait Royal Thai (Full-screen Giga Formal Suit Card)
 * Structure: Seamless 4:3 Formal Suit Portrait Hero -> Royal Thai Maroon LinearGradient Body -> Warm Ivory Gold-Bordered Inscription Plaque -> Royal Footer
 */
function buildPortraitRoyalThaiBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('portrait-royal-thai');

  const plaqueContents: FlexComponent[] = [
    {
      type: 'text',
      text: '✦',
      size: 'sm',
      color: '#9E7328',
      align: 'center',
    },
  ];

  if (content.recipientLine) {
    plaqueContents.push({
      type: 'text',
      text: content.recipientLine,
      size: 'lg',
      weight: 'bold',
      color: '#6B1C2B',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  plaqueContents.push({
    type: 'text',
    text: content.message,
    size: 'md',
    color: palette.textPrimary,
    align: 'center',
    wrap: true,
    lineSpacing: '9px',
    margin: 'md',
  });

  if (content.closingText || content.senderName) {
    plaqueContents.push({
      type: 'separator',
      color: '#DEC58E',
      margin: 'lg',
    });
  }
  if (content.closingText) {
    plaqueContents.push({
      type: 'text',
      text: content.closingText,
      size: 'sm',
      color: '#6E5544',
      align: 'center',
      margin: 'lg',
      wrap: true,
    });
  }
  if (content.senderName) {
    plaqueContents.push({
      type: 'text',
      text: content.senderName,
      size: 'md',
      weight: 'bold',
      color: '#6B1C2B',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    plaqueContents.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xs',
      color: '#6E5544',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `สิริมงคลรับปีใหม่  •  ${content.yearPrefix}`,
      size: 'xs',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'giga',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary, '4:3'),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      background: {
        type: 'linearGradient',
        angle: '180deg',
        startColor: '#1F0A11',
        centerColor: '#31101B',
        centerPosition: '50%',
        endColor: '#19080E',
      },
      paddingTop: '16px',
      paddingBottom: '20px',
      paddingStart: '18px',
      paddingEnd: '18px',
      contents: [
        {
          type: 'text',
          text: '❖  ────────  ❖',
          size: 'xs',
          color: palette.accentGold,
          align: 'center',
        },
        {
          type: 'text',
          text: content.cardTitle,
          size: 'xxl',
          weight: 'bold',
          color: '#FCEAC0',
          align: 'center',
          margin: 'xs',
          wrap: true,
        },
        {
          type: 'text',
          text: `ศุภวาระดิถีขึ้นปีใหม่ ${content.yearPrefix}`,
          size: 'xs',
          color: palette.accentGold,
          align: 'center',
          margin: 'xs',
          wrap: true,
        },
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: palette.surfaceCard,
          borderColor: palette.accentBorder,
          borderWidth: 'medium',
          cornerRadius: 'lg',
          paddingAll: '20px',
          margin: 'lg',
          contents: plaqueContents,
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 1: Midnight Navy & Gold
 * Structure: Full-bleed Hero at top -> Centered Gold Crest -> Left Vertical Gold Accent Bar + Framed Message -> Subtle Navy Signature Box -> Minimal Footer
 */
function buildMidnightNavyGoldBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('midnight-navy-gold');

  const accentMessageChildren: FlexComponent[] = [];
  if (content.recipientLine) {
    accentMessageChildren.push({
      type: 'text',
      text: content.recipientLine,
      weight: 'bold',
      size: 'md',
      color: palette.accentGold,
      wrap: true,
    });
  }
  accentMessageChildren.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '8px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  ${content.yearTag}  ✦`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      weight: 'bold',
      wrap: true,
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'sm',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'horizontal',
      justifyContent: 'center',
      margin: 'md',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '56px',
          height: '2px',
          backgroundColor: palette.accentGold,
          contents: [{ type: 'filler' }],
        },
      ],
    },
    {
      type: 'box',
      layout: 'horizontal',
      spacing: 'md',
      margin: 'xl',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '3px',
          backgroundColor: palette.accentGold,
          cornerRadius: 'xs',
          contents: [{ type: 'filler' }],
        },
        {
          type: 'box',
          layout: 'vertical',
          flex: 1,
          contents: accentMessageChildren,
        },
      ],
    },
  ];

  const signatureItems: FlexComponent[] = [];
  if (content.closingText) {
    signatureItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      align: 'end',
      wrap: true,
    });
  }
  if (content.senderName) {
    signatureItems.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      align: 'end',
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    signatureItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      align: 'end',
      margin: 'xs',
      wrap: true,
    });
  }

  if (signatureItems.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      cornerRadius: 'md',
      paddingAll: '14px',
      margin: 'xl',
      contents: signatureItems,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `${content.yearPrefix}  •  SEASON'S GREETINGS`,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '22px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 2: Black & Gold
 * Structure: Editorial Split Header above Hero -> Full-bleed Hero -> Left-aligned Minimalist Luxury Body with Hairline Gold Divider -> Signature Row
 */
function buildBlackGoldBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('black-gold');

  const header: FlexBox = {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: palette.surfacePrimary,
    paddingTop: '18px',
    paddingBottom: '16px',
    paddingStart: '20px',
    paddingEnd: '20px',
    alignItems: 'center',
    spacing: 'md',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        flex: 3,
        contents: [
          {
            type: 'text',
            text: 'NEW YEAR GREETING',
            size: 'xxs',
            color: palette.accentGoldSoft,
            weight: 'bold',
            wrap: true,
          },
          {
            type: 'text',
            text: content.cardTitle,
            size: 'lg',
            weight: 'bold',
            color: palette.textPrimary,
            margin: 'xs',
            wrap: true,
          },
        ],
      },
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: palette.surfaceCard,
        borderColor: palette.accentGold,
        borderWidth: '1px',
        cornerRadius: 'xs',
        paddingTop: '6px',
        paddingBottom: '6px',
        paddingStart: '10px',
        paddingEnd: '10px',
        alignItems: 'center',
        justifyContent: 'center',
        contents: [
          {
            type: 'text',
            text: content.yearDisplay,
            size: 'sm',
            weight: 'bold',
            color: palette.accentGold,
            align: 'center',
          },
        ],
      },
    ],
  };

  const bodyContents: FlexComponent[] = [];
  if (content.recipientLine) {
    bodyContents.push({
      type: 'text',
      text: content.recipientLine,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }

  bodyContents.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '9px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const signatureContents: FlexComponent[] = [];
  if (content.closingText) {
    signatureContents.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      wrap: true,
    });
  }
  if (content.senderName) {
    signatureContents.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.textPrimary,
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    signatureContents.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.accentGoldSoft,
      margin: 'xs',
      wrap: true,
    });
  }

  if (signatureContents.length > 0) {
    bodyContents.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'xl',
    });
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'lg',
      spacing: 'md',
      alignItems: 'center',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          flex: 1,
          contents: signatureContents,
        },
        {
          type: 'text',
          text: '◆',
          size: 'md',
          color: palette.accentGold,
          flex: 0,
          align: 'end',
        },
      ],
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `—  ${content.yearPrefix}  —`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    header,
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '22px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '11px',
      paddingBottom: '13px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      hero: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 3: Ivory & Gold
 * Structure: Fine Letterpress Stationery — Centered Header Emblem & Year Pill ABOVE Hero -> Middle Art Print Hero -> Centered Bordered Ivory Stationery Plaque
 */
function buildIvoryGoldBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('ivory-gold');

  const header: FlexBox = {
    type: 'box',
    layout: 'vertical',
    backgroundColor: palette.surfacePrimary,
    paddingTop: '20px',
    paddingBottom: '16px',
    paddingStart: '20px',
    paddingEnd: '20px',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: '❖',
        size: 'sm',
        color: palette.accentGoldSoft,
        align: 'center',
      },
      {
        type: 'text',
        text: content.cardTitle,
        size: 'xl',
        weight: 'bold',
        color: palette.textPrimary,
        align: 'center',
        margin: 'xs',
        wrap: true,
      },
      {
        type: 'box',
        layout: 'horizontal',
        backgroundColor: palette.surfaceSecondary,
        borderColor: palette.accentBorder,
        borderWidth: '1px',
        cornerRadius: 'xl',
        paddingTop: '4px',
        paddingBottom: '4px',
        paddingStart: '14px',
        paddingEnd: '14px',
        margin: 'sm',
        contents: [
          {
            type: 'text',
            text: content.yearPrefix,
            size: 'xxs',
            weight: 'bold',
            color: palette.accentGold,
            align: 'center',
          },
        ],
      },
    ],
  };

  const plaqueContents: FlexComponent[] = [];
  if (content.recipientLine) {
    plaqueContents.push({
      type: 'text',
      text: content.recipientLine,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    });
    plaqueContents.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'md',
    });
  }

  plaqueContents.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    align: 'center',
    wrap: true,
    lineSpacing: '8px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  if (content.closingText || content.senderName) {
    plaqueContents.push({
      type: 'separator',
      color: palette.separatorColor,
      margin: 'lg',
    });
  }
  if (content.closingText) {
    plaqueContents.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      align: 'center',
      margin: 'lg',
      wrap: true,
    });
  }
  if (content.senderName) {
    plaqueContents.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.textPrimary,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    plaqueContents.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: 'WITH WARMEST WISHES FOR A PROSPEROUS NEW YEAR',
      size: 'xxs',
      color: palette.textMuted,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    header,
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '18px',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: palette.surfaceCard,
          borderColor: palette.accentBorder,
          borderWidth: '1px',
          cornerRadius: 'md',
          paddingAll: '20px',
          contents: plaqueContents,
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceSecondary,
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '18px',
      paddingEnd: '18px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 4: Emerald & Gold
 * Structure: Hero at top -> Left Gold Year Monogram Box + Right Title Band -> Framed Jade Velvet Blessing Box -> Right-Aligned Signature
 */
function buildEmeraldGoldBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('emerald-gold');

  const innerCardContents: FlexComponent[] = [];
  if (content.recipientLine) {
    innerCardContents.push({
      type: 'text',
      text: content.recipientLine,
      size: 'md',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  innerCardContents.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '8px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'box',
      layout: 'horizontal',
      spacing: 'md',
      alignItems: 'center',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '72px',
          backgroundColor: palette.surfaceSecondary,
          borderColor: palette.accentGold,
          borderWidth: '1px',
          cornerRadius: 'md',
          paddingTop: '8px',
          paddingBottom: '8px',
          paddingStart: '6px',
          paddingEnd: '6px',
          alignItems: 'center',
          justifyContent: 'center',
          contents: [
            {
              type: 'text',
              text: content.yearDisplay === '2027' ? 'YEAR' : 'พ.ศ.',
              size: 'xxs',
              color: palette.accentGoldSoft,
              align: 'center',
            },
            {
              type: 'text',
              text: content.yearDisplay,
              size: 'md',
              weight: 'bold',
              color: palette.accentGold,
              align: 'center',
            },
          ],
        },
        {
          type: 'box',
          layout: 'vertical',
          flex: 1,
          contents: [
            {
              type: 'text',
              text: content.cardTitle,
              size: 'lg',
              weight: 'bold',
              color: palette.textPrimary,
              wrap: true,
            },
            {
              type: 'text',
              text: 'คำอำนวยพรอันเป็นสิริมงคล',
              size: 'xs',
              color: palette.accentGoldSoft,
              margin: 'xs',
              wrap: true,
            },
          ],
        },
      ],
    },
    {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: '18px',
      margin: 'lg',
      contents: innerCardContents,
    },
  ];

  if (content.closingText) {
    bodyContents.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      align: 'end',
      margin: 'xl',
      wrap: true,
    });
  }
  if (content.senderName) {
    bodyContents.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      align: 'end',
      margin: content.closingText ? 'xs' : 'xl',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    bodyContents.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      align: 'end',
      margin: 'xs',
      wrap: true,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  ${content.yearTag}  ✦`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '20px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#061B15',
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 5: Thai Elegant
 * Structure: Royal Thai Maroon Ceremonial Header -> Thai Gold Silk Hero -> High-Contrast Warm Ivory Inscription Plaque with Double-Weight Gold Border -> Royal Footer
 */
function buildThaiElegantBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('thai-elegant');

  const header: FlexBox = {
    type: 'box',
    layout: 'vertical',
    backgroundColor: palette.surfacePrimary,
    paddingTop: '16px',
    paddingBottom: '14px',
    paddingStart: '18px',
    paddingEnd: '18px',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: '❖  ───────  ❖',
        size: 'xs',
        color: palette.accentGold,
        align: 'center',
      },
      {
        type: 'text',
        text: content.cardTitle,
        size: 'xl',
        weight: 'bold',
        color: '#FCEAC0',
        align: 'center',
        margin: 'xs',
        wrap: true,
      },
      {
        type: 'text',
        text: `ศุภวาระดิถีขึ้นปีใหม่ ${content.yearPrefix}`,
        size: 'xs',
        color: palette.accentGold,
        align: 'center',
        margin: 'xs',
        wrap: true,
      },
    ],
  };

  const inscriptionContents: FlexComponent[] = [
    {
      type: 'text',
      text: '✦',
      size: 'sm',
      color: '#9E7328',
      align: 'center',
    },
  ];

  if (content.recipientLine) {
    inscriptionContents.push({
      type: 'text',
      text: content.recipientLine,
      size: 'md',
      weight: 'bold',
      color: '#6B1C2B',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  inscriptionContents.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textPrimary,
    align: 'center',
    wrap: true,
    lineSpacing: '8px',
    margin: 'md',
  });

  if (content.closingText || content.senderName) {
    inscriptionContents.push({
      type: 'separator',
      color: '#DEC58E',
      margin: 'lg',
    });
  }
  if (content.closingText) {
    inscriptionContents.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: '#6E5544',
      align: 'center',
      margin: 'lg',
      wrap: true,
    });
  }
  if (content.senderName) {
    inscriptionContents.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: '#6B1C2B',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    inscriptionContents.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: '#6E5544',
      align: 'center',
      margin: 'xs',
      wrap: true,
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `สิริมงคลรับปีใหม่  •  ${content.yearPrefix}`,
      size: 'xxs',
      color: palette.accentGold,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    header,
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '16px',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: palette.surfaceCard,
          borderColor: palette.accentBorder,
          borderWidth: 'medium',
          cornerRadius: 'md',
          paddingAll: '18px',
          contents: inscriptionContents,
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#210910',
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '18px',
      paddingEnd: '18px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Theme 6: Modern Celebration
 * Structure: Fireworks Hero at top -> Champagne Gold Pill Badge + Bold Modern Title -> Elevated Spotlight Message Card -> Modern Left-Bar Signature Row
 */
function buildModernCelebrationBubble(content: NormalizedCardContent): FlexBubble {
  const { palette } = getThemeDefinition('modern-celebration');

  const spotlightContents: FlexComponent[] = [];
  if (content.recipientLine) {
    spotlightContents.push({
      type: 'text',
      text: `◆  ${content.recipientLine}`,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      wrap: true,
    });
  }
  spotlightContents.push({
    type: 'text',
    text: content.message,
    size: 'sm',
    color: palette.textSecondary,
    wrap: true,
    lineSpacing: '8px',
    margin: content.recipientLine ? 'md' : 'none',
  });

  const bodyContents: FlexComponent[] = [
    {
      type: 'box',
      layout: 'horizontal',
      alignItems: 'center',
      spacing: 'sm',
      contents: [
        {
          type: 'box',
          layout: 'horizontal',
          backgroundColor: palette.accentGold,
          cornerRadius: 'xl',
          paddingTop: '3px',
          paddingBottom: '3px',
          paddingStart: '12px',
          paddingEnd: '12px',
          flex: 0,
          contents: [
            {
              type: 'text',
              text: content.yearDisplay,
              size: 'xs',
              weight: 'bold',
              color: palette.surfacePrimary,
            },
          ],
        },
        {
          type: 'text',
          text: 'CELEBRATING THE NEW YEAR',
          size: 'xxs',
          color: palette.textMuted,
          flex: 1,
          wrap: true,
        },
      ],
    },
    {
      type: 'text',
      text: content.cardTitle,
      size: 'xl',
      weight: 'bold',
      color: palette.textPrimary,
      margin: 'md',
      wrap: true,
    },
    {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfaceCard,
      borderColor: palette.accentBorder,
      borderWidth: '1px',
      cornerRadius: 'lg',
      paddingAll: '18px',
      margin: 'lg',
      contents: spotlightContents,
    },
  ];

  const sigTextItems: FlexText[] = [];
  if (content.closingText) {
    sigTextItems.push({
      type: 'text',
      text: content.closingText,
      size: 'xs',
      color: palette.textMuted,
      wrap: true,
    });
  }
  if (content.senderName) {
    sigTextItems.push({
      type: 'text',
      text: content.senderName,
      size: 'sm',
      weight: 'bold',
      color: palette.accentGold,
      margin: content.closingText ? 'xs' : 'none',
      wrap: true,
    });
  }
  if (content.senderTitle) {
    sigTextItems.push({
      type: 'text',
      text: content.senderTitle,
      size: 'xxs',
      color: palette.textMuted,
      margin: 'xs',
      wrap: true,
    });
  }

  if (sigTextItems.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      spacing: 'md',
      margin: 'xl',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          width: '2px',
          backgroundColor: palette.accentGold,
          contents: [{ type: 'filler' }],
        },
        {
          type: 'box',
          layout: 'vertical',
          flex: 1,
          contents: sigTextItems,
        },
      ],
    });
  }

  const footerContents: FlexComponent[] = [
    {
      type: 'text',
      text: `✦  HAPPY NEW YEAR ${content.yearDisplay}  ✦`,
      size: 'xxs',
      color: palette.accentGoldSoft,
      align: 'center',
      wrap: true,
    },
  ];
  const btn = buildActionButton(content.actionButton, palette.buttonBg);
  if (btn) footerContents.push(btn);

  return {
    type: 'bubble',
    size: 'mega',
    hero: buildHeroImage(content.imageUrl, palette.surfacePrimary),
    body: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: palette.surfacePrimary,
      paddingAll: '20px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#0E1222',
      paddingTop: '12px',
      paddingBottom: '14px',
      paddingStart: '20px',
      paddingEnd: '20px',
      contents: footerContents,
    },
    styles: {
      footer: {
        separator: true,
        separatorColor: palette.separatorColor,
      },
    },
  };
}

/**
 * Generates a LINE Messaging API-compliant Flex Message object from card editor state.
 * Pure, deterministic utility decoupled from UI components.
 */
export function generateFlexMessage(
  card: GreetingCardData,
  options?: FlexGeneratorOptions,
): FlexMessage {
  const content = normalizeCardContent(card, options);

  let bubble: FlexBubble;
  switch (card.themeId) {
    case 'royal-ivory-arch-animated': {
      const bgFlowUrl = resolveThemeAssetUrl('/assets/cards/royal-ivory-bg-flow-v3.png', {
        publicOrigin: options?.publicOrigin,
        forPreview: options?.forLocalPreview,
      }).url;
      const armSaluteUrl = resolveThemeAssetUrl('/assets/cards/royal-ivory-arm-v3.png', {
        publicOrigin: options?.publicOrigin,
        forPreview: options?.forLocalPreview,
      }).url;
      const starsUrl = resolveThemeAssetUrl('/assets/cards/royal-ivory-stars-v3.png', {
        publicOrigin: options?.publicOrigin,
        forPreview: options?.forLocalPreview,
      }).url;
      bubble = buildRoyalIvoryArchSaluteBubble(content, [bgFlowUrl, armSaluteUrl, starsUrl]);
      break;
    }
    case 'royal-ivory-arch-salute':
      bubble = buildRoyalIvoryArchSaluteBubble(content);
      break;
    case 'royal-thai-crimson-salute':
      bubble = buildRoyalThaiCalligraphySaluteBubble('royal-thai-crimson-salute', content);
      break;
    case 'royal-thai-navy-salute':
      bubble = buildRoyalThaiCalligraphySaluteBubble('royal-thai-navy-salute', content);
      break;
    case 'formal-navy-salute':
      bubble = buildFormalNavySaluteBubble(content);
      break;
    case 'formal-crimson-standing':
      bubble = buildFormalCrimsonStandingBubble(content);
      break;
    case 'formal-ivory-salute':
      bubble = buildFormalIvorySaluteBubble(content);
      break;
    case 'formal-emerald-hero':
      bubble = buildFormalEmeraldHeroBubble(content);
      break;
    case 'theme-police':
      bubble = buildThemePoliceBubble(content);
      break;
    case 'theme-golfer':
      bubble = buildThemeGolferBubble(content);
      break;
    case 'theme-adventurer':
      bubble = buildThemeAdventurerBubble(content);
      break;
    case 'seamless-colorful':
      bubble = buildSeamlessColorfulBubble(content);
      break;
    case 'seamless-luxury':
      bubble = buildSeamlessLuxuryBubble(content);
      break;
    case 'portrait-smart-casual':
      bubble = buildPortraitSmartCasualBubble(content);
      break;
    case 'portrait-split-smart':
      bubble = buildPortraitSplitSmartBubble(content);
      break;
    case 'portrait-navy-gold':
      bubble = buildPortraitNavyGoldBubble(content);
      break;
    case 'portrait-royal-thai':
      bubble = buildPortraitRoyalThaiBubble(content);
      break;
    case 'midnight-navy-gold':
      bubble = buildMidnightNavyGoldBubble(content);
      break;
    case 'black-gold':
      bubble = buildBlackGoldBubble(content);
      break;
    case 'ivory-gold':
      bubble = buildIvoryGoldBubble(content);
      break;
    case 'emerald-gold':
      bubble = buildEmeraldGoldBubble(content);
      break;
    case 'thai-elegant':
      bubble = buildThaiElegantBubble(content);
      break;
    case 'modern-celebration':
      bubble = buildModernCelebrationBubble(content);
      break;
    default:
      bubble = buildRoyalIvoryArchSaluteBubble(content);
      break;
  }

  bubble.size = card.bubbleSize ?? 'giga';

  // Strip undefined properties cleanly so exported JSON is spotless
  const cleanBubble = JSON.parse(JSON.stringify(bubble)) as FlexBubble;

  return {
    type: 'flex',
    altText: buildAltText(content),
    contents: cleanBubble,
  };
}
