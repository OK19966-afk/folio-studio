import type {
  DocumentFrontmatter,
  EditorialBlock,
  EditorialDocument,
  FootnoteItem,
  InlineSegment,
  ThemeId,
  TuningOptions,
} from '../types/editorial';
import { countEditorialWords, runMicroTypography } from './microTypography';

const LONG_PARAGRAPH_THRESHOLD = 145;

export function parseFrontmatter(raw: string): {
  frontmatter: DocumentFrontmatter;
  body: string;
  bodyStartLine: number;
} {
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!fmMatch) {
    return { frontmatter: {}, body: raw, bodyStartLine: 1 };
  }

  const fmBlock = fmMatch[1];
  const frontmatter: DocumentFrontmatter = {};
  const lines = fmBlock.split(/\r?\n/);

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line
      .slice(colonIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (!val) continue;

    if (key === 'title') frontmatter.title = val;
    else if (key === 'kicker' || key === 'category' || key === 'column') frontmatter.kicker = val;
    else if (key === 'standfirst' || key === 'subtitle' || key === 'deck' || key === 'summary')
      frontmatter.standfirst = val;
    else if (key === 'author' || key === 'byline') frontmatter.author = val;
    else if (key === 'date') frontmatter.date = val;
    else if (key === 'issue') frontmatter.issue = val;
    else if (key === 'theme' && (val === 'editorial' || val === 'parchment' || val === 'gallery')) {
      frontmatter.theme = val as ThemeId;
    }
  }

  const bodyStartLine = fmMatch[0].split(/\r?\n/).length;
  return {
    frontmatter,
    body: raw.slice(fmMatch[0].length),
    bodyStartLine,
  };
}

export function serializeFrontmatter(fm: DocumentFrontmatter, body: string): string {
  const entries: string[] = [];
  if (fm.kicker) entries.push(`kicker: ${fm.kicker}`);
  if (fm.title) entries.push(`title: ${fm.title}`);
  if (fm.standfirst) entries.push(`standfirst: ${fm.standfirst}`);
  if (fm.author) entries.push(`author: ${fm.author}`);
  if (fm.date) entries.push(`date: ${fm.date}`);
  if (fm.issue) entries.push(`issue: ${fm.issue}`);
  if (fm.theme) entries.push(`theme: ${fm.theme}`);

  if (entries.length === 0) return body;
  return `---\n${entries.join('\n')}\n---\n\n${body.replace(/^\r?\n+/, '')}`;
}

function parseInlineSegments(
  rawText: string,
  tuning: TuningOptions,
  footnotes: FootnoteItem[]
): InlineSegment[] {
  const processed = runMicroTypography(rawText, tuning);
  const segments: InlineSegment[] = [];

  // Match **bold**, *italic*, ==highlight==, `code`, [label](url)
  const tokenRegex =
    /(\*\*[^*]+\*\*|==[^=]+==|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(processed)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: processed.slice(lastIndex, match.index),
      });
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ type: 'bold', content: token.slice(2, -2) });
    } else if (token.startsWith('==') && token.endsWith('==')) {
      segments.push({ type: 'highlight', content: token.slice(2, -2) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ type: 'code', content: token.slice(1, -1) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ type: 'italic', content: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, url] = linkMatch;
        if (tuning.enableAutoFootnotes && /^https?:\/\//i.test(url)) {
          let existing = footnotes.find((f) => f.url === url);
          if (!existing) {
            existing = {
              index: footnotes.length + 1,
              label,
              url,
            };
            footnotes.push(existing);
          }
          segments.push({
            type: 'link',
            content: label,
            url,
            footnoteIndex: existing.index,
          });
        } else {
          segments.push({ type: 'link', content: label, url });
        }
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < processed.length) {
    segments.push({
      type: 'text',
      content: processed.slice(lastIndex),
    });
  }

  return segments.length > 0 ? segments : [{ type: 'text', content: processed }];
}

