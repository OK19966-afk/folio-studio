import React, { useState } from 'react';
import {
  ArrowRight,
  ClipboardPaste,
  FileText,
  FolderOpen,
  Keyboard,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { LocalFileEntry } from '../types/editorial';

interface DeskLauncherProps {
  vaultPath: string;
  files: LocalFileEntry[];
  activeFilePath: string | null;
  onStartTypewriter: (createNew: boolean) => void;
  onPasteToPress: (pastedText: string, autoRunDirector: boolean) => void;
  onSelectManuscript: (file: LocalFileEntry, targetStage: 'typewriter' | 'studio') => void;
  onOpenFolder: () => void;
}

export const DeskLauncher: React.FC<DeskLauncherProps> = ({
  vaultPath,
  files,
  activeFilePath,
  onStartTypewriter,
  onPasteToPress,
  onSelectManuscript,
  onOpenFolder,
}) => {
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pastedDraft, setPastedDraft] = useState('');
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  const folderName = vaultPath
    ? vaultPath.split(/[\\/]/).filter(Boolean).pop() || vaultPath
    : '本地文稿库';

  const handleQuickClipboardPaste = async () => {
    setClipboardError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim().length > 0) {
        onPasteToPress(text, true);
      } else {
        setPasteBoxOpen(true);
        setClipboardError('剪贴板为空，请直接在下方粘贴你的初稿内容');
      }
    } catch {
      setPasteBoxOpen(true);
    }
  };

  return (
    <div className="desk-stage stage-fade-in">
      <div className="desk-inner">
        {/* Masthead */}
        <header className="desk-masthead">
          <div className="desk-kicker-row">
            <span className="desk-kicker">FOLIO 素刊 · PERSONAL EDITORIAL STUDIO</span>
            <button className="desk-vault-chip" onClick={onOpenFolder} title={vaultPath}>
              <FolderOpen size={12} />
              <span>{folderName}</span>
            </button>
          </div>
          <h1 className="desk-headline">今天，想以哪种方式落笔？</h1>
          <p className="desk-subline">
            像杂志编辑一样专注内容本身——沉浸于机械打字机的纸笔节奏，或将初稿贴入排印台一键成刊。
          </p>
        </header>

        {/* Two tactile mode entry cards */}
        <div className="desk-mode-grid">
          {/* Card 1: Vintage Typewriter Writing */}
          <div
            className="desk-card desk-card-typewriter"
            onClick={() => onStartTypewriter(false)}
          >
            <div className="desk-card-top">
              <span className="desk-card-index">01 / DRAFTING</span>
              <span className="desk-card-badge">机械触感 · 沉浸码字</span>
            </div>

            {/* Original clean Olivetti-inspired editorial typewriter illustration */}
            <div className="desk-visual-stage">
              <svg
                viewBox="0 0 280 148"
                className="desk-typewriter-svg"
                aria-hidden="true"
              >
                {/* Rising cream paper sheet */}
                <g className="svg-paper-group">
                  <rect
                    x="74"
                    y="12"
                    width="132"
                    height="72"
                    rx="2"
                    fill="#FAF8F3"
                    stroke="#D8D3C7"
                    strokeWidth="1"
                  />
                  <line x1="90" y1="29" x2="152" y2="29" stroke="#2C2A27" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="90" y1="40" x2="188" y2="40" stroke="#A6A196" strokeWidth="1.1" strokeLinecap="round" />
                  <line x1="90" y1="48" x2="178" y2="48" stroke="#A6A196" strokeWidth="1.1" strokeLinecap="round" />
                  <line x1="90" y1="56" x2="164" y2="56" stroke="#C96442" strokeWidth="1.2" strokeLinecap="round" />
                </g>
                {/* Platen roller */}
                <rect x="52" y="68" width="176" height="14" rx="5" fill="#2A2825" />
                <rect x="44" y="71" width="10" height="8" rx="2" fill="#524E48" />
                <rect x="226" y="71" width="10" height="8" rx="2" fill="#524E48" />
                {/* Return lever */}
                <path d="M58 68 L44 54 L66 54" fill="none" stroke="#8C867C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                {/* Typewriter body (Olivetti warm slate-charcoal shell) */}
                <path
                  d="M42 82 L238 82 L248 134 C249 138 246 141 242 141 L38 141 C34 141 31 138 32 134 Z"
                  fill="#23211E"
                />
                {/* Metallic trim strip */}
                <line x1="56" y1="88" x2="224" y2="88" stroke="#C96442" strokeWidth="1.5" strokeOpacity="0.85" />
                {/* Recessed keybed */}
                <rect x="52" y="96" width="176" height="36" rx="5" fill="#171614" />
                {/* 3 rows of vintage round keycaps */}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <circle key={`r1-${i}`} cx={68 + i * 18} cy={104} r="4.6" fill="#F2EFE8" stroke="#5A5751" strokeWidth="0.9" />
                ))}
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <circle key={`r2-${i}`} cx={77 + i * 18} cy={115} r="4.6" fill="#F2EFE8" stroke="#5A5751" strokeWidth="0.9" />
                ))}
                {/* Spacebar */}
                <rect x="96" y="123" width="88" height="5.5" rx="2.75" fill="#E8E3D9" />
              </svg>
            </div>

            <div className="desk-card-body">
              <h2 className="desk-card-title">自己码字 · 老式打字机</h2>
              <p className="desk-card-desc">
                纸张随敲击缓缓升起，伴随轻柔机械击键与换行清脆铃声，让你找回专注落笔的仪式感。写完一键盖印出纸，直达杂志排版。
              </p>
            </div>

            <div className="desk-card-actions" onClick={(e) => e.stopPropagation()}>
              <button
                className="btn btn-primary"
                onClick={() => onStartTypewriter(false)}
              >
                <Keyboard size={13} />
                继续当前文稿
              </button>
              <button
                className="btn btn-outline"
                onClick={() => onStartTypewriter(true)}
              >
                <Plus size={13} />
                换一张空白新纸
              </button>
            </div>
          </div>

          {/* Card 2: Paste & Instant Editorial Press */}
          <div className="desk-card desk-card-press">
            <div className="desk-card-top">
              <span className="desk-card-index">02 / TYPESETTING</span>
              <span className="desk-card-badge">粘贴即排 · 一稿四出</span>
            </div>

            {!pasteBoxOpen ? (
              <>
                <div
                  className="desk-visual-stage desk-visual-press"
                  onClick={() => setPasteBoxOpen(true)}
                >
                  <div className="mini-editorial-sheet">
                    <div className="mini-sheet-kicker">ESSAY · ISSUE 01</div>
                    <div className="mini-sheet-title">好的排版，是一种克制的秩序</div>
                    <div className="mini-sheet-rule" />
                    <div className="mini-sheet-lines">
                      <span style={{ width: '92%' }} />
                      <span style={{ width: '100%' }} />
                      <span style={{ width: '78%' }} />
                    </div>
                    <div className="mini-sheet-quote">
                      「把繁琐格式交给素刊，把时间留给思考本身。」
                    </div>
                    <div className="mini-sheet-chips">
                      <span>公众号</span>
                      <span>小红书卡</span>
                      <span>PDF</span>
                      <span>Markdown</span>
                    </div>
                  </div>
                </div>

                <div className="desk-card-body">
                  <h2 className="desk-card-title">复制粘贴 · 杂志排印台</h2>
                  <p className="desk-card-desc">
                    已经在别处写完初稿？直接粘贴无格式纯文本，自动完成盘古之白、呼吸断段、金句提炼与三套当代杂志美学排印。
                  </p>
                </div>

                <div className="desk-card-actions">
                  <button
                    className="btn btn-director"
                    onClick={() => void handleQuickClipboardPaste()}
                  >
                    <ClipboardPaste size={13} />
                    读取剪贴板并一键成刊
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => setPasteBoxOpen(true)}
                  >
                    手动贴入初稿
                    <ArrowRight size={13} />
                  </button>
                </div>
              </>
            ) : (
              <div className="desk-paste-panel">
                <textarea
                  className="desk-paste-textarea"
                  value={pastedDraft}
                  onChange={(e) => setPastedDraft(e.target.value)}
                  placeholder="在这里 ⌘+V 粘贴任意凌乱的纯文本或 Markdown 初稿……"
                  autoFocus
                />
                {clipboardError && (
                  <div className="desk-paste-hint">{clipboardError}</div>
                )}
                <div className="desk-card-actions">
                  <button
                    className="btn btn-director"
                    disabled={!pastedDraft.trim()}
                    onClick={() => onPasteToPress(pastedDraft, true)}
                  >
                    <Sparkles size={13} />
                    一键智能排印成刊
                  </button>
                  <button
                    className="btn btn-outline"
                    disabled={!pastedDraft.trim()}
                    onClick={() => onPasteToPress(pastedDraft, false)}
                  >
                    原文直接进入排印台
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      setPasteBoxOpen(false);
                      setClipboardError(null);
                    }}
                  >
                    返回
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent local manuscripts shelf */}
        {files.length > 0 && (
          <section className="desk-archive-shelf">
            <div className="desk-shelf-header">
              <span>近期案头文稿 · ARCHIVE ({files.length})</span>
              <span style={{ color: 'var(--studio-ink-muted)', fontWeight: 400 }}>
                纯本地 .md 文件存储，随时切换打字机或排印台
              </span>
            </div>
            <div className="desk-shelf-list">
              {files.slice(0, 6).map((file) => {
                const isCurrent = file.path === activeFilePath;
                const label = file.name.replace(/\.(md|markdown|txt)$/i, '');
                return (
                  <div
                    key={file.path}
                    className={`desk-folio-item ${isCurrent ? 'current' : ''}`}
                    onClick={() => onSelectManuscript(file, 'studio')}
                  >
                    <div className="desk-folio-left">
                      <FileText size={13} style={{ color: 'var(--studio-terracotta)', flexShrink: 0 }} />
                      <span className="desk-folio-title">{label}</span>
                    </div>
                    <div className="desk-folio-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="desk-mini-btn"
                        onClick={() => onSelectManuscript(file, 'typewriter')}
                      >
                        打字机续写
                      </button>
                      <button
                        className="desk-mini-btn primary"
                        onClick={() => onSelectManuscript(file, 'studio')}
                      >
                        进入排印
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
