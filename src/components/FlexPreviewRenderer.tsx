import React, { useState } from 'react';
import type {
  FlexBox,
  FlexBubble,
  FlexButton,
  FlexComponent,
  FlexImage,
  FlexMessage,
  FlexSeparator,
  FlexText,
} from '../lib/flex/types';

const SPACING_PX: Record<string, string> = {
  none: '0px',
  xs: '2px',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '20px',
};

const TEXT_SIZE_PX: Record<string, string> = {
  xxs: '11px',
  xs: '12px',
  sm: '13.5px',
  md: '15px',
  lg: '17px',
  xl: '20px',
  xxl: '24px',
  '3xl': '28px',
  '4xl': '34px',
  '5xl': '42px',
};

const CORNER_RADIUS_PX: Record<string, string> = {
  none: '0px',
  xs: '2px',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '20px',
};

const BORDER_WIDTH_PX: Record<string, string> = {
  none: '0px',
  light: '0.5px',
  normal: '1px',
  medium: '2px',
  'semi-bold': '3px',
  bold: '4px',
};

function resolveDimension(
  val: string | undefined,
  map: Record<string, string>,
): string | undefined {
  if (!val) return undefined;
  return map[val] ?? val;
}

function resolveFlexProps(
  flex: number | undefined,
  hasFixedWidth = false,
): Pick<React.CSSProperties, 'flexGrow' | 'flexShrink' | 'flexBasis'> {
  if (flex === undefined) {
    return hasFixedWidth ? { flexShrink: 0 } : {};
  }
  if (flex === 0) {
    return { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' };
  }
  return { flexGrow: flex, flexShrink: hasFixedWidth ? 0 : 1, flexBasis: '0%' };
}

function resolveMarginStyle(
  margin: string | undefined,
  parentLayout: 'horizontal' | 'vertical' | 'baseline',
  index: number,
  parentSpacing: string | undefined,
): React.CSSProperties {
  if (index === 0) return {};
  const value = resolveDimension(margin ?? parentSpacing, SPACING_PX);
  if (!value || value === '0px') return {};
  if (parentLayout === 'vertical') {
    return { marginTop: value };
  }
  return { marginLeft: value };
}

function parseAspectRatio(ratio?: string): string {
  if (!ratio) return '16 / 9';
  const [w, h] = ratio.split(':');
  if (w && h && !Number.isNaN(Number(w)) && !Number.isNaN(Number(h))) {
    return `${w} / ${h}`;
  }
  return '16 / 9';
}

function FlexImageNode({
  image,
  isHero,
  previewAssetOverrideUrl,
}: {
  image: FlexImage;
  isHero?: boolean;
  previewAssetOverrideUrl?: string | null;
}) {
  const assetsMarker = '/assets/cards/';
  const markerIdx = image.url.indexOf(assetsMarker);
  const effectiveUrl =
    previewAssetOverrideUrl && markerIdx !== -1
      ? image.url.slice(markerIdx)
      : image.url;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasError = failedUrl === effectiveUrl;

  return (
    <div
      style={{
        width: image.size === 'full' || isHero ? '100%' : image.size ?? '100%',
        aspectRatio: parseAspectRatio(image.aspectRatio),
        backgroundColor: image.animated ? 'transparent' : image.backgroundColor ?? '#111827',
        overflow: 'hidden',
        position: 'relative',
        pointerEvents: image.animated ? 'none' : undefined,
      }}
    >
      {hasError ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900/90 px-4 text-center text-xs text-slate-300">
          <span className="font-medium text-amber-300">ไม่สามารถโหลดรูปภาพตัวอย่างได้</span>
          <span className="mt-1 line-clamp-1 max-w-full break-all text-[10px] text-slate-400">
            {effectiveUrl}
          </span>
        </div>
      ) : (
        <img
          src={effectiveUrl}
          alt="Greeting card artwork"
          onError={() => setFailedUrl(effectiveUrl)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: image.aspectMode === 'fit' ? 'contain' : 'cover',
            objectPosition: image.gravity === 'top' ? 'center top' : 'center center',
            display: 'block',
          }}
        />
      )}
    </div>
  );
}

