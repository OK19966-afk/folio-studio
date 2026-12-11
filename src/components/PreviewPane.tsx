import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileCode2,
  Images,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  EditorialDocument,
  ExportChannel,
  ThemeId,
  TuningOptions,
} from '../types/editorial';
import { THEME_LIST, THEMES } from '../engine/themes';
import { compilePlainText, compileWechatHtml } from '../engine/wechatCompiler';
import { compileCleanMarkdown } from '../engine/markdownExporter';
import { compilePdfHtml } from '../engine/pdfCompiler';
import { compileXhsCardStandaloneHtml, paginateToXhsCards } from '../engine/xhsPaginator';
import { XhsCardDeck } from './XhsCardDeck';

interface PreviewPaneProps {
  doc: EditorialDocument;
  themeId: ThemeId;
  channel: ExportChannel;
  tuning: TuningOptions;
  onChangeTheme: (id: ThemeId) => void;
  onChangeChannel: (ch: ExportChannel) => void;
  onChangeTuning: (next: TuningOptions) => void;
  resolveImageSrc?: (src: string) => string;
  onToast: (message: string) => void;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  doc,
  themeId,
  channel,
  tuning,
  onChangeTheme,
  onChangeChannel,
  onChangeTuning,
  resolveImageSrc,
  onToast,
}) => {
  const [showTuning, setShowTuning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  const theme = THEMES[themeId];

  const wechatHtml = useMemo(
    () => compileWechatHtml(doc, theme, tuning, resolveImageSrc),
    [doc, theme, tuning, resolveImageSrc]
  );

  const cleanMarkdown = useMemo(() => compileCleanMarkdown(doc), [doc]);

  const xhsPages = useMemo(() => paginateToXhsCards(doc), [doc]);

  const handlePrimaryExport = async () => {
    setIsExporting(true);
    try {
      if (channel === 'wechat') {
        const plain = compilePlainText(doc);
        if (window.folio?.copyWechatHtml) {
          await window.folio.copyWechatHtml(wechatHtml, plain);
        } else if (navigator.clipboard && 'ClipboardItem' in window) {
          const item = new ClipboardItem({
            'text/html': new Blob([wechatHtml], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([item]);
        } else {
          await navigator.clipboard.writeText(wechatHtml);
        }
        setCopiedJustNow(true);
        setTimeout(() => setCopiedJustNow(false), 1800);
        onToast('已复制公众号内联排版！直接去微信后台 ⌘+V 粘贴即可');
      } else if (channel === 'xhs') {
        const cardHtmlList = xhsPages.map((page) =>
          compileXhsCardStandaloneHtml(page, theme, tuning, resolveImageSrc)
        );
        if (window.folio?.exportXhsCards) {
          const res = await window.folio.exportXhsCards(cardHtmlList, doc.title);
          if (res.ok) {
            onToast(`已高清导出 ${res.count} 张 1080×1440 杂志卡片 PNG`);
          }
        } else {
          onToast('请在 Folio 素刊桌面客户端中使用批量 PNG 高清导出');
        }
      } else if (channel === 'pdf') {
        const pdfHtml = compilePdfHtml(doc, theme, tuning, resolveImageSrc);
        if (window.folio?.exportPdf) {
          const res = await window.folio.exportPdf(pdfHtml, doc.title);
          if (res.ok) {
            onToast('已生成印刷级 PDF 电子刊物并打开所在目录');
          }
        } else {
          const win = window.open('', '_blank');
          if (win) {
            win.document.write(pdfHtml);
            win.document.close();
            win.print();
          }
        }
      } else {
        if (window.folio?.copyPlainText) {
          await window.folio.copyPlainText(cleanMarkdown);
        } else {
          await navigator.clipboard.writeText(cleanMarkdown);
        }
        setCopiedJustNow(true);
        setTimeout(() => setCopiedJustNow(false), 1800);
        onToast('已复制微排版清洗后的纯净 Markdown（适配知乎 / 飞书 / Notion）');
      }
    } catch (err) {
      onToast(`导出失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsExporting(false);
    }
  };

  const primaryCtaLabel = () => {
    if (isExporting) return '正在导出…';
    if (channel === 'wechat') return copiedJustNow ? '已复制进剪贴板' : '复制进公众号';
    if (channel === 'xhs') return `导出 ${xhsPages.length} 张 PNG`;
    if (channel === 'pdf') return '导出印刷 PDF';
    return copiedJustNow ? '已复制文稿' : '复制纯净 MD';
  };

  return (
    <section className="preview-pane">
      <div className="preview-toolbar">
        <div className="segmented">
          <button
            className={`segmented-item ${channel === 'wechat' ? 'active' : ''}`}
            onClick={() => onChangeChannel('wechat')}
          >
            <Smartphone size={13} />
            公众号
          </button>
          <button
            className={`segmented-item ${channel === 'xhs' ? 'active' : ''}`}
            onClick={() => onChangeChannel('xhs')}
          >
            <Images size={13} />
            小红书卡
          </button>
          <button
            className={`segmented-item ${channel === 'pdf' ? 'active' : ''}`}
            onClick={() => onChangeChannel('pdf')}
          >
            <BookOpen size={13} />
            PDF 书页
          </button>
          <button
            className={`segmented-item ${channel === 'markdown' ? 'active' : ''}`}
            onClick={() => onChangeChannel('markdown')}
          >
            <FileCode2 size={13} />
            纯净文稿
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="theme-pills">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                className={`theme-pill ${themeId === t.id ? 'active' : ''}`}
                onClick={() => onChangeTheme(t.id)}
                title={`${t.name}（${t.reference}）：${t.description}`}
              >
                <span
                  className="theme-dot"
                  style={{
                    background: `linear-gradient(135deg, ${t.paperBg} 52%, ${t.accentColor} 52%)`,
                  }}
                />
                {t.name.replace('素刊 · ', '')}
              </button>
            ))}
          </div>

          <button
            className={`btn btn-icon ${showTuning ? 'btn-active' : ''}`}
            onClick={() => setShowTuning((v) => !v)}
            title="排版微调与刊头设置"
          >
            <SlidersHorizontal size={14} />
          </button>

          <button
            className="btn btn-primary"
            onClick={() => void handlePrimaryExport()}
            disabled={isExporting}
          >
            {channel === 'wechat' || channel === 'markdown' ? (
              copiedJustNow ? <Check size={14} /> : <Copy size={13} />
            ) : (
              <Download size={13} />
            )}
            {primaryCtaLabel()}
          </button>
        </div>
      </div>

      {/* Tuning Popover */}
      {showTuning && (
        <div className="tuning-popover">
          <div className="tuning-title">
            <span>出版级微调 · {theme.name}</span>
            <button
              className="btn btn-icon"
              style={{ width: 24, height: 24 }}
              onClick={() => setShowTuning(false)}
            >
              <X size={14} />
            </button>
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--studio-ink-muted)',
              marginBottom: 12,
              lineHeight: 1.55,
            }}
          >
            {theme.reference} — {theme.description}
          </div>

          <div className="tuning-row">
            <label className="tuning-label">字号与呼吸档位</label>
            <div className="segmented" style={{ width: '100%' }}>
              {(['compact', 'standard', 'relaxed'] as const).map((scale) => (
                <button
                  key={scale}
                  style={{ flex: 1, justifyContent: 'center' }}
                  className={`segmented-item ${tuning.fontScale === scale ? 'active' : ''}`}
                  onClick={() => onChangeTuning({ ...tuning, fontScale: scale })}
                >
                  {scale === 'compact' ? '紧凑' : scale === 'standard' ? '标准' : '舒展'}
                </button>
              ))}
            </div>
          </div>

          <div className="tuning-row">
            <label className="tuning-label">正文体裁</label>
            <div className="segmented" style={{ width: '100%' }}>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={`segmented-item ${tuning.bodyFontStyle === 'sans' ? 'active' : ''}`}
                onClick={() => onChangeTuning({ ...tuning, bodyFontStyle: 'sans' })}
              >
                无衬线黑体（屏幕易读）
              </button>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={`segmented-item ${tuning.bodyFontStyle === 'serif' ? 'active' : ''}`}
                onClick={() => onChangeTuning({ ...tuning, bodyFontStyle: 'serif' })}
              >
                纸书宋体
              </button>
            </div>
          </div>

          <div className="tuning-row">
            <label className="tuning-label">引号质感</label>
            <div className="segmented" style={{ width: '100%' }}>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={`segmented-item ${tuning.quoteStyle === 'corner' ? 'active' : ''}`}
                onClick={() => onChangeTuning({ ...tuning, quoteStyle: 'corner' })}
              >
                直角引号「」
              </button>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={`segmented-item ${tuning.quoteStyle === 'curly' ? 'active' : ''}`}
                onClick={() => onChangeTuning({ ...tuning, quoteStyle: 'curly' })}
              >
                弯引号 “”
              </button>
            </div>
          </div>

          <div className="tuning-row">
            <label className="tuning-label">自定义刊头眉题（留空则读取文稿 frontmatter）</label>
            <input
              className="tuning-input"
              value={tuning.customKicker}
              placeholder="例如：ESSAY · 深度观察"
              onChange={(e) => onChangeTuning({ ...tuning, customKicker: e.target.value })}
            />
          </div>

          <div className="tuning-row">
            <label className="tuning-label">默认作者署名</label>
            <input
              className="tuning-input"
              value={tuning.customByline}
              placeholder="例如：林深 / 个人专栏"
              onChange={(e) => onChangeTuning({ ...tuning, customByline: e.target.value })}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--studio-border)', paddingTop: 8, marginTop: 8 }}>
            <label className="tuning-toggle-row">
              <span>盘古之白（中西文自动留白）</span>
              <input
                type="checkbox"
                checked={tuning.enablePangu}
                onChange={(e) => onChangeTuning({ ...tuning, enablePangu: e.target.checked })}
              />
            </label>
            <label className="tuning-toggle-row">
              <span>标点质感规整（—— / ……）</span>
              <input
                type="checkbox"
                checked={tuning.enablePunctuationNorm}
                onChange={(e) =>
                  onChangeTuning({ ...tuning, enablePunctuationNorm: e.target.checked })
                }
              />
            </label>
            <label className="tuning-toggle-row">
              <span>外链自动转文末脚注 [1]</span>
              <input
                type="checkbox"
                checked={tuning.enableAutoFootnotes}
                onChange={(e) =>
                  onChangeTuning({ ...tuning, enableAutoFootnotes: e.target.checked })
                }
              />
            </label>
            <label className="tuning-toggle-row">
              <span>章节杂志数字编号 (01 / 02)</span>
              <input
                type="checkbox"
                checked={tuning.showSectionNumbers}
                onChange={(e) =>
                  onChangeTuning({ ...tuning, showSectionNumbers: e.target.checked })
                }
              />
            </label>
          </div>
        </div>
      )}

      {/* Preview Canvas */}
      <div className="preview-canvas">
        {channel === 'wechat' && (
          <div className="wechat-phone-frame">
            <div className="wechat-phone-notch">
              <span>微信公众号预览</span>
              <span>{theme.name}</span>
            </div>
            <div
              className="wechat-article-mount"
              style={{ backgroundColor: theme.paperBg }}
              dangerouslySetInnerHTML={{ __html: wechatHtml }}
            />
          </div>
        )}

        {channel === 'xhs' && (
          <XhsCardDeck
            doc={doc}
            theme={theme}
            tuning={tuning}
            resolveImageSrc={resolveImageSrc}
          />
        )}

        {channel === 'pdf' && (
          <div className="pdf-sheet-frame" style={{ backgroundColor: theme.paperBg }}>
            <div dangerouslySetInnerHTML={{ __html: wechatHtml }} />
          </div>
        )}

        {channel === 'markdown' && (
          <div className="clean-md-sheet">
            <div className="clean-md-header">
              <span>已应用中文微排版清洗 · 适配知乎 / 飞书 / Notion / 博客</span>
              <span>{cleanMarkdown.length} chars</span>
            </div>
            <pre className="clean-md-pre">{cleanMarkdown}</pre>
          </div>
        )}
      </div>
    </section>
  );
};
