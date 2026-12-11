import React, { useMemo } from 'react';
import type { EditorialDocument, ThemeTokens, TuningOptions } from '../types/editorial';
import { compileXhsCardStandaloneHtml, paginateToXhsCards } from '../engine/xhsPaginator';

interface XhsCardDeckProps {
  doc: EditorialDocument;
  theme: ThemeTokens;
  tuning: TuningOptions;
  resolveImageSrc?: (src: string) => string;
}

export const XhsCardDeck: React.FC<XhsCardDeckProps> = ({
  doc,
  theme,
  tuning,
  resolveImageSrc,
}) => {
  const pages = useMemo(() => paginateToXhsCards(doc), [doc]);

  const htmlPages = useMemo(
    () => pages.map((page) => compileXhsCardStandaloneHtml(page, theme, tuning, resolveImageSrc)),
    [pages, theme, tuning, resolveImageSrc]
  );

  return (
    <div className="xhs-deck-wrap">
      <div className="xhs-deck-meta">
        <span>3:4 杂志分页卡片（1080 × 1440 px 高清导出）</span>
        <span>·</span>
        <span>共 {pages.length} 页（含封面与独立金句页）</span>
      </div>

      <div className="xhs-grid">
        {htmlPages.map((html, idx) => (
          <div key={idx} className="xhs-card-shell">
            <iframe
              title={`xhs-card-${idx + 1}`}
              srcDoc={html}
              className="xhs-card-iframe"
              sandbox="allow-same-origin"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
