import type { LocalFileEntry } from './editorial';

export interface FolioBridge {
  isDesktop: boolean;
  getSettings: () => Promise<Record<string, unknown>>;
  saveSettings: (settings: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  ensureDefaultVault: (seedFiles: { name: string; content: string }[]) => Promise<string>;
  openFolderDialog: () => Promise<string | null>;
  listFiles: (folderPath: string) => Promise<LocalFileEntry[]>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, content: string) => Promise<{ ok: boolean }>;
  createFile: (folderPath: string, fileName: string, content: string) => Promise<LocalFileEntry>;
  deleteFile: (filePath: string) => Promise<{ ok: boolean }>;
  saveImageAsset: (
    folderPath: string,
    fileName: string,
    base64Data: string
  ) => Promise<{ relativePath: string; absolutePath: string }>;
  revealInFinder: (targetPath: string) => Promise<void>;
  copyWechatHtml: (html: string, plainText: string) => Promise<{ ok: boolean }>;
  copyPlainText: (text: string) => Promise<{ ok: boolean }>;
  exportPdf: (
    html: string,
    suggestedTitle: string
  ) => Promise<{ ok: boolean; canceled?: boolean; filePath?: string }>;
  exportXhsCards: (
    cardHtmlList: string[],
    suggestedFolderName: string
  ) => Promise<{ ok: boolean; canceled?: boolean; outDir?: string; count?: number }>;
  aiProxyRequest: (req: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  }) => Promise<{ ok: boolean; status: number; body: string }>;
  checkOllamaModels: (baseUrl: string) => Promise<{ ok: boolean; models: string[] }>;
}

declare global {
  interface Window {
    folio?: FolioBridge;
  }
}

export {};
