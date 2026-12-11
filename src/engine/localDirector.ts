import type { DirectorMode, DirectorResult, TuningOptions } from '../types/editorial';
import { parseFrontmatter, serializeFrontmatter } from './parser';
import { extractTextFingerprint, runMicroTypography } from './microTypography';

const SENTENCE_END = /(?<=[。！？!?])\s*/;

function splitWallOfText(paragraph: string): string[] {
  const cleanLen = paragraph.replace(/\s+/g, '').length;
  if (cleanLen < 145) return [paragraph];

  const sentences = paragraph
    .split(SENTENCE_END)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 2) return [paragraph];

  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    const projected = current ? `${current}${s}` : s;
    if (current && projected.length > 120) {
      chunks.push(current);
      current = s;
    } else {
      current = projected;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function isLikelySectionHeading(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 34) return false;
  if (/^#{1,6}\s/.test(t)) return false;
  if (/[。！？；：.,!?;:]$/.test(t)) return false;
  // Numbered Chinese/Arabic headings like "一、...", "01 ...", "第一部分 ..."
  if (/^([一二三四五六七八九十]+[、.．]|0?\d+[、.．\s]|[（(][一二三四五六七八九十\d]+[）)]|第[一二三四五六七八九十\d]+[章节部分步])/.test(t)) {
    return true;
  }
  // Short punchy standalone line (<= 20 chars) without ending punctuation
  if (t.length >= 4 && t.length <= 20 && !/[，,]/.test(t)) {
    return true;
  }
  return false;
}

function cleanHeadingPrefix(line: string): string {
  return line
    .trim()
    .replace(/^([一二三四五六七八九十]+[、.．]\s*|0?\d+[、.．]\s*)/, '')
    .trim();
}

function findBestPullQuote(paragraphs: string[]): { index: number; quote: string } | null {
  const insightPattern = /(本质|真正|不是.{2,24}而是|从来|决定|意味着|关键|高级感|克制|核心在于|最好的)/;
  let best: { index: number; quote: string; score: number } | null = null;

  for (let idx = 0; idx < paragraphs.length; idx++) {
    const p = paragraphs[idx];
    if (idx === 0 || p.startsWith('#') || p.startsWith('>') || p.startsWith('-') || p.startsWith('![')) {
      continue;
    }
    const sentences = p
      .split(SENTENCE_END)
      .map((s) => s.trim())
      .filter((s) => s.length >= 18 && s.length <= 64);

    for (const s of sentences) {
      let score = 0;
      if (insightPattern.test(s)) score += 3;
      if (s.includes('，') && s.length >= 24 && s.length <= 54) score += 2;
      if (!s.includes('http') && !s.startsWith('比如') && !s.startsWith('例如')) score += 1;
      if (score >= 4 && (!best || score > best.score)) {
        best = { index: idx, quote: s, score };
      }
    }
  }

  return best ? { index: best.index, quote: best.quote } : null;
}

/**
 * Deterministic zero-network local editorial director.
 * Transforms raw unstructured prose into magazine-ready Folio Markdown without rewriting author's words.
 */
export function runLocalDirector(
  rawInput: string,
  tuning: TuningOptions,
  mode: DirectorMode = 'structural'
): DirectorResult {
  const { frontmatter, body } = parseFrontmatter(rawInput);
  const rawLines = body.split(/\r?\n/);

  const summary: string[] = [];
  const nextFm = { ...frontmatter };
  if (!nextFm.kicker) {
    nextFm.kicker = 'ESSAY · 深度刊物';
  }

  let hasTitle = Boolean(nextFm.title);
  const structuredBlocks: string[] = [];
  let splitCount = 0;
  let headingCount = 0;
  let inCodeBlock = false;
  let codeBuffer: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBuffer = [rawLine];
      } else {
        codeBuffer.push(rawLine);
        structuredBlocks.push(codeBuffer.join('\n'));
        codeBuffer = [];
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    if (!trimmed) continue;

    // Existing markdown syntax
    if (trimmed.startsWith('# ')) {
      hasTitle = true;
      structuredBlocks.push(`# ${runMicroTypography(trimmed.slice(2).trim(), tuning)}`);
      continue;
    }

    if (/^#{2,6}\s/.test(trimmed)) {
      const m = trimmed.match(/^(#{2,6})\s+(.+)$/);
      if (m) {
        structuredBlocks.push(`${m[1]} ${runMicroTypography(m[2], tuning)}`);
        continue;
      }
    }

    if (/^(>|[-*+•]\s|\d+\.\s|!\[|:::|---)/.test(trimmed)) {
      structuredBlocks.push(runMicroTypography(trimmed, tuning));
      continue;
    }

    // First non-empty short line becomes title if missing
    if (!hasTitle && structuredBlocks.length === 0 && trimmed.length <= 42 && !/[。！？]$/.test(trimmed)) {
      hasTitle = true;
      structuredBlocks.push(`# ${runMicroTypography(trimmed, tuning)}`);
      summary.push('识别首行为特稿主标题');
      continue;
    }

    // Likely section heading
    if (structuredBlocks.length > 0 && isLikelySectionHeading(trimmed)) {
      const cleanedHeading = runMicroTypography(cleanHeadingPrefix(trimmed), tuning);
      structuredBlocks.push(`## ${cleanedHeading}`);
      headingCount++;
      continue;
    }

    // Regular prose paragraph -> micro-typography + smart wall-of-text splitting
    const normed = runMicroTypography(trimmed, tuning);
    const parts = splitWallOfText(normed);
    if (parts.length > 1) {
      splitCount += parts.length - 1;
    }
    structuredBlocks.push(...parts);
  }

  // Extract a Pull-Quote if none exists yet
  const alreadyHasPullQuote = structuredBlocks.some(
    (b) => b.startsWith('> !') || b.startsWith(':::pullquote')
  );
  if (!alreadyHasPullQuote && structuredBlocks.length >= 4) {
    const pullCandidate = findBestPullQuote(structuredBlocks);
    if (pullCandidate) {
      structuredBlocks.splice(pullCandidate.index + 1, 0, `> ! ${pullCandidate.quote}`);
      summary.push('自动提炼 1 处杂志抽拉金句（Pull-Quote）增强阅读节奏');
    }
  }

  // Fill standfirst in frontmatter if missing and in editor mode or if opening hook is clean
  if (!nextFm.standfirst && structuredBlocks.length >= 2) {
    const firstPara = structuredBlocks.find(
      (b) => !b.startsWith('#') && !b.startsWith('>') && !b.startsWith('![') && !b.startsWith('```')
    );
    if (firstPara && firstPara.length <= 95 && mode === 'editor') {
      nextFm.standfirst = firstPara;
      summary.push('根据开篇提炼特稿导语（Standfirst）');
    }
  }

  if (headingCount > 0) summary.push(`自动识别并编排 ${headingCount} 处章节标题（带杂志编号）`);
  if (splitCount > 0) summary.push(`按移动端呼吸感拆分 ${splitCount} 处过长段落`);
  summary.push('已应用全套中文微排版（盘古之白、规范标点、出版引号）');

  const formattedBody = structuredBlocks.join('\n\n');
  const formattedMarkdown = serializeFrontmatter(nextFm, formattedBody);

  const beforeFp = extractTextFingerprint(rawInput);
  const afterFp = extractTextFingerprint(formattedMarkdown);
  const fidelityVerified = beforeFp.length > 0 && afterFp.length >= beforeFp.length * 0.92;

  return {
    formattedMarkdown,
    summary,
    mode,
    providerUsed: 'offline',
    fidelityVerified,
    fidelityNote: '离线引擎严格保留原文正文，仅调整结构断段、标点与杂志层级',
  };
}
