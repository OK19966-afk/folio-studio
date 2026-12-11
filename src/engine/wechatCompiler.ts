import type {
  EditorialBlock,
  EditorialDocument,
  InlineSegment,
  ThemeTokens,
  TuningOptions,
} from '../types/editorial';
import { QUOTE_KAITI_FONT, resolveMetrics } from './themes';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineSegmentsHtml(
  segments: InlineSegment[],
  theme: ThemeTokens
): string {
  return segments
    .map((seg) => {
      const safe = escapeHtml(seg.content);
      switch (seg.type) {
        case 'bold':
          return `<strong style="font-weight: 600; color: ${theme.inkPrimary};">${safe}</strong>`;
        case 'italic':
          return `<em style="font-style: italic; color: ${theme.inkSecondary};">${safe}</em>`;
        case 'highlight':
          return `<strong style="font-weight: 600; color: ${theme.inkPrimary};">${safe}</strong>`;
        case 'code':
          return `<code style="font-family: ${theme.monoFont}; font-size: 0.86em; background-color: ${theme.codeBg}; color: ${theme.inkPrimary}; padding: 1px 5px; border-radius: 3px;">${safe}</code>`;
        case 'link': {
          const sup = seg.footnoteIndex
            ? `<sup style="font-family: ${theme.monoFont}; font-size: 10px; color: ${theme.inkMuted}; margin-left: 2px; font-weight: 500;">[${seg.footnoteIndex}]</sup>`
            : '';
          // Pure book-style reference: no loud colored underline slicing through text
          return `<span style="color: ${theme.inkPrimary};">${safe}</span>${sup}`;
        }
        default:
          return safe;
      }
    })
    .join('');
}

/**
 * Pure book & high-editorial masthead:
 * NO horizontal divider lines trapping metadata, NO boxed frames.
 * Hierarchy is established purely through scale, ink tone, and generous negative space.
 */
function renderHeaderHtml(
  doc: EditorialDocument,
  theme: ThemeTokens,
  tuning: TuningOptions
): string {
  const m = resolveMetrics(theme, tuning);
  const align = theme.headerAlign;
  const textAlignCss = align === 'center' ? 'text-align: center;' : 'text-align: left;';

  const kickerHtml = doc.kicker
    ? `<p style="margin: 0 0 14px 0; font-family: ${theme.bodySansFont}; font-size: 10.5px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: ${theme.id === 'gallery' ? theme.inkMuted : theme.accentColor}; ${textAlignCss}">${escapeHtml(doc.kicker)}</p>`
    : '';

  const titleHtml = `<h1 style="margin: 0 0 14px 0; font-family: ${theme.displayFont}; font-size: ${m.titleSize}px; font-weight: ${theme.titleWeight}; line-height: ${theme.titleLineHeight}; letter-spacing: ${theme.titleLetterSpacing}; color: ${theme.inkPrimary}; ${textAlignCss}">${escapeHtml(doc.title)}</h1>`;

  const standfirstHtml = doc.standfirst
    ? `<p style="margin: 0 0 18px 0; font-family: ${m.bodyFont}; font-size: ${m.standfirstSize}px; line-height: 1.74; color: ${theme.inkSecondary}; letter-spacing: 0.02em; ${textAlignCss}">${escapeHtml(doc.standfirst)}</p>`
    : '';

  const bylineHtml = `<p style="margin: 0 0 36px 0; font-family: ${theme.bodySansFont}; font-size: 12px; color: ${theme.inkMuted}; letter-spacing: 0.04em; ${textAlignCss}">${escapeHtml(doc.byline)} &nbsp;·&nbsp; ${escapeHtml(doc.date)} &nbsp;·&nbsp; 约 ${doc.readingMinutes} 分钟</p>`;

  return `${kickerHtml}${titleHtml}${standfirstHtml}${bylineHtml}`;
}

