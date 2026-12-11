import type {
  EditorialBlock,
  EditorialDocument,
  InlineSegment,
  ThemeTokens,
  TuningOptions,
  XhsCardPage,
} from '../types/editorial';
import { resolveMetrics } from './themes';

function estimateBlockWeight(block: EditorialBlock): number {
  switch (block.type) {
    case 'heading':
      return block.level === 2 ? 120 : 80;
    case 'paragraph': {
      // ~22 chars per line on a 3:4 magazine card
      const lines = Math.max(1, Math.ceil(block.charCount / 21));
      return lines * 32 + 24;
    }
    case 'blockquote': {
      const chars = block.paragraphs.reduce(
        (sum, p) => sum + p.reduce((s, seg) => s + seg.content.length, 0),
        0
      );
      return Math.max(1, Math.ceil(chars / 19)) * 30 + 48;
    }
    case 'list':
      return (
        block.items.reduce((sum, item) => {
          const chars = item.reduce((s, seg) => s + seg.content.length, 0);
          return sum + Math.max(1, Math.ceil(chars / 19)) * 30 + 14;
        }, 0) + 20
      );
    case 'figure':
      return 270;
    case 'code':
      return Math.min(280, block.code.split('\n').length * 24 + 54);
    case 'divider':
      return 48;
    case 'pullquote':
      return 999; // Pull-quotes become dedicated editorial statement cards!
  }
}

/**
 * Paginate an EditorialDocument into 3:4 Xiaohongshu / social magazine cards:
 * - Page 1: Cover card (Kicker + Bold Title + Standfirst + Byline)
 * - Pull-quotes: Dedicated full-bleed editorial quote cards
 * - Content blocks: Auto-balanced content cards avoiding overflow
 */
