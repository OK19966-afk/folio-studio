import React from 'react';
import { FileText, FolderOpen, Plus, Trash2 } from 'lucide-react';
import type { LocalFileEntry } from '../types/editorial';

interface SidebarProps {
  vaultPath: string;
  files: LocalFileEntry[];
  activeFilePath: string | null;
  onSelectFile: (file: LocalFileEntry) => void;
  onCreateFile: () => void;
  onDeleteFile: (file: LocalFileEntry) => void;
  onOpenFolder: () => void;
}

function formatDateShort(ms: number): string {
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  vaultPath,
  files,
  activeFilePath,
  onSelectFile,
  onCreateFile,
  onDeleteFile,
  onOpenFolder,
}) => {
  const folderDisplayName = vaultPath
    ? vaultPath.split(/[\\/]/).filter(Boolean).pop() || vaultPath
    : '本地演示文稿库';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="vault-info" title={vaultPath}>
          <div className="vault-label">本地文稿库</div>
          <div className="vault-name">{folderDisplayName}</div>
        </div>
        <button
          className="btn btn-icon"
          onClick={onOpenFolder}
          title="切换本地 Markdown 文件夹"
        >
          <FolderOpen size={15} />
        </button>
      </div>

      <div className="sidebar-actions">
        <button
          className="btn btn-outline"
          style={{ flex: 1 }}
          onClick={onCreateFile}
        >
          <Plus size={14} />
          新建文稿
        </button>
      </div>

      <div className="file-list">
        {files.length === 0 ? (
          <div
            style={{
              padding: '28px 14px',
              textAlign: 'center',
              fontSize: 12.5,
              color: 'var(--studio-ink-muted)',
              lineHeight: 1.7,
            }}
          >
            文件夹暂无文稿
            <br />
            点击上方「新建文稿」开始写作
          </div>
        ) : (
          files.map((file) => {
            const isActive = file.path === activeFilePath;
            const displayTitle = file.name.replace(/\.(md|markdown|txt)$/i, '');
            return (
              <div
                key={file.path}
                className={`file-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectFile(file)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                  <FileText
                    size={14}
                    style={{
                      flexShrink: 0,
                      color: isActive ? 'var(--studio-terracotta)' : 'var(--studio-ink-muted)',
                    }}
                  />
                  <div className="file-item-text">
                    <div className="file-item-title">{displayTitle}</div>
                    <div className="file-item-meta">{formatDateShort(file.updatedAt)}</div>
                  </div>
                </div>
                <button
                  className="file-delete-btn"
                  title="移到废纸篓"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFile(file);
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
