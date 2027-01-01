/**
 * Strict TypeScript definitions conforming to LINE Messaging API Flex Message specification.
 * Contains ONLY properties supported by LINE Flex Message (no HTML or CSS properties).
 */

export type FlexSpacing = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type FlexSize =
  | 'xxs'
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | 'xxl'
  | '3xl'
  | '4xl'
  | '5xl';
export type FlexBubbleSize = 'nano' | 'micro' | 'deca' | 'hecto' | 'kilo' | 'mega' | 'giga';
export type FlexCornerRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type FlexBorderWidth = 'none' | 'light' | 'normal' | 'medium' | 'semi-bold' | 'bold';

export interface FlexUriAction {
  type: 'uri';
  label: string;
  uri: string;
}

export interface FlexText {
  type: 'text';
  text: string;
  flex?: number;
  margin?: FlexSpacing;
  size?: FlexSize | `${number}px`;
  align?: 'start' | 'end' | 'center';
  gravity?: 'top' | 'bottom' | 'center';
  wrap?: boolean;
  lineSpacing?: `${number}px`;
  maxLines?: number;
  weight?: 'regular' | 'bold';
  color?: string;
  style?: 'normal' | 'italic';
  decoration?: 'none' | 'underline' | 'line-through';
  adjustMode?: 'shrink-to-fit';
}

export interface FlexImage {
  type: 'image';
  url: string;
  animated?: boolean;
  flex?: number;
  margin?: FlexSpacing;
  align?: 'start' | 'end' | 'center';
  gravity?: 'top' | 'bottom' | 'center';
  size?: FlexSize | 'full' | `${number}px` | `${number}%`;
  aspectRatio?: string;
  aspectMode?: 'cover' | 'fit';
  backgroundColor?: string;
  position?: 'relative' | 'absolute';
  offsetTop?: FlexSpacing | `${number}px` | `${number}%`;
  offsetBottom?: FlexSpacing | `${number}px` | `${number}%`;
  offsetStart?: FlexSpacing | `${number}px` | `${number}%`;
  offsetEnd?: FlexSpacing | `${number}px` | `${number}%`;
  action?: FlexUriAction;
}

export interface FlexSeparator {
  type: 'separator';
  margin?: FlexSpacing;
  color?: string;
}

export interface FlexButton {
  type: 'button';
  action: FlexUriAction;
  flex?: number;
  margin?: FlexSpacing;
  height?: 'sm' | 'md';
  style?: 'link' | 'primary' | 'secondary';
  color?: string;
  gravity?: 'top' | 'bottom' | 'center';
  adjustMode?: 'shrink-to-fit';
}

export interface FlexFiller {
  type: 'filler';
  flex?: number;
}

export type FlexComponent =
  | FlexBox
  | FlexText
  | FlexImage
  | FlexSeparator
  | FlexButton
  | FlexFiller;

export interface FlexLinearGradient {
  type: 'linearGradient';
  angle: string;
  startColor: string;
  endColor: string;
  centerColor?: string;
  centerPosition?: `${number}%`;
}

export interface FlexBox {
  type: 'box';
  layout: 'horizontal' | 'vertical' | 'baseline';
  contents: FlexComponent[];
  flex?: number;
  spacing?: FlexSpacing;
  margin?: FlexSpacing;
  width?: `${number}px` | `${number}%`;
  height?: `${number}px` | `${number}%`;
  backgroundColor?: string;
  background?: FlexLinearGradient;
  borderColor?: string;
  borderWidth?: FlexBorderWidth | `${number}px`;
  cornerRadius?: FlexCornerRadius | `${number}px`;
  paddingAll?: FlexSpacing | `${number}px`;
  paddingTop?: FlexSpacing | `${number}px`;
  paddingBottom?: FlexSpacing | `${number}px`;
  paddingStart?: FlexSpacing | `${number}px`;
  paddingEnd?: FlexSpacing | `${number}px`;
  justifyContent?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  alignItems?: 'flex-start' | 'center' | 'flex-end';
  position?: 'relative' | 'absolute';
  offsetTop?: FlexSpacing | `${number}px` | `${number}%`;
  offsetBottom?: FlexSpacing | `${number}px` | `${number}%`;
  offsetStart?: FlexSpacing | `${number}px` | `${number}%`;
  offsetEnd?: FlexSpacing | `${number}px` | `${number}%`;
  action?: FlexUriAction;
}

export interface FlexBlockStyle {
  backgroundColor?: string;
  separator?: boolean;
  separatorColor?: string;
}

export interface FlexBubbleStyles {
  header?: FlexBlockStyle;
  hero?: FlexBlockStyle;
  body?: FlexBlockStyle;
  footer?: FlexBlockStyle;
}

export interface FlexBubble {
  type: 'bubble';
  size?: FlexBubbleSize;
  direction?: 'ltr' | 'rtl';
  header?: FlexBox;
  hero?: FlexImage | FlexBox;
  body?: FlexBox;
  footer?: FlexBox;
  styles?: FlexBubbleStyles;
  action?: FlexUriAction;
}

export interface FlexMessage {
  type: 'flex';
  altText: string;
  contents: FlexBubble;
}