function FlexTextNode({
  node,
  marginStyle,
}: {
  node: FlexText;
  marginStyle: React.CSSProperties;
}) {
  const fontSize = resolveDimension(node.size, TEXT_SIZE_PX) ?? '14px';
  const extraLineSpacing = node.lineSpacing ? Number.parseFloat(node.lineSpacing) : 0;
  const basePx = Number.parseFloat(fontSize) || 14;
  const lineHeight = extraLineSpacing > 0 ? `${basePx + extraLineSpacing + 3}px` : '1.48';

  const alignMap: Record<string, React.CSSProperties['textAlign']> = {
    start: 'left',
    center: 'center',
    end: 'right',
  };

  const isHeading =
    node.weight === 'bold' &&
    (node.size === 'lg' ||
      node.size === 'xl' ||
      node.size === 'xxl' ||
      node.size === '3xl' ||
      node.size === '4xl');

  return (
    <div
      style={{
        ...marginStyle,
        ...resolveFlexProps(node.flex),
        fontFamily: isHeading
          ? "'Charm', 'Noto Serif Thai', Georgia, serif"
          : "'Noto Serif Thai', 'Prompt', -apple-system, BlinkMacSystemFont, sans-serif",
        fontSize,
        fontWeight: node.weight === 'bold' ? 600 : 400,
        letterSpacing: isHeading ? '0.015em' : '0.005em',
        color: node.color ?? '#111111',
        textAlign: node.align ? alignMap[node.align] : 'left',
        fontStyle: node.style ?? 'normal',
        textDecoration: node.decoration ?? 'none',
        lineHeight,
        whiteSpace: node.wrap ? 'pre-wrap' : 'nowrap',
        overflow: node.wrap ? 'visible' : 'hidden',
        textOverflow: node.wrap ? 'clip' : 'ellipsis',
        overflowWrap: 'break-word',
        wordBreak: 'normal',
        minWidth: 0,
      }}
    >
      {node.text}
    </div>
  );
}

function FlexSeparatorNode({
  node,
  marginStyle,
  parentLayout,
}: {
  node: FlexSeparator;
  marginStyle: React.CSSProperties;
  parentLayout: 'horizontal' | 'vertical' | 'baseline';
}) {
  const isVerticalParent = parentLayout === 'vertical';
  return (
    <div
      style={{
        ...marginStyle,
        backgroundColor: node.color ?? '#E2E8F0',
        height: isVerticalParent ? '1px' : 'auto',
        width: isVerticalParent ? '100%' : '1px',
        alignSelf: 'stretch',
        flexShrink: 0,
      }}
    />
  );
}

function FlexButtonNode({
  node,
  marginStyle,
}: {
  node: FlexButton;
  marginStyle: React.CSSProperties;
}) {
  const isPrimary = node.style === 'primary';
  const isSecondary = node.style === 'secondary';
  const bgColor = isPrimary
    ? node.color ?? '#06C755'
    : isSecondary
      ? node.color ?? '#E2E8F0'
      : 'transparent';
  const textColor = isPrimary ? '#FFFFFF' : isSecondary ? '#1E293B' : node.color ?? '#2563EB';

  return (
    <a
      href={node.action.uri}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        ...marginStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: node.height === 'sm' ? '38px' : '44px',
        borderRadius: '8px',
        backgroundColor: bgColor,
        color: textColor,
        fontSize: '13.5px',
        fontWeight: 600,
        textDecoration: 'none',
        padding: '0 14px',
        width: '100%',
      }}
    >
      <span className="truncate">{node.action.label}</span>
    </a>
  );
}

function resolveLinearGradient(bg: FlexBox['background']): string | undefined {
  if (!bg || bg.type !== 'linearGradient') return undefined;
  if (bg.centerColor) {
    return `linear-gradient(${bg.angle}, ${bg.startColor}, ${bg.centerColor} ${bg.centerPosition ?? '50%'}, ${bg.endColor})`;
  }
  return `linear-gradient(${bg.angle}, ${bg.startColor}, ${bg.endColor})`;
}

function FlexBoxNode({
  box,
  marginStyle = {},
  previewAssetOverrideUrl,
}: {
  box: FlexBox;
  marginStyle?: React.CSSProperties;
  previewAssetOverrideUrl?: string | null;
}) {
  const isHorizontal = box.layout === 'horizontal' || box.layout === 'baseline';
  const paddingAll = resolveDimension(box.paddingAll, SPACING_PX);
  const borderWidth = resolveDimension(box.borderWidth, BORDER_WIDTH_PX);

  const isAbsolute = box.position === 'absolute';
  const boxStyle: React.CSSProperties = {
    ...(isAbsolute ? {} : marginStyle),
    position: isAbsolute ? 'absolute' : 'relative',
    top: isAbsolute ? resolveDimension(box.offsetTop, SPACING_PX) : undefined,
    bottom: isAbsolute ? resolveDimension(box.offsetBottom, SPACING_PX) : undefined,
    left: isAbsolute ? resolveDimension(box.offsetStart, SPACING_PX) : undefined,
    right: isAbsolute ? resolveDimension(box.offsetEnd, SPACING_PX) : undefined,
    display: 'flex',
    flexDirection: isHorizontal ? 'row' : 'column',
    ...resolveFlexProps(box.flex, Boolean(box.width)),
    width: box.width,
    height: box.height,
    backgroundColor: box.backgroundColor,
    backgroundImage: resolveLinearGradient(box.background),
    borderColor: box.borderColor,
    borderWidth: borderWidth,
    borderStyle: borderWidth && borderWidth !== '0px' ? 'solid' : undefined,
    borderRadius: resolveDimension(box.cornerRadius, CORNER_RADIUS_PX),
    padding: paddingAll,
    paddingTop: resolveDimension(box.paddingTop, SPACING_PX) ?? paddingAll,
    paddingBottom: resolveDimension(box.paddingBottom, SPACING_PX) ?? paddingAll,
    paddingLeft: resolveDimension(box.paddingStart, SPACING_PX) ?? paddingAll,
    paddingRight: resolveDimension(box.paddingEnd, SPACING_PX) ?? paddingAll,
    justifyContent: box.justifyContent,
    alignItems:
      box.layout === 'baseline'
        ? 'baseline'
        : box.alignItems ?? (isHorizontal ? 'stretch' : 'stretch'),
    minWidth: 0,
    boxSizing: 'border-box',
  };

  return (
    <div style={boxStyle}>
      {box.contents.map((child, idx) => (
        <FlexComponentNode
          key={idx}
          component={child}
          index={idx}
          parentLayout={box.layout}
          parentSpacing={box.spacing}
          previewAssetOverrideUrl={previewAssetOverrideUrl}
        />
      ))}
    </div>
  );
}

