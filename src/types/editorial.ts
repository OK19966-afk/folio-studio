export type ThemeId = 'editorial' | 'parchment' | 'gallery';

export type FontScale = 'compact' | 'standard' | 'relaxed';
export type BodyFontStyle = 'sans' | 'serif';
export type QuoteStyle = 'corner' | 'curly';
export type ExportChannel = 'wechat' | 'xhs' | 'pdf' | 'markdown';
export type DirectorMode = 'structural' | 'editor';
export type AIProviderType = 'offline' | 'openai' | 'ollama';

export interface TuningOptions {
  fontScale: FontScale;
  bodyFontStyle: BodyFontStyle;
  quoteStyle: QuoteStyle;
  enablePangu: boolean;
  enablePunctuationNorm: boolean;
  enableAutoFootnotes: boolean;
  showSectionNumbers: boolean;
  customKicker: string;
  customByline: string;
}

export interface DocumentFrontmatter {
  title?: string;
  kicker?: string;
  standfirst?: string;
  author?: string;
  date?: string;
  issue?: string;
  theme?: ThemeId;
}

export interface FootnoteItem {
  index: number;
  label: string;
  url: string;
}

export interface InlineSegment {
  type: 'text' | 'bold' | 'italic' | 'code' | 'link' | 'highlight' | 'footnoteRef';
  content: string;
  url?: string;
  footnoteIndex?: number;
}

export type EditorialBlock =
  | {
      type: 'heading';
      level: 2 | 3;
      text: string;
      sectionNumber?: string;
      lineNumber: number;
    }
  | {
      type: 'paragraph';
      segments: InlineSegment[];
      rawText: string;
      charCount: number;
      isLongParagraph: boolean;
      lineNumber: number;
    }
  | {
      type: 'pullquote';
      text: string;
      attribution?: string;
      lineNumber: number;
    }
  | {
      type: 'blockquote';
      paragraphs: InlineSegment[][];
      lineNumber: number;
    }
  | {
      type: 'figure';
      src: string;
      caption: string;
      figureNumber: string;
      lineNumber: number;
    }
  | {
      type: 'list';
      ordered: boolean;
      items: InlineSegment[][];
      lineNumber: number;
    }
  | {
      type: 'code';
      language: string;
      code: string;
      lineNumber: number;
    }
  | {
      type: 'divider';
      lineNumber: number;
    };

export interface EditorialDocument {
  frontmatter: DocumentFrontmatter;
  title: string;
  kicker: string;
  standfirst: string;
  byline: string;
  date: string;
  blocks: EditorialBlock[];
  footnotes: FootnoteItem[];
  wordCount: number;
  readingMinutes: number;
  longParagraphLines: number[];
}

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  subtitle: string;
  reference: string;
  description: string;
  // Color palette
  paperBg: string;
  surfaceBg: string;
  borderColor: string;
  hairlineColor: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  accentColor: string;
  accentSoftBg: string;
  codeBg: string;
  // Typography
  displayFont: string;
  bodySansFont: string;
  bodySerifFont: string;
  monoFont: string;
  titleWeight: number;
  titleLetterSpacing: string;
  titleLineHeight: number;
  headingWeight: number;
  // Geometry & rhythm
  headerAlign: 'left' | 'center';
  useTopHairline: boolean;
  useSectionHairline: boolean;
  imageRadius: string;
  cardRadius: string;
  quoteStyleVariant: 'hairline' | 'parchment-card' | 'gallery-bar';
  pullQuoteVariant: 'editorial-rules' | 'parchment-tint' | 'gallery-minimal';
}

export interface XhsCardPage {
  index: number;
  total: number;
  kind: 'cover' | 'content' | 'pullquote';
  kicker: string;
  title?: string;
  standfirst?: string;
  byline?: string;
  blocks: EditorialBlock[];
  pullQuoteText?: string;
  pullQuoteAttribution?: string;
}

export interface AIProviderConfig {
  provider: AIProviderType;
  openaiBaseUrl: string;
  openaiApiKey: string;
  openaiModel: string;
  ollamaBaseUrl: string;
  ollamaModel: string;
}

export interface DirectorResult {
  formattedMarkdown: string;
  summary: string[];
  mode: DirectorMode;
  providerUsed: AIProviderType;
  fidelityVerified: boolean;
  fidelityNote: string;
}

export interface LocalFileEntry {
  name: string;
  path: string;
  updatedAt: number;
}