function renderBlockHtml(
  block: EditorialBlock,
  theme: ThemeTokens,
  tuning: TuningOptions,
  resolveImageSrc?: (src: string) => string
): string {
  const m = resolveMetrics(theme, tuning);

  switch (block.type) {
    case 'heading': {
      if (block.level === 2) {
        const numberTag =
          tuning.showSectionNumbers && block.sectionNumber
            ? `<span style="display: block; font-family: ${theme.monoFont}; font-size: 10.5px; font-weight: 500; letter-spacing: 0.14em; color: ${theme.id === 'gallery' ? theme.inkMuted : theme.accentColor}; margin-bottom: 5px;">${block.sectionNumber}</span>`
            : '';

        // Pure book spacing — NO harsh horizontal rules cutting above headings
        return `<section style="margin: 38px 0 14px 0;">
          ${numberTag}
          <h2 style="margin: 0; font-family: ${theme.displayFont}; font-size: ${m.h2Size}px; font-weight: ${theme.headingWeight}; line-height: 1.4; color: ${theme.inkPrimary}; letter-spacing: ${theme.id === 'gallery' ? '-0.018em' : '0.015em'};">${escapeHtml(block.text)}</h2>
        </section>`;
      }

      // Level 3 subheading
      return `<h3 style="margin: 26px 0 10px 0; font-family: ${theme.bodySansFont}; font-size: ${m.h3Size}px; font-weight: 600; line-height: 1.48; color: ${theme.inkPrimary}; letter-spacing: 0.02em;">${escapeHtml(block.text)}</h3>`;
    }

    case 'paragraph': {
      const inner = renderInlineSegmentsHtml(block.segments, theme);
      return `<p style="margin: 0 0 ${m.paragraphGap}px 0; font-family: ${m.bodyFont}; font-size: ${m.bodySize}px; line-height: ${m.bodyLineHeight}; letter-spacing: ${m.bodyLetterSpacing}; color: ${theme.inkPrimary}; text-align: justify; word-break: break-word;">${inner}</p>`;
    }

    case 'pullquote': {
      // Pure classical book excerpt typography:
      // ZERO grey box, ZERO rounded card, ZERO horizontal rules, ZERO thick vertical bars.
      // Distinguished strictly through generous vertical space, symmetrical book indentation,
      // larger serif/kaiti voice, and subtle ink contrast.
      const attrHtml = block.attribution
        ? `<p style="margin: 10px 0 0 0; font-family: ${theme.bodySansFont}; font-size: 11.5px; letter-spacing: 0.06em; color: ${theme.inkMuted}; text-align: right;">—— ${escapeHtml(block.attribution)}</p>`
        : '';

      const quoteFont = theme.id === 'gallery' ? theme.displayFont : theme.bodySerifFont;

      return `<section style="margin: 30px 0; padding: 0 20px;">
        <p style="margin: 0; font-family: ${quoteFont}; font-size: ${m.pullQuoteSize}px; font-weight: 500; line-height: 1.76; letter-spacing: 0.03em; color: ${theme.inkSecondary}; text-align: justify;">${escapeHtml(block.text)}</p>
        ${attrHtml}
      </section>`;
    }

    case 'blockquote': {
      // Real Chinese book block quotation: pure left indentation + Kaiti/Serif font + softer ink.
      // ZERO background box, ZERO rounded border, ZERO decorative bar.
      const quoteFont = theme.id === 'gallery' ? m.bodyFont : QUOTE_KAITI_FONT;
      const inner = block.paragraphs
        .map(
          (segs, idx) =>
            `<p style="margin: ${idx === 0 ? '0' : '10px 0 0 0'}; font-family: ${quoteFont}; font-size: ${m.bodySize - 0.5}px; line-height: 1.84; color: ${theme.inkSecondary}; letter-spacing: 0.025em; text-align: justify;">${renderInlineSegmentsHtml(segs, theme)}</p>`
        )
        .join('');

      return `<blockquote style="margin: 22px 0; padding: 0 12px 0 24px;">${inner}</blockquote>`;
    }

    case 'figure': {
      const resolvedSrc = resolveImageSrc ? resolveImageSrc(block.src) : block.src;
      const captionHtml = block.caption
        ? `<p style="margin: 9px 0 0 0; font-family: ${theme.bodySansFont}; font-size: 12px; line-height: 1.6; color: ${theme.inkMuted}; letter-spacing: 0.03em; ${theme.headerAlign === 'center' ? 'text-align: center;' : 'text-align: left;'}">图 ${block.figureNumber} &nbsp;${escapeHtml(block.caption)}</p>`
        : '';

      return `<section style="margin: 28px 0;">
        <img src="${escapeHtml(resolvedSrc)}" alt="${escapeHtml(block.caption)}" style="display: block; width: 100%; height: auto; border-radius: ${theme.imageRadius};" />
        ${captionHtml}
      </section>`;
    }

    case 'list': {
      const itemsHtml = block.items
        .map((segs, idx) => {
          const marker = block.ordered
            ? `<span style="font-family: ${theme.monoFont}; font-size: 12px; font-weight: 500; color: ${theme.inkMuted}; margin-right: 8px;">${idx + 1}.</span>`
            : `<span style="color: ${theme.inkMuted}; margin-right: 9px;">·</span>`;
          return `<p style="margin: 0 0 10px 0; padding-left: 4px; font-family: ${m.bodyFont}; font-size: ${m.bodySize}px; line-height: ${m.bodyLineHeight}; letter-spacing: ${m.bodyLetterSpacing}; color: ${theme.inkPrimary}; text-align: justify;">${marker}${renderInlineSegmentsHtml(segs, theme)}</p>`;
        })
        .join('');
      return `<section style="margin: 0 0 ${m.paragraphGap}px 0;">${itemsHtml}</section>`;
    }

    case 'code': {
      return `<section style="margin: 22px 0; padding: 14px 16px; background-color: ${theme.codeBg}; border-radius: ${theme.cardRadius}; overflow-x: auto;">
        <pre style="margin: 0; font-family: ${theme.monoFont}; font-size: 12.5px; line-height: 1.65; color: ${theme.inkPrimary}; white-space: pre-wrap; word-break: break-all;">${escapeHtml(block.code)}</pre>
      </section>`;
    }

    case 'divider': {
      // Classic book scene-break asterism (*  *  *), zero horizontal lines
      return `<p style="margin: 34px 0; text-align: center; font-family: ${theme.bodySerifFont}; font-size: 13px; letter-spacing: 0.7em; color: ${theme.inkMuted};">* * *</p>`;
    }
  }
}