function FlexComponentNode({
  component,
  index,
  parentLayout,
  parentSpacing,
  previewAssetOverrideUrl,
}: {
  component: FlexComponent;
  index: number;
  parentLayout: 'horizontal' | 'vertical' | 'baseline';
  parentSpacing?: string;
  previewAssetOverrideUrl?: string | null;
}) {
  const marginStyle = resolveMarginStyle(
    'margin' in component ? component.margin : undefined,
    parentLayout,
    index,
    parentSpacing,
  );

  switch (component.type) {
    case 'box':
      return (
        <FlexBoxNode
          box={component}
          marginStyle={marginStyle}
          previewAssetOverrideUrl={previewAssetOverrideUrl}
        />
      );
    case 'text':
      return <FlexTextNode node={component} marginStyle={marginStyle} />;
    case 'image':
      return (
        <div style={{ ...marginStyle, ...resolveFlexProps(component.flex) }}>
          <FlexImageNode
            image={component}
            previewAssetOverrideUrl={previewAssetOverrideUrl}
          />
        </div>
      );
    case 'separator':
      return (
        <FlexSeparatorNode
          node={component}
          marginStyle={marginStyle}
          parentLayout={parentLayout}
        />
      );
    case 'button':
      return <FlexButtonNode node={component} marginStyle={marginStyle} />;
    case 'filler':
      return <div style={{ flex: component.flex ?? 1 }} />;
    default:
      return null;
  }
}

export interface FlexPreviewRendererProps {
  message: FlexMessage;
  /** Optional local override URL for theme hero images when previewing on localhost */
  previewHeroOverrideUrl?: string | null;
}

/**
 * Renders a LINE Flex Message Bubble directly from the exact FlexMessage JSON payload.
 * Guarantees the Live Preview reflects the real Flex JSON structure 1:1.
 */
export const FlexPreviewRenderer: React.FC<FlexPreviewRendererProps> = ({
  message,
  previewHeroOverrideUrl,
}) => {
  const bubble: FlexBubble = message.contents;
  const styles = bubble.styles;

  const heroNode =
    bubble.hero && bubble.hero.type === 'image' && previewHeroOverrideUrl
      ? { ...bubble.hero, url: previewHeroOverrideUrl }
      : bubble.hero;

  return (
    <div
      lang="th"
      data-testid="flex-bubble-preview"
      className="w-full overflow-hidden rounded-[17px] shadow-[0_12px_32px_rgba(0,0,0,0.28)]"
      style={{
        backgroundColor: bubble.body?.backgroundColor ?? '#FFFFFF',
        fontFamily: "'Prompt', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {bubble.header && (
        <div
          style={{
            backgroundColor: styles?.header?.backgroundColor,
          }}
        >
          <FlexBoxNode box={bubble.header} previewAssetOverrideUrl={previewHeroOverrideUrl} />
        </div>
      )}

      {heroNode && (
        <div
          style={{
            borderTop: styles?.hero?.separator
              ? `1px solid ${styles.hero.separatorColor ?? '#E2E8F0'}`
              : undefined,
          }}
        >
          {heroNode.type === 'image' ? (
            <FlexImageNode
              image={heroNode}
              isHero
              previewAssetOverrideUrl={previewHeroOverrideUrl}
            />
          ) : (
            <FlexBoxNode box={heroNode} previewAssetOverrideUrl={previewHeroOverrideUrl} />
          )}
        </div>
      )}

      {bubble.body && (
        <div
          style={{
            backgroundColor: styles?.body?.backgroundColor,
            borderTop: styles?.body?.separator
              ? `1px solid ${styles.body.separatorColor ?? '#E2E8F0'}`
              : undefined,
          }}
        >
          <FlexBoxNode box={bubble.body} previewAssetOverrideUrl={previewHeroOverrideUrl} />
        </div>
      )}

      {bubble.footer && (
        <div
          style={{
            backgroundColor: styles?.footer?.backgroundColor,
            borderTop: styles?.footer?.separator
              ? `1px solid ${styles.footer.separatorColor ?? '#E2E8F0'}`
              : undefined,
          }}
        >
          <FlexBoxNode box={bubble.footer} previewAssetOverrideUrl={previewHeroOverrideUrl} />
        </div>
      )}
    </div>
  );
};
