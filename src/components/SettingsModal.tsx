import React, { useState } from 'react';
import { Check, Cpu, RefreshCw, X } from 'lucide-react';
import type { AIProviderConfig, AIProviderType } from '../types/editorial';

interface SettingsModalProps {
  config: AIProviderConfig;
  onSave: (next: AIProviderConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ config, onSave, onClose }) => {
  const [draft, setDraft] = useState<AIProviderConfig>(config);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<string>('');

  const handleProbeOllama = async () => {
    setOllamaStatus('正在检测本地 Ollama…');
    try {
      if (window.folio?.checkOllamaModels) {
        const res = await window.folio.checkOllamaModels(draft.ollamaBaseUrl);
        if (res.ok && res.models.length > 0) {
          setOllamaModels(res.models);
          if (!draft.ollamaModel) {
            setDraft((d) => ({ ...d, ollamaModel: res.models[0] }));
          }
          setOllamaStatus(`已连接本地 Ollama，检测到 ${res.models.length} 个模型`);
        } else {
          setOllamaStatus('未检测到运行中的 Ollama 服务（默认端口 11434）');
        }
      } else {
        setOllamaStatus('请在桌面客户端中检测本地 Ollama');
      }
    } catch {
      setOllamaStatus('检测失败，请确认 Ollama 已启动');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Cpu size={16} />
            排版驱动引擎设置
          </div>
          <button className="btn btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tuning-row">
            <label className="tuning-label">选择「一键排版」驱动方式</label>
            <div className="segmented" style={{ width: '100%' }}>
              {(
                [
                  { id: 'offline', label: '离线规则引擎' },
                  { id: 'openai', label: '云端通用 API' },
                  { id: 'ollama', label: '本地 Ollama' },
                ] as { id: AIProviderType; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  style={{ flex: 1, justifyContent: 'center' }}
                  className={`segmented-item ${draft.provider === item.id ? 'active' : ''}`}
                  onClick={() => setDraft({ ...draft, provider: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {draft.provider === 'offline' && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: '#f7f5ef',
                border: '1px solid var(--studio-border)',
                fontSize: 12.5,
                color: 'var(--studio-ink-secondary)',
                lineHeight: 1.7,
              }}
            >
              完全离线运行，不消耗任何 Token，稿件 100% 留在本机：自动识别标题与章节编号、拆分移动端过长段落、提取杂志抽拉金句、执行盘古之白与出版级标点清洗。
            </div>
          )}

          {draft.provider === 'openai' && (
            <div>
              <div className="tuning-row">
                <label className="tuning-label">
                  API Base URL（兼容 OpenAI / DeepSeek / OpenRouter / Gemini 兼容端点）
                </label>
                <input
                  className="tuning-input"
                  value={draft.openaiBaseUrl}
                  placeholder="https://api.deepseek.com/v1"
                  onChange={(e) => setDraft({ ...draft, openaiBaseUrl: e.target.value })}
                />
              </div>
              <div className="tuning-row">
                <label className="tuning-label">API Key（仅保存在你本机配置中）</label>
                <input
                  className="tuning-input"
                  type="password"
                  value={draft.openaiApiKey}
                  placeholder="sk-..."
                  onChange={(e) => setDraft({ ...draft, openaiApiKey: e.target.value })}
                />
              </div>
              <div className="tuning-row">
                <label className="tuning-label">模型名称</label>
                <input
                  className="tuning-input"
                  value={draft.openaiModel}
                  placeholder="deepseek-chat / gpt-4o-mini / claude-3-5-sonnet"
                  onChange={(e) => setDraft({ ...draft, openaiModel: e.target.value })}
                />
              </div>
            </div>
          )}

          {draft.provider === 'ollama' && (
            <div>
              <div className="tuning-row">
                <label className="tuning-label">本地 Ollama 地址</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="tuning-input"
                    value={draft.ollamaBaseUrl}
                    placeholder="http://localhost:11434"
                    onChange={(e) => setDraft({ ...draft, ollamaBaseUrl: e.target.value })}
                  />
                  <button className="btn btn-outline" onClick={() => void handleProbeOllama()}>
                    <RefreshCw size={13} />
                    检测模型
                  </button>
                </div>
              </div>

              <div className="tuning-row">
                <label className="tuning-label">本地模型名称</label>
                {ollamaModels.length > 0 ? (
                  <select
                    className="tuning-input"
                    value={draft.ollamaModel}
                    onChange={(e) => setDraft({ ...draft, ollamaModel: e.target.value })}
                  >
                    {ollamaModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="tuning-input"
                    value={draft.ollamaModel}
                    placeholder="qwen2.5:7b / llama3.1:8b"
                    onChange={(e) => setDraft({ ...draft, ollamaModel: e.target.value })}
                  />
                )}
              </div>

              {ollamaStatus && (
                <div style={{ fontSize: 12, color: 'var(--studio-ink-secondary)', marginTop: 6 }}>
                  {ollamaStatus}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>
            取消
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
          >
            <Check size={14} />
            保存引擎配置
          </button>
        </div>
      </div>
    </div>
  );
};