export function paginateToXhsCards(doc: EditorialDocument): XhsCardPage[] {
  const pages: XhsCardPage[] = [];

  // Page 1: Magazine Cover Card
  pages.push({
    index: 1,
    total: 1,
    kind: 'cover',
    kicker: doc.kicker,
    title: doc.title,
    standfirst: doc.standfirst,
    byline: `${doc.byline} · ${doc.date}`,
    blocks: [],
  });

  const MAX_CONTENT_WEIGHT = 490;
  let currentBlocks: EditorialBlock[] = [];
  let currentWeight = 0;

  const flushContentPage = () => {
    if (currentBlocks.length === 0) return;
    pages.push({
      index: pages.length + 1,
      total: 1,
      kind: 'content',
      kicker: doc.kicker,
      blocks: currentBlocks,
    });
    currentBlocks = [];
    currentWeight = 0;
  };

  for (const block of doc.blocks) {
    if (block.type === 'pullquote') {
      flushContentPage();
      pages.push({
        index: pages.length + 1,
        total: 1,
        kind: 'pullquote',
        kicker: doc.kicker,
        blocks: [],
        pullQuoteText: block.text,
        pullQuoteAttribution: block.attribution || doc.title,
      });
      continue;
    }

    const weight = estimateBlockWeight(block);
    // Avoid orphaned headings at the bottom of a card
    const isHeadingNearBottom = block.type === 'heading' && currentWeight > MAX_CONTENT_WEIGHT - 180;

    if (currentBlocks.length > 0 && (currentWeight + weight > MAX_CONTENT_WEIGHT || isHeadingNearBottom)) {
      flushContentPage();
    }

    currentBlocks.push(block);
    currentWeight += weight;
  }

  flushContentPage();

  const total = pages.length;
  return pages.map((p, idx) => ({ ...p, index: idx + 1, total }));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSegments(segments: InlineSegment[], theme: ThemeTokens): string {
  return segments
    .map((seg) => {
      const safe = escapeHtml(seg.content);
      if (seg.type === 'bold') return `<strong style="font-weight:600;color:${theme.inkPrimary};">${safe}</strong>`;
      if (seg.type === 'italic') return `<em style="font-style:italic;color:${theme.inkSecondary};">${safe}</em>`;
      if (seg.type === 'highlight')
        return `<span style="background:${theme.accentSoftBg};padding:1px 4px;border-radius:3px;">${safe}</span>`;
      if (seg.type === 'code')
        return `<code style="font-family:${theme.monoFont};font-size:0.86em;background:${theme.codeBg};padding:1px 5px;border-radius:3px;">${safe}</code>`;
      return safe;
    })
    .join('');
}

/**
 * Compile a single 3:4 XHS card (540x720 logical, captured at 2x = 1080x1440 PNG)
 * into a self-contained HTML document for Electron offscreen capture.
 */
export function compileXhsCardStandaloneHtml(
  page: XhsCardPage,
  theme: ThemeTokens,
  tuning: TuningOptions,
  resolveImageSrc?: (src: string) => string
): string {
  const m = resolveMetrics(theme, tuning);
  const pageNum = `${String(page.index).padStart(2, '0')} / ${String(page.total).padStart(2, '0')}`;

  let innerBody = '';
  if (page.kind === 'cover') {
    const isCentered = theme.headerAlign === 'center';
    const topAccent = `<div style="${isCentered ? 'text-align:center;' : ''}padding-top:6px;">
        <span style="font-size:11px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:${theme.id === 'gallery' ? theme.inkMuted : theme.accentColor};">${escapeHtml(page.kicker)}</span>
      </div>`;

    innerBody = `
      ${topAccent}
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;${isCentered ? 'text-align:center;align-items:center;' : ''}padding:24px 0;">
        <h1 style="margin:0 0 20px 0;font-family:${theme.displayFont};font-size:28px;font-weight:${theme.titleWeight};line-height:1.36;letter-spacing:${theme.titleLetterSpacing};color:${theme.inkPrimary};">${escapeHtml(page.title || '')}</h1>
        ${page.standfirst ? `<p style="margin:0;font-family:${m.bodyFont};font-size:14px;line-height:1.84;color:${theme.inkSecondary};max-width:420px;">${escapeHtml(page.standfirst)}</p>` : ''}
      </div>
      <div style="padding-top:14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:${theme.inkMuted};letter-spacing:0.04em;">${escapeHtml(page.byline || '')}</span>
        <span style="font-family:${theme.monoFont};font-size:11px;color:${theme.inkMuted};">${pageNum}</span>
      </div>
    `;
  } else if (page.kind === 'pullquote') {
    innerBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:10.5px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:${theme.inkMuted};">${escapeHtml(page.kicker)}</span>
        <span style="font-family:${theme.monoFont};font-size:10.5px;color:${theme.inkMuted};">EXCERPT</span>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:24px 12px;">
        <p style="margin:0 0 22px 0;font-family:${theme.bodySerifFont};font-size:20px;font-weight:500;line-height:1.78;letter-spacing:0.03em;color:${theme.inkPrimary};text-align:justify;">${escapeHtml(page.pullQuoteText || '')}</p>
        ${page.pullQuoteAttribution ? `<div style="font-size:12px;color:${theme.inkMuted};letter-spacing:0.06em;text-align:right;">—— ${escapeHtml(page.pullQuoteAttribution)}</div>` : ''}
      </div>
      <div style="padding-top:12px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:${theme.monoFont};font-size:10.5px;letter-spacing:0.14em;color:${theme.inkMuted};">FOLIO 素刊</span>
        <span style="font-family:${theme.monoFont};font-size:11px;color:${theme.inkMuted};">${pageNum}</span>
      </div>
    `;
  } else {
    const blocksHtml = page.blocks
      .map((block) => {
        if (block.type === 'heading') {
          const num =
            tuning.showSectionNumbers && block.sectionNumber
              ? `<div style="font-family:${theme.monoFont};font-size:10.5px;font-weight:500;letter-spacing:0.14em;color:${theme.id === 'gallery' ? theme.inkMuted : theme.accentColor};margin-bottom:4px;">${block.sectionNumber}</div>`
              : '';
          return `<div style="margin:0 0 14px 0;">${num}<h2 style="margin:0;font-family:${theme.displayFont};font-size:${block.level === 2 ? 18.5 : 15.5}px;font-weight:${theme.headingWeight};line-height:1.4;color:${theme.inkPrimary};">${escapeHtml(block.text)}</h2></div>`;
        }
        if (block.type === 'paragraph') {
          return `<p style="margin:0 0 16px 0;font-family:${m.bodyFont};font-size:14.2px;line-height:1.86;letter-spacing:${m.bodyLetterSpacing};color:${theme.inkPrimary};text-align:justify;">${renderSegments(block.segments, theme)}</p>`;
        }
        if (block.type === 'blockquote') {
          return `<div style="margin:0 0 16px 0;padding:0 8px 0 20px;">${block.paragraphs.map((p) => `<p style="margin:0;font-family:${theme.bodySerifFont};font-size:13.5px;line-height:1.8;color:${theme.inkSecondary};">${renderSegments(p, theme)}</p>`).join('')}</div>`;
        }
        if (block.type === 'list') {
          return `<div style="margin:0 0 16px 0;">${block.items
            .map(
              (item, idx) =>
                `<div style="margin:0 0 9px 0;font-size:14px;line-height:1.8;color:${theme.inkPrimary};"><span style="font-family:${theme.monoFont};color:${theme.inkMuted};margin-right:8px;">${block.ordered ? `${idx + 1}.` : '·'}</span>${renderSegments(item, theme)}</div>`
            )
            .join('')}</div>`;
        }
        if (block.type === 'figure') {
          const src = resolveImageSrc ? resolveImageSrc(block.src) : block.src;
          return `<div style="margin:0 0 18px 0;"><img src="${escapeHtml(src)}" style="width:100%;max-height:220px;object-fit:cover;border-radius:${theme.imageRadius};display:block;" />${block.caption ? `<div style="margin-top:8px;font-size:11.5px;color:${theme.inkMuted};">图 ${block.figureNumber} &nbsp;${escapeHtml(block.caption)}</div>` : ''}</div>`;
        }
        if (block.type === 'code') {
          return `<pre style="margin:0 0 18px 0;padding:12px 14px;background:${theme.codeBg};border-radius:${theme.cardRadius};font-family:${theme.monoFont};font-size:12px;line-height:1.55;overflow:hidden;white-space:pre-wrap;">${escapeHtml(block.code)}</pre>`;
        }
        return `<p style="margin:18px 0;text-align:center;font-size:12px;letter-spacing:0.6em;color:${theme.inkMuted};">* * *</p>`;
      })
      .join('');

    innerBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
        <span style="font-size:10.5px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:${theme.inkMuted};">${escapeHtml(page.kicker)}</span>
        <span style="font-family:${theme.monoFont};font-size:10.5px;color:${theme.inkMuted};">${pageNum}</span>
      </div>
      <div style="flex:1;overflow:hidden;">${blocksHtml}</div>
      <div style="padding-top:12px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:${theme.monoFont};font-size:10.5px;letter-spacing:0.14em;color:${theme.inkMuted};">FOLIO 素刊</span>
        <span style="font-size:11px;color:${theme.inkMuted};">→</span>
      </div>
    `;
  }

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 540px;
    height: 720px;
    overflow: hidden;
    background: ${theme.paperBg};
    color: ${theme.inkPrimary};
    font-family: ${m.bodyFont};
    -webkit-font-smoothing: antialiased;
  }
  .card {
    width: 540px;
    height: 720px;
    padding: 36px 40px 30px 40px;
    display: flex;
    flex-direction: column;
    background: ${theme.paperBg};
  }
</style>
</head>
<body>
  <div class="card">${innerBody}</div>
</body>
</html>`;
}