function renderFootnotesHtml(doc: EditorialDocument, theme: ThemeTokens): string {
  if (doc.footnotes.length === 0) return '';
  const items = doc.footnotes
    .map(
      (f) =>
        `<p style="margin: 0 0 7px 0; font-family: ${theme.bodySansFont}; font-size: 11.5px; line-height: 1.68; color: ${theme.inkMuted}; word-break: break-all;"><span style="font-family: ${theme.monoFont}; color: ${theme.inkSecondary}; margin-right: 6px;">[${f.index}]</span>${escapeHtml(f.label)} &nbsp;${escapeHtml(f.url)}</p>`
    )
    .join('');

  return `<section style="margin-top: 44px;">
    <p style="margin: 0 0 12px 0; font-family: ${theme.bodySansFont}; font-size: 11px; font-weight: 500; letter-spacing: 0.14em; color: ${theme.inkSecondary};">注释与参考</p>
    ${items}
  </section>`;
}

/**
 * Compile EditorialDocument into 100% WeChat Official Account safe inline-styled HTML.
 */
export function compileWechatHtml(
  doc: EditorialDocument,
  theme: ThemeTokens,
  tuning: TuningOptions,
  resolveImageSrc?: (src: string) => string
): string {
  const headerHtml = renderHeaderHtml(doc, theme, tuning);
  const bodyHtml = doc.blocks
    .map((b) => renderBlockHtml(b, theme, tuning, resolveImageSrc))
    .join('');
  const footnotesHtml = renderFootnotesHtml(doc, theme);

  return `<section style="background-color: ${theme.paperBg}; color: ${theme.inkPrimary}; padding: 30px 22px 42px 22px; box-sizing: border-box; max-width: 640px; margin: 0 auto; font-smoothing: antialiased; -webkit-font-smoothing: antialiased;">${headerHtml}${bodyHtml}${footnotesHtml}</section>`;
}

export function compilePlainText(doc: EditorialDocument): string {
  const lines: string[] = [];
  if (doc.kicker) lines.push(doc.kicker);
  lines.push(doc.title);
  if (doc.standfirst) lines.push(doc.standfirst);
  lines.push('');

  for (const b of doc.blocks) {
    if (b.type === 'heading') lines.push(`\n${b.sectionNumber ? `${b.sectionNumber} ` : ''}${b.text}\n`);
    else if (b.type === 'paragraph') lines.push(b.rawText + '\n');
    else if (b.type === 'pullquote') lines.push(`「${b.text}」\n`);
    else if (b.type === 'blockquote') {
      lines.push(b.paragraphs.map((p) => '> ' + p.map((s) => s.content).join('')).join('\n') + '\n');
    } else if (b.type === 'list') {
      lines.push(
        b.items
          .map((item, idx) => `${b.ordered ? `${idx + 1}. ` : '· '}${item.map((s) => s.content).join('')}`)
          .join('\n') + '\n'
      );
    }
  }
  return lines.join('\n').trim();
}