export function parseEditorialDocument(
  rawMarkdown: string,
  tuning: TuningOptions
): EditorialDocument {
  const { frontmatter, body, bodyStartLine } = parseFrontmatter(rawMarkdown);
  const lines = body.split(/\r?\n/);

  let title = frontmatter.title || '';
  let standfirst = frontmatter.standfirst || '';
  const blocks: EditorialBlock[] = [];
  const footnotes: FootnoteItem[] = [];
  const longParagraphLines: number[] = [];

  let sectionCounter = 0;
  let figureCounter = 0;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const currentLineNumber = bodyStartLine + i;

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      blocks.push({
        type: 'code',
        language: lang,
        code: codeLines.join('\n'),
        lineNumber: currentLineNumber,
      });
      continue;
    }

    // Explicit pull-quote block: :::pullquote ... :::
    if (trimmed.startsWith(':::pullquote') || trimmed.startsWith(':::quote')) {
      const quoteLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(':::')) {
        if (lines[i].trim()) quoteLines.push(lines[i].trim());
        i++;
      }
      i++; // consume closing :::
      let attribution: string | undefined;
      if (quoteLines.length > 1 && /^[—–-]{1,2}\s*/.test(quoteLines[quoteLines.length - 1])) {
        attribution = runMicroTypography(
          quoteLines.pop()!.replace(/^[—–-]{1,2}\s*/, ''),
          tuning
        );
      }
      blocks.push({
        type: 'pullquote',
        text: runMicroTypography(quoteLines.join(' '), tuning),
        attribution,
        lineNumber: currentLineNumber,
      });
      continue;
    }

    // H1 -> Document Title (if not already set)
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match) {
      if (!title) {
        title = runMicroTypography(h1Match[1].trim(), tuning);
      } else {
        sectionCounter++;
        blocks.push({
          type: 'heading',
          level: 2,
          text: runMicroTypography(h1Match[1].trim(), tuning),
          sectionNumber: String(sectionCounter).padStart(2, '0'),
          lineNumber: currentLineNumber,
        });
      }
      i++;
      continue;
    }

    // H2 -> Numbered Section Heading
    const h2Match = trimmed.match(/^##\s+(.+)$/);
    if (h2Match) {
      sectionCounter++;
      blocks.push({
        type: 'heading',
        level: 2,
        text: runMicroTypography(h2Match[1].trim(), tuning),
        sectionNumber: String(sectionCounter).padStart(2, '0'),
        lineNumber: currentLineNumber,
      });
      i++;
      continue;
    }

    // H3 -> Subheading
    const h3Match = trimmed.match(/^###+\s+(.+)$/);
    if (h3Match) {
      blocks.push({
        type: 'heading',
        level: 3,
        text: runMicroTypography(h3Match[1].trim(), tuning),
        lineNumber: currentLineNumber,
      });
      i++;
      continue;
    }

    // Horizontal rule -> Editorial Divider
    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push({ type: 'divider', lineNumber: currentLineNumber });
      i++;
      continue;
    }

    // Image + Caption: ![caption](src)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      figureCounter++;
      const captionRaw = imgMatch[1].trim();
      blocks.push({
        type: 'figure',
        src: imgMatch[2].trim(),
        caption: captionRaw ? runMicroTypography(captionRaw, tuning) : '',
        figureNumber: String(figureCounter).padStart(2, '0'),
        lineNumber: currentLineNumber,
      });
      i++;
      continue;
    }

    // Pull-quote shorthand: `> ! 金句内容`
    const pullShortMatch = trimmed.match(/^>\s*!\s*(.+)$/);
    if (pullShortMatch) {
      const textParts = [pullShortMatch[1].trim()];
      i++;
      while (i < lines.length && /^>\s*!?\s*(.+)$/.test(lines[i].trim())) {
        const sub = lines[i].trim().replace(/^>\s*!?\s*/, '');
        if (sub) textParts.push(sub);
        i++;
      }
      let attribution: string | undefined;
      if (textParts.length > 1 && /^[—–-]{1,2}\s*/.test(textParts[textParts.length - 1])) {
        attribution = runMicroTypography(
          textParts.pop()!.replace(/^[—–-]{1,2}\s*/, ''),
          tuning
        );
      }
      blocks.push({
        type: 'pullquote',
        text: runMicroTypography(textParts.join(' '), tuning),
        attribution,
        lineNumber: currentLineNumber,
      });
      continue;
    }

    // Blockquote: `> ...` (first blockquote directly after title with no body yet can act as standfirst if prefixed `> @`)
    if (trimmed.startsWith('>')) {
      const bqLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        bqLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const joined = bqLines.filter(Boolean);
      if (joined.length > 0 && joined[0].startsWith('@') && !standfirst && blocks.length === 0) {
        standfirst = runMicroTypography(joined.join(' ').replace(/^@\s*/, ''), tuning);
      } else {
        blocks.push({
          type: 'blockquote',
          paragraphs: joined.map((p) => parseInlineSegments(p, tuning, footnotes)),
          lineNumber: currentLineNumber,
        });
      }
      continue;
    }

    // Unordered list
    if (/^[-*+•]\s+/.test(trimmed)) {
      const items: InlineSegment[][] = [];
      while (i < lines.length && /^[-*+•]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*+•]\s+/, '');
        items.push(parseInlineSegments(itemText, tuning, footnotes));
        i++;
      }
      blocks.push({
        type: 'list',
        ordered: false,
        items,
        lineNumber: currentLineNumber,
      });
      continue;
    }

    // Ordered list
    if (/^\d+[.、]\s+/.test(trimmed)) {
      const items: InlineSegment[][] = [];
      while (i < lines.length && /^\d+[.、]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+[.、]\s+/, '');
        items.push(parseInlineSegments(itemText, tuning, footnotes));
        i++;
      }
      blocks.push({
        type: 'list',
        ordered: true,
        items,
        lineNumber: currentLineNumber,
      });
      continue;
    }

    // Standard Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6}\s|```|:::|>|[-*+•]\s|\d+[.、]\s|!\[|([-*_]){3,}$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    const rawPara = paraLines.join(' ');
    const segments = parseInlineSegments(rawPara, tuning, footnotes);
    const plainText = segments.map((s) => s.content).join('');
    const charCount = plainText.replace(/\s+/g, '').length;
    const isLongParagraph = charCount >= LONG_PARAGRAPH_THRESHOLD;

    if (isLongParagraph) {
      longParagraphLines.push(currentLineNumber);
    }

    blocks.push({
      type: 'paragraph',
      segments,
      rawText: plainText,
      charCount,
      isLongParagraph,
      lineNumber: currentLineNumber,
    });
  }

  const wordCount = countEditorialWords(rawMarkdown);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 380));

  return {
    frontmatter,
    title: title ? runMicroTypography(title, tuning) : '未命名文稿',
    kicker: tuning.customKicker.trim() || frontmatter.kicker || 'ESSAY · 深度刊物',
    standfirst: standfirst ? runMicroTypography(standfirst, tuning) : '',
    byline: tuning.customByline.trim() || frontmatter.author || 'Folio 素刊作者',
    date:
      frontmatter.date ||
      new Date().toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
    blocks,
    footnotes,
    wordCount,
    readingMinutes,
    longParagraphLines,
  };
}
