import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Heading2,
  Image as ImageIcon,
  Minus,
  Quote,
  Sparkles,
  TextQuote,
} from 'lucide-react';
import type { EditorialDocument } from '../types/editorial';

interface EditorPaneProps {
  value: string;
  doc: EditorialDocument;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  onChange: (next: string) => void;
  onOpenDirector: () => void;
  onDropImageFile: (file: File) => Promise<string | null>;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  value,
  doc,
  saveStatus,
  onChange,
  onOpenDirector,
  onDropImageFile,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const savedPath = await onDropImageFile(file);
      if (savedPath) {
        const defaultCaption = file.name.replace(/\.[^.]+$/, '');
        insertSnippet(`\n![${defaultCaption}](${savedPath})\n`);
      }
    }
  };

  return (
    <section className="editor-pane">
      <div className="editor-toolbar">
        <div className="editor-toolbar-group">
          <button
            className="btn"
            onClick={() => insertSnippet('\n## ', '\n', '章节标题')}
            title="插入带编号的杂志章节标题"
          >
            <Heading2 size={14} />
            章节
          </button>
          <button
            className="btn"
            onClick={() => insertSnippet('\n> ! ', '\n', '这里放一句最有张力的杂志抽拉金句')}
            title="插入杂志抽拉金句 (Pull-Quote)"
          >
            <TextQuote size={14} />
            金句
          </button>
          <button
            className="btn"
            onClick={() => insertSnippet('\n> ', '\n', '引用段落')}
            title="插入引用块"
          >
            <Quote size={14} />
            引用
          </button>
          <button
            className="btn"
            onClick={() => fileInputRef.current?.click()}
            title="插入本地图片并自动归档至 assets/"
          >
            <ImageIcon size={14} />
            插图
          </button>
          <button
            className="btn btn-icon"
            onClick={() => insertSnippet('\n---\n')}
            title="插入出版物分割符"
          >
            <Minus size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              void handleImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <div className="editor-toolbar-group">
          {doc.longParagraphLines.length > 0 && (
            <span
              className="warning-pill"
              title={`第 ${doc.longParagraphLines.join('、')} 行段落超过 145 字，手机阅读容易产生压迫感，可点击「一键排版」自动按句意拆段`}
            >
              <AlertTriangle size={12} />
              {doc.longParagraphLines.length} 处长段待拆
            </span>
          )}
          <button
            className="btn btn-director"
            onClick={onOpenDirector}
            title="一键将凌乱纯文本编排成杂志特稿"
          >
            <Sparkles size={13} />
            一键排版
          </button>
        </div>
      </div>

      <div
        className={`editor-textarea-wrap ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          void handleImageFiles(e.dataTransfer.files);
        }}
      >
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="在这里直接写作，或者粘贴任意无格式纯文本初稿，再点击右上角「一键排版」……&#10;&#10;支持直接将本地图片拖入编辑区自动归档并生成图注。"
          spellCheck={false}
        />
      </div>

      <div className="editor-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span>{doc.wordCount.toLocaleString()} 字</span>
          <span>约 {doc.readingMinutes} 分钟阅读</span>
          {doc.footnotes.length > 0 && <span>{doc.footnotes.length} 条自动脚注</span>}
        </div>
        <div>
          {saveStatus === 'saving'
            ? '正在保存…'
            : saveStatus === 'saved'
              ? '已自动保存至本地 .md'
              : '未保存'}
        </div>
      </div>
    </section>
  );
};
