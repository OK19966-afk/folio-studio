import type { EditorialDocument, ThemeTokens, TuningOptions } from '../types/editorial';
import { compileWechatHtml } from './wechatCompiler';

/**
 * Compile a print-grade standalone HTML document with CSS Paged Media (@page)
 * ready for Electron Chromium printToPDF.
 */
export function compilePdfHtml(
  doc: EditorialDocument,
  theme: ThemeTokens,
  tuning: TuningOptions,
  resolveImageSrc?: (src: string) => string
): string {
  const innerArticle = compileWechatHtml(doc, theme, tuning, resolveImageSrc);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${doc.title}</title>
  <style>
    @page {
      size: A4;
      margin: 22mm 20mm 24mm 20mm;
      background: ${theme.paperBg};
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: ${theme.paperBg};
      color: ${theme.inkPrimary};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      -webkit-font-smoothing: antialiased;
    }
    .print-shell {
      max-width: 100%;
      margin: 0 auto;
    }
    .print-shell > section {
      max-width: 100% !important;
      padding: 0 !important;
      background: transparent !important;
    }
    h1, h2, h3, blockquote, pre {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    h2, h3 {
      break-after: avoid;
      page-break-after: avoid;
    }
    img {
      break-inside: avoid;
      page-break-inside: avoid;
      max-height: 150mm;
      object-fit: contain;
    }
  </style>
</head>
<body>
  <div class="print-shell">${innerArticle}</div>
</body>
</html>`;
}
