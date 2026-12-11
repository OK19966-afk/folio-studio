import React, { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AIProviderConfig,
  DirectorMode,
  DirectorResult,
  TuningOptions,
} from '../types/editorial';
import { runEditorialDirector } from '../engine/aiDirector';

interface DirectorModalProps {
  rawMarkdown: string;
  tuning: TuningOptions;
  aiConfig: AIProviderConfig;
  onApply: (formattedMarkdown: string) => void;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const DirectorModal: React.FC<DirectorModalProps> = ({
  rawMarkdown,
  tuning,
  aiConfig,
  onApply,
  onClose,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<DirectorMode>('structural');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DirectorResult | null>(null);

  const providerLabel =
    aiConfig.provider === 'offline'
      ? '离线本地规则引擎（零网络 · 秒出）'
      : aiConfig.provider === 'ollama'
        ? `本地 Ollama (${aiConfig.ollamaModel || 'qwen2.5:7b'})`
        : `云端 API (${aiConfig.openaiModel || 'gpt-4o-mini'})`;

  const handleRun = async () => {
    setIsRunning(true);
    setError(null);
    try {
      const res = await runEditorialDirector(rawMarkdown, tuning, mode, aiConfig);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Sparkles size={16} style={{ color: 'var(--studio-terracotta)' }} />
            Folio 排版导演台
          </div>
          <button className="btn btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div className="segmented">
              <button
                className={`segmented-item ${mode === 'structural' ? 'active' : ''}`}
                onClick={() => setMode('structural')}
              >
                结构导演（严守原文 0 改写）
              </button>
              <button
                className={`segmented-item ${mode === 'editor' ? 'active' : ''}`}
                onClick={() => setMode('editor')}
              >
                特稿编辑（含标题与导语润色）
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--studio-ink-muted)' }}>
                当前引擎：{providerLabel}
              </span>
              <button className="btn btn-outline" onClick={onOpenSettings}>
                <Settings size={13} />
                切换引擎
              </button>
            </div>
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: '#f7f5ef',
              border: '1px solid var(--studio-border)',
              fontSize: 12.5,
              color: 'var(--studio-ink-secondary)',
              lineHeight: 1.65,
            }}
          >
            {mode === 'structural'
              ? '结构导演模式：像杂志美术总监一样整理稿件——自动拆分手机端过长段落、识别章节标题、提炼 1–2 处抽拉金句（Pull-Quote）、补齐盘古之白与出版标点，并做程序级校验，绝不篡改作者正文。'
              : '特稿编辑模式：在结构化排版之外，允许 AI 优化平淡主标题、撰写杂志开篇导语（Standfirst）并轻度修顺病句（保留作者本人声音，拒绝俗套自媒体腔）。'}
          </div>

          {error && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 8,
                background: '#fdf0ec',
                border: '1px solid #ecc6b9',
                color: '#a63d2f',
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          {result && (
            <>
              <div
                style={{
                  marginTop: 14,
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: result.fidelityVerified ? '#eff6f1' : '#fdf6ec',
                  border: `1px solid ${result.fidelityVerified ? '#cde2d2' : '#ecd9b9'}`,
                  fontSize: 12.5,
                  color: result.fidelityVerified ? '#245836' : '#85581b',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <ShieldCheck size={15} />
                  {result.fidelityNote}
                </div>
                <ul style={{ margin: '6px 0 0 18px', padding: 0, lineHeight: 1.6 }}>
                  {result.summary.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="diff-grid">
                <div className="diff-box">
                  <div className="diff-box-head">原始文稿</div>
                  <pre className="diff-box-pre">{rawMarkdown}</pre>
                </div>
                <div className="diff-box" style={{ borderColor: 'var(--studio-terracotta)' }}>
                  <div
                    className="diff-box-head"
                    style={{ background: 'var(--studio-terracotta-soft)', color: 'var(--studio-terracotta)' }}
                  >
                    杂志排版成稿预览
                  </div>
                  <pre className="diff-box-pre">{result.formattedMarkdown}</pre>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>
            取消
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-outline"
              onClick={() => void handleRun()}
              disabled={isRunning}
            >
              {isRunning ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
              {result ? '重新编排' : '开始一键排版'}
            </button>
            {result && (
              <button
                className="btn btn-director"
                onClick={() => {
                  onApply(result.formattedMarkdown);
                  onClose();
                }}
              >
                <CheckCircle2 size={14} />
                采纳并应用到编辑区
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
