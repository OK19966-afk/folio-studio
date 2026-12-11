import type { QuoteStyle, TuningOptions } from '../types/editorial';

const CJK = '[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]';
const LATIN_OR_DIGIT = '[A-Za-z0-9]';

/**
 * Apply Pangu spacing (盘古之白) between CJK characters and Latin letters/digits,
 * carefully preserving inline code, URLs, and Markdown link targets.
 */
export function applyPanguSpacing(text: string): string {
  // Split around inline code and markdown links so we never corrupt URLs or code
  const tokenRegex = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g;
  const parts = text.split(tokenRegex);

  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        // Inside markdown link label `[label](url)`, apply spacing only to label
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return `[${panguPlain(linkMatch[1])}](${linkMatch[2]})`;
        }
        return part;
      }
      return panguPlain(part);
    })
    .join('');
}

function panguPlain(text: string): string {
  let out = text;
  // CJK followed by Latin/digit
  out = out.replace(new RegExp(`(${CJK})(${LATIN_OR_DIGIT})`, 'g'), '$1 $2');
  // Latin/digit followed by CJK
  out = out.replace(new RegExp(`(${LATIN_OR_DIGIT})(${CJK})`, 'g'), '$1 $2');
  // CJK followed by % or $ or # attached to numbers/words
  out = out.replace(new RegExp(`(${CJK})([@#\\$%])`, 'g'), '$1 $2');
  // % after digit followed by CJK: 20%的 -> 20% 的
  out = out.replace(new RegExp(`(%)(${CJK})`, 'g'), '$1 $2');
  return out;
}

/**
 * Normalize common CJK punctuation issues while protecting code and URLs.
 */
export function normalizeCjkPunctuation(text: string): string {
  const tokenRegex = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g;
  const parts = text.split(tokenRegex);

  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return `[${normalizePlainPunctuation(linkMatch[1])}](${linkMatch[2]})`;
        }
        return part;
      }
      return normalizePlainPunctuation(part);
    })
    .join('');
}

function normalizePlainPunctuation(text: string): string {
  let out = text;
  // Normalize ellipsis: ..., 。。。, …… -> ……
  out = out.replace(/\.{3,}/g, '……');
  out = out.replace(/。{2,}/g, '……');
  // Normalize em-dash between words/Chinese: -- or — -> ——
  out = out.replace(new RegExp(`(${CJK})\\s*--\\s*(${CJK})`, 'g'), '$1——$2');
  out = out.replace(/(?<!—)—(?!—)/g, '——');
  // Half-width punctuation directly after CJK -> full-width
  out = out.replace(new RegExp(`(${CJK})\\.(?![\\dA-Za-z.])`, 'g'), '$1。');
  out = out.replace(new RegExp(`(${CJK}),(?!\\s*\\d)`, 'g'), '$1，');
  out = out.replace(new RegExp(`(${CJK});`, 'g'), '$1；');
  out = out.replace(new RegExp(`(${CJK})\\?`, 'g'), '$1？');
  out = out.replace(new RegExp(`(${CJK})!`, 'g'), '$1！');
  out = out.replace(new RegExp(`(${CJK}):(?!//)`, 'g'), '$1：');
  // Remove extraneous spaces immediately before full-width punctuation
  out = out.replace(/\s+([，。；：？！、》」』】）])/g, '$1');
  // Remove extraneous spaces immediately after opening full-width punctuation
  out = out.replace(/([《「『【（])\s+/g, '$1');
  return out;
}

/**
 * Convert quotation marks between editorial corner quotes 「」/『』 and curly quotes “”/‘’.
 */
export function applyQuoteStyle(text: string, style: QuoteStyle): string {
  const tokenRegex = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g;
  const parts = text.split(tokenRegex);

  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return `[${transformQuotesPlain(linkMatch[1], style)}](${linkMatch[2]})`;
        }
        return part;
      }
      return transformQuotesPlain(part, style);
    })
    .join('');
}

function transformQuotesPlain(text: string, style: QuoteStyle): string {
  if (style === 'corner') {
    let out = text.replace(/“/g, '「').replace(/”/g, '」');
    out = out.replace(/‘/g, '『').replace(/’/g, '』');
    // Straight double quotes surrounding CJK text
    out = out.replace(/"([^"\n]*[\u4e00-\u9fff][^"\n]*)"/g, '「$1」');
    return out;
  } else {
    let out = text.replace(/「/g, '“').replace(/」/g, '”');
    out = out.replace(/『/g, '‘').replace(/』/g, '’');
    out = out.replace(/"([^"\n]*[\u4e00-\u9fff][^"\n]*)"/g, '“$1”');
    return out;
  }
}

/**
 * Run the full micro-typography pipeline on a prose string.
 */
export function runMicroTypography(text: string, tuning: TuningOptions): string {
  let out = text;
  if (tuning.enablePunctuationNorm) {
    out = normalizeCjkPunctuation(out);
  }
  out = applyQuoteStyle(out, tuning.quoteStyle);
  if (tuning.enablePangu) {
    out = applyPanguSpacing(out);
  }
  return out;
}

/**
 * Count CJK characters + Latin words accurately.
 */
export function countEditorialWords(text: string): number {
  const cleaned = text
    .replace(/^---[\s\S]*?---\n?/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`~_-]/g, ' ');

  const cjkMatches = cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  const latinMatches = cleaned
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ')
    .match(/[A-Za-z0-9]+/g);

  return (cjkMatches?.length ?? 0) + (latinMatches?.length ?? 0);
}

/**
 * Extract pure content characters for zero-edit fidelity checking in Structural Director mode.
 */
export function extractTextFingerprint(markdown: string): string {
  return markdown
    .replace(/^---[\s\S]*?---\n?/, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/:::pullquote[\s\S]*?:::/g, '')
    .replace(/^>\s*!.*$/gm, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^([一二三四五六七八九十]+[、.．]\s*|0?\d+[、.．]\s*)/gm, '')
    .replace(/[\s\p{P}\p{S}]/gu, '');
}
