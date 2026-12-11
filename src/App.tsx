import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Home,
  Keyboard,
  LayoutPanelLeft,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type {
  AIProviderConfig,
  ExportChannel,
  LocalFileEntry,
  ThemeId,
  TuningOptions,
} from './types/editorial';
import { DEFAULT_TUNING } from './engine/themes';
import { parseEditorialDocument } from './engine/parser';
import { runLocalDirector } from './engine/localDirector';
import { SAMPLE_ARTICLES } from './samples/welcomeArticle';
import { Sidebar } from './components/Sidebar';
import { EditorPane } from './components/EditorPane';
import { PreviewPane } from './components/PreviewPane';
import { DirectorModal } from './components/DirectorModal';
import { SettingsModal } from './components/SettingsModal';
import { DeskLauncher } from './components/DeskLauncher';
import { TypewriterStage } from './components/TypewriterStage';

type StudioStage = 'desk' | 'typewriter' | 'studio';

const DEFAULT_AI_CONFIG: AIProviderConfig = {
  provider: 'offline',
  openaiBaseUrl: 'https://api.deepseek.com/v1',
  openaiApiKey: '',
  openaiModel: 'deepseek-chat',
  ollamaBaseUrl: 'http://localhost:11434',
  ollamaModel: 'qwen2.5:7b',
};

