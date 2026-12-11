import type { FontScale, ThemeId, ThemeTokens, TuningOptions } from '../types/editorial';

// IMPORTANT: Always use single quotes inside font-family stacks so they are 100% safe inside HTML style="..." attributes!
const SERIF_STACK =
  "'Songti SC', 'STSong', 'Noto Serif SC', 'Source Han Serif SC', Georgia, 'Times New Roman', serif";
const KAITI_STACK =
  "'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', 'Noto Serif SC', Georgia, serif";
const SANS_STACK =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', 'Helvetica Neue', sans-serif";
const DISPLAY_SANS_STACK =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', 'Helvetica Neue', sans-serif";
const MONO_STACK =
  "'SF Mono', ui-monospace, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";

export const QUOTE_KAITI_FONT = KAITI_STACK;

export const THEMES: Record<ThemeId, ThemeTokens> = {
  editorial: {
    id: 'editorial',
    name: '素刊 · 专栏',
    subtitle: 'Editorial',
    reference: '灵感源自 Every & 经典评论期刊',
    description: '纯粹出版秩序：高对比宋体大标题与利落无衬线正文，靠精准留白、缩进与字号阶梯立住气场，零多余框线。',
    paperBg: '#FDFDFB',
    surfaceBg: '#F6F5F0',
    borderColor: '#E8E6DF',
    hairlineColor: '#D6D3CA',
    inkPrimary: '#1D1C1A',
    inkSecondary: '#54524C',
    inkMuted: '#88857C',
    accentColor: '#1E3A5F',
    accentSoftBg: '#EEF2F7',
    codeBg: '#F5F4EF',
    displayFont: SERIF_STACK,
    bodySansFont: SANS_STACK,
    bodySerifFont: SERIF_STACK,
    monoFont: MONO_STACK,
    titleWeight: 700,
    titleLetterSpacing: '0.01em',
    titleLineHeight: 1.36,
    headingWeight: 700,
    headerAlign: 'left',
    useTopHairline: false,
    useSectionHairline: false,
    imageRadius: '2px',
    cardRadius: '2px',
    quoteStyleVariant: 'hairline',
    pullQuoteVariant: 'editorial-rules',
  },
  parchment: {
    id: 'parchment',
    name: '素刊 · 书卷',
    subtitle: 'Parchment',
    reference: '灵感源自 Anthropic News & 精装人文纸书',
    description: '护眼暖象牙纸面、温润人文宋体标题与陶土暖橘微点缀，如翻开一本安静耐读的精装人文书。',
    paperBg: '#FAF9F5',
    surfaceBg: '#F2F0E8',
    borderColor: '#E7E4DA',
    hairlineColor: '#DDD9CE',
    inkPrimary: '#242220',
    inkSecondary: '#58554F',
    inkMuted: '#8B877E',
    accentColor: '#B85D3B',
    accentSoftBg: '#F5EAE4',
    codeBg: '#F3F1EA',
    displayFont: SERIF_STACK,
    bodySansFont: SANS_STACK,
    bodySerifFont: SERIF_STACK,
    monoFont: MONO_STACK,
    titleWeight: 600,
    titleLetterSpacing: '0.015em',
    titleLineHeight: 1.38,
    headingWeight: 600,
    headerAlign: 'left',
    useTopHairline: false,
    useSectionHairline: false,
    imageRadius: '4px',
    cardRadius: '4px',
    quoteStyleVariant: 'parchment-card',
    pullQuoteVariant: 'parchment-tint',
  },
  gallery: {
    id: 'gallery',
    name: '素刊 · 画廊',
    subtitle: 'Gallery',
    reference: '灵感源自 OpenAI News & 瑞士美术馆画册',
    description: '纯粹画廊白与单一现代无衬线家族，用极致克制的字重对比与宽阔负空间营造瑞士现代主义秩序。',
    paperBg: '#FFFFFF',
    surfaceBg: '#F7F7F8',
    borderColor: '#ECECEF',
    hairlineColor: '#E4E4E8',
    inkPrimary: '#141414',
    inkSecondary: '#525257',
    inkMuted: '#86868B',
    accentColor: '#111111',
    accentSoftBg: '#F2F2F5',
    codeBg: '#F7F7F9',
    displayFont: DISPLAY_SANS_STACK,
    bodySansFont: SANS_STACK,
    bodySerifFont: SERIF_STACK,
    monoFont: MONO_STACK,
    titleWeight: 600,
    titleLetterSpacing: '-0.022em',
    titleLineHeight: 1.3,
    headingWeight: 600,
    headerAlign: 'center',
    useTopHairline: false,
    useSectionHairline: false,
    imageRadius: '4px',
    cardRadius: '4px',
    quoteStyleVariant: 'gallery-bar',
    pullQuoteVariant: 'gallery-minimal',
  },
};

export const THEME_LIST: ThemeTokens[] = [THEMES.editorial, THEMES.parchment, THEMES.gallery];

export interface ResolvedMetrics {
  bodySize: number;
  bodyLineHeight: number;
  bodyLetterSpacing: string;
  paragraphGap: number;
  titleSize: number;
  standfirstSize: number;
  h2Size: number;
  h3Size: number;
  pullQuoteSize: number;
  bodyFont: string;
}

export function resolveMetrics(theme: ThemeTokens, tuning: TuningOptions): ResolvedMetrics {
  const scaleMap: Record<
    FontScale,
    { body: number; lh: number; gap: number; title: number; h2: number; h3: number; pq: number }
  > = {
    compact: { body: 14, lh: 1.82, gap: 16, title: 21, h2: 16.5, h3: 14.5, pq: 16 },
    standard: { body: 15, lh: 1.88, gap: 19, title: 23, h2: 17.5, h3: 15.5, pq: 17 },
    relaxed: { body: 16, lh: 1.94, gap: 22, title: 25, h2: 19, h3: 16.5, pq: 18 },
  };

  const s = scaleMap[tuning.fontScale];
  const bodyFont = tuning.bodyFontStyle === 'serif' ? theme.bodySerifFont : theme.bodySansFont;

  return {
    bodySize: s.body,
    bodyLineHeight: s.lh,
    bodyLetterSpacing: tuning.bodyFontStyle === 'serif' ? '0.025em' : '0.03em',
    paragraphGap: s.gap,
    titleSize: s.title,
    standfirstSize: s.body - 1,
    h2Size: s.h2,
    h3Size: s.h3,
    pullQuoteSize: s.pq,
    bodyFont,
  };
}

export const DEFAULT_TUNING: TuningOptions = {
  fontScale: 'standard',
  bodyFontStyle: 'sans',
  quoteStyle: 'corner',
  enablePangu: true,
  enablePunctuationNorm: true,
  enableAutoFootnotes: true,
  showSectionNumbers: true,
  customKicker: '',
  customByline: '',
};