export const App: React.FC = () => {
  const [stage, setStage] = useState<StudioStage>('desk');
  const [vaultPath, setVaultPath] = useState<string>('');
  const [files, setFiles] = useState<LocalFileEntry[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  const [markdown, setMarkdown] = useState<string>(SAMPLE_ARTICLES[0].content);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');

  const [themeId, setThemeId] = useState<ThemeId>('editorial');
  const [channel, setChannel] = useState<ExportChannel>('wechat');
  const [tuning, setTuning] = useState<TuningOptions>(DEFAULT_TUNING);
  const [aiConfig, setAiConfig] = useState<AIProviderConfig>(DEFAULT_AI_CONFIG);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [showDirector, setShowDirector] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const memoryFilesRef = useRef<Record<string, string>>({
    [SAMPLE_ARTICLES[0].name]: SAMPLE_ARTICLES[0].content,
    [SAMPLE_ARTICLES[1].name]: SAMPLE_ARTICLES[1].content,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Bootstrap desktop vault + saved settings
  useEffect(() => {
    const init = async () => {
      if (window.folio?.isDesktop) {
        const saved = await window.folio.getSettings();
        if (
          saved.themeId === 'editorial' ||
          saved.themeId === 'parchment' ||
          saved.themeId === 'gallery'
        ) {
          setThemeId(saved.themeId);
        }
        if (saved.tuning && typeof saved.tuning === 'object') {
          setTuning({ ...DEFAULT_TUNING, ...(saved.tuning as Partial<TuningOptions>) });
        }
        if (saved.aiConfig && typeof saved.aiConfig === 'object') {
          setAiConfig({ ...DEFAULT_AI_CONFIG, ...(saved.aiConfig as Partial<AIProviderConfig>) });
        }

        let folder = typeof saved.vaultPath === 'string' ? saved.vaultPath : '';
        if (!folder) {
          folder = await window.folio.ensureDefaultVault(SAMPLE_ARTICLES);
          await window.folio.saveSettings({ vaultPath: folder });
        }
        setVaultPath(folder);

        const list = await window.folio.listFiles(folder);
        setFiles(list);
        if (list.length > 0) {
          const content = await window.folio.readFile(list[0].path);
          setActiveFilePath(list[0].path);
          setMarkdown(content);
        }
      } else {
        const demoList: LocalFileEntry[] = SAMPLE_ARTICLES.map((a, idx) => ({
          name: a.name,
          path: a.name,
          updatedAt: Date.now() - idx * 60000,
        }));
        setFiles(demoList);
        setActiveFilePath(demoList[0].path);
        setMarkdown(SAMPLE_ARTICLES[0].content);
      }
    };
    void init();
  }, []);

  // Auto-save active markdown file with debounce
  useEffect(() => {
    if (!activeFilePath) return;
    setSaveStatus('saving');
    const timer = setTimeout(async () => {
      if (window.folio?.isDesktop) {
        await window.folio.writeFile(activeFilePath, markdown);
      } else {
        memoryFilesRef.current[activeFilePath] = markdown;
      }
      setSaveStatus('saved');
    }, 350);
    return () => clearTimeout(timer);
  }, [markdown, activeFilePath]);

  const parsedDoc = useMemo(() => parseEditorialDocument(markdown, tuning), [markdown, tuning]);

  const handleSelectFile = async (file: LocalFileEntry) => {
    setActiveFilePath(file.path);
    if (window.folio?.isDesktop) {
      const content = await window.folio.readFile(file.path);
      setMarkdown(content);
    } else {
      setMarkdown(memoryFilesRef.current[file.path] || '');
    }
  };

  const handleOpenFolder = async () => {
    if (!window.folio?.openFolderDialog) {
      showToast('请在桌面客户端中切换本地文件夹');
      return;
    }
    const chosen = await window.folio.openFolderDialog();
    if (!chosen) return;
    setVaultPath(chosen);
    await window.folio.saveSettings({ vaultPath: chosen });
    const list = await window.folio.listFiles(chosen);
    setFiles(list);
    if (list.length > 0) {
      const content = await window.folio.readFile(list[0].path);
      setActiveFilePath(list[0].path);
      setMarkdown(content);
    } else {
      setActiveFilePath(null);
      setMarkdown('');
    }
    showToast(`已切换至本地文稿库：${chosen.split(/[\\/]/).pop()}`);
  };

  const createDraftFile = async (initialContent: string, prefix = '新文稿') => {
    const today = new Date().toISOString().slice(0, 10);
    if (window.folio?.isDesktop && vaultPath) {
      const created = await window.folio.createFile(vaultPath, `${prefix}-${today}.md`, initialContent);
      const list = await window.folio.listFiles(vaultPath);
      setFiles(list);
      setActiveFilePath(created.path);
      setMarkdown(initialContent);
      return created;
    } else {
      const name = `${prefix}-${files.length + 1}.md`;
      memoryFilesRef.current[name] = initialContent;
      const entry: LocalFileEntry = { name, path: name, updatedAt: Date.now() };
      setFiles((prev) => [entry, ...prev]);
      setActiveFilePath(name);
      setMarkdown(initialContent);
      return entry;
    }
  };

  const handleCreateFile = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const template = `---
kicker: ESSAY · 专栏
title: 未命名文章
standfirst: 在这里写一句两行以内的杂志导语，点明这篇文章的核心问题。
author: ${tuning.customByline || '素刊作者'}
date: ${today}
---

在这里开始写作，或直接粘贴纯文本初稿并点击「一键排版」。
`;
    const created = await createDraftFile(template, '新文稿');
    showToast(`已新建文稿：${created.name}`);
  };

  const handleStartTypewriter = async (createNew: boolean) => {
    if (createNew) {
      await createDraftFile('', '手稿');
      showToast('已装入一张全新空白稿纸');
    }
    setStage('typewriter');
  };

  const handlePasteToPress = async (pastedText: string, autoRunDirector: boolean) => {
    let finalContent = pastedText;
    if (autoRunDirector) {
      const directed = runLocalDirector(pastedText, tuning, 'structural');
      finalContent = directed.formattedMarkdown;
    }
    await createDraftFile(finalContent, '排印稿');
    setStage('studio');
    showToast(
      autoRunDirector
        ? '已自动完成杂志结构排版与中文微排版，随时可切换主题或导出'
        : '已贴入排印台，可随时点击「一键排版」'
    );
  };

  const handleSelectManuscript = async (
    file: LocalFileEntry,
    targetStage: 'typewriter' | 'studio'
  ) => {
    await handleSelectFile(file);
    setStage(targetStage);
  };

  const handleDeleteFile = async (file: LocalFileEntry) => {
    if (window.folio?.isDesktop) {
      await window.folio.deleteFile(file.path);
      const list = await window.folio.listFiles(vaultPath);
      setFiles(list);
      if (activeFilePath === file.path) {
        if (list.length > 0) {
          const content = await window.folio.readFile(list[0].path);
          setActiveFilePath(list[0].path);
          setMarkdown(content);
        } else {
          setActiveFilePath(null);
          setMarkdown('');
        }
      }
      showToast(`已将「${file.name}」移入废纸篓`);
    } else {
      setFiles((prev) => prev.filter((f) => f.path !== file.path));
    }
  };

  const handleDropImageFile = async (file: File): Promise<string | null> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || '');
        if (window.folio?.isDesktop && vaultPath) {
          const saved = await window.folio.saveImageAsset(vaultPath, file.name, dataUrl);
          showToast(`图片已归档至 ${saved.relativePath}`);
          resolve(saved.relativePath);
        } else {
          resolve(dataUrl);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  const resolveImageSrc = useCallback(
    (src: string): string => {
      if (!src || /^https?:\/\/|^data:|^folio-media:\/\//i.test(src)) {
        return src;
      }
      if (window.folio?.isDesktop && vaultPath) {
        const normalizedRel = src.replace(/^\.\//, '');
        const absPath = src.startsWith('/') ? src : `${vaultPath}/${normalizedRel}`;
        return `folio-media://local?path=${encodeURIComponent(absPath)}`;
      }
      return src;
    },
    [vaultPath]
  );

  const handleThemeChange = (next: ThemeId) => {
    setThemeId(next);
    void window.folio?.saveSettings({ themeId: next });
  };

  const handleTuningChange = (next: TuningOptions) => {
    setTuning(next);
    void window.folio?.saveSettings({ tuning: next });
  };

  const handleAiConfigSave = (next: AIProviderConfig) => {
    setAiConfig(next);
    void window.folio?.saveSettings({ aiConfig: next });
    showToast('已保存排版驱动引擎配置');
  };

  return (
    <div className="studio-root">
      {/* Top macOS Studio Bar */}
      <header className="studio-topbar">
        <div className="topbar-left">
          {stage === 'studio' && (
            <button
              className="btn btn-icon"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? '收起文稿库' : '展开文稿库'}
            >
              {sidebarOpen ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
            </button>
          )}
          <div
            className="brand-mark"
            style={{ cursor: 'pointer' }}
            onClick={() => setStage('desk')}
            title="回到素刊案头入口"
          >
            <span className="brand-folio">Folio</span>
            <span className="brand-cn">素刊</span>
          </div>
        </div>

        {/* Iconic 3-Stage Mode Switcher */}
        <div className="topbar-center">
          <div className="segmented">
            <button
              className={`segmented-item ${stage === 'desk' ? 'active' : ''}`}
              onClick={() => setStage('desk')}
            >
              <Home size={12} />
              01 案头
            </button>
            <button
              className={`segmented-item ${stage === 'typewriter' ? 'active' : ''}`}
              onClick={() => setStage('typewriter')}
            >
              <Keyboard size={12} />
              02 打字机
            </button>
            <button
              className={`segmented-item ${stage === 'studio' ? 'active' : ''}`}
              onClick={() => setStage('studio')}
            >
              <LayoutPanelLeft size={12} />
              03 排印台
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <button
            className="btn"
            onClick={() => setShowSettings(true)}
            title="配置离线引擎 / 云端 API / 本地 Ollama"
          >
            <Cpu size={13} />
            {aiConfig.provider === 'offline'
              ? '离线引擎'
              : aiConfig.provider === 'ollama'
                ? 'Ollama'
                : 'AI API'}
          </button>
          {stage === 'studio' && (
            <button
              className="btn btn-icon"
              onClick={() => setFocusMode((v) => !v)}
              title={focusMode ? '退出专注写作模式' : '进入专注写作模式（隐藏预览）'}
            >
              {focusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
        </div>
      </header>

      {/* Stage 1: Editorial Desk Launcher */}
      {stage === 'desk' && (
        <DeskLauncher
          vaultPath={vaultPath}
          files={files}
          activeFilePath={activeFilePath}
          onStartTypewriter={(createNew) => void handleStartTypewriter(createNew)}
          onPasteToPress={(text, autoRun) => void handlePasteToPress(text, autoRun)}
          onSelectManuscript={(f, target) => void handleSelectManuscript(f, target)}
          onOpenFolder={() => void handleOpenFolder()}
        />
      )}

      {/* Stage 2: Tactile Vintage Typewriter Writing Stage */}
      {stage === 'typewriter' && (
        <TypewriterStage
          value={markdown}
          doc={parsedDoc}
          saveStatus={saveStatus}
          onChange={setMarkdown}
          onNewBlankSheet={() => void createDraftFile('', '手稿')}
          onFinishToPress={() => {
            if (markdown.trim() && !markdown.trim().startsWith('---') && !markdown.includes('## ')) {
              const directed = runLocalDirector(markdown, tuning, 'structural');
              setMarkdown(directed.formattedMarkdown);
              showToast('已盖印出纸并自动整理为杂志版式');
            } else {
              showToast('已盖印出纸，进入四媒介杂志排印台');
            }
            setStage('studio');
          }}
        />
      )}

      {/* Stage 3: 3-Pane Editorial Press Studio */}
      {stage === 'studio' && (
        <main className="studio-body stage-fade-in">
          {sidebarOpen && !focusMode && (
            <Sidebar
              vaultPath={vaultPath}
              files={files}
              activeFilePath={activeFilePath}
              onSelectFile={(f) => void handleSelectFile(f)}
              onCreateFile={() => void handleCreateFile()}
              onDeleteFile={(f) => void handleDeleteFile(f)}
              onOpenFolder={() => void handleOpenFolder()}
            />
          )}

          <EditorPane
            value={markdown}
            doc={parsedDoc}
            saveStatus={saveStatus}
            onChange={setMarkdown}
            onOpenDirector={() => setShowDirector(true)}
            onDropImageFile={handleDropImageFile}
          />

          {!focusMode && (
            <PreviewPane
              doc={parsedDoc}
              themeId={themeId}
              channel={channel}
              tuning={tuning}
              onChangeTheme={handleThemeChange}
              onChangeChannel={setChannel}
              onChangeTuning={handleTuningChange}
              resolveImageSrc={resolveImageSrc}
              onToast={showToast}
            />
          )}
        </main>
      )}

      {showDirector && (
        <DirectorModal
          rawMarkdown={markdown}
          tuning={tuning}
          aiConfig={aiConfig}
          onApply={(formatted) => {
            setMarkdown(formatted);
            showToast('已应用杂志排版方案，随时可 ⌘+Z 撤销');
          }}
          onClose={() => setShowDirector(false)}
          onOpenSettings={() => {
            setShowDirector(false);
            setShowSettings(true);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          config={aiConfig}
          onSave={handleAiConfigSave}
          onClose={() => setShowSettings(false)}
        />
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={14} style={{ color: '#6ee7a8' }} />
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
