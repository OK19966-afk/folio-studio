import { contextBridge, ipcRenderer } from 'electron';

const folioApi = {
  isDesktop: true,
  getSettings: () => ipcRenderer.invoke('folio:get-settings'),
  saveSettings: (settings: Record<string, unknown>) =>
    ipcRenderer.invoke('folio:save-settings', settings),
  ensureDefaultVault: (seedFiles: { name: string; content: string }[]) =>
    ipcRenderer.invoke('folio:ensure-default-vault', seedFiles),
  openFolderDialog: () => ipcRenderer.invoke('folio:open-folder-dialog'),
  listFiles: (folderPath: string) => ipcRenderer.invoke('folio:list-files', folderPath),
  readFile: (filePath: string) => ipcRenderer.invoke('folio:read-file', filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('folio:write-file', filePath, content),
  createFile: (folderPath: string, fileName: string, content: string) =>
    ipcRenderer.invoke('folio:create-file', folderPath, fileName, content),
  deleteFile: (filePath: string) => ipcRenderer.invoke('folio:delete-file', filePath),
  saveImageAsset: (folderPath: string, fileName: string, base64Data: string) =>
    ipcRenderer.invoke('folio:save-image-asset', folderPath, fileName, base64Data),
  revealInFinder: (targetPath: string) => ipcRenderer.invoke('folio:reveal-in-finder', targetPath),
  copyWechatHtml: (html: string, plainText: string) =>
    ipcRenderer.invoke('folio:copy-wechat-html', html, plainText),
  copyPlainText: (text: string) => ipcRenderer.invoke('folio:copy-plain-text', text),
  exportPdf: (html: string, suggestedTitle: string) =>
    ipcRenderer.invoke('folio:export-pdf', html, suggestedTitle),
  exportXhsCards: (cardHtmlList: string[], suggestedFolderName: string) =>
    ipcRenderer.invoke('folio:export-xhs-cards', cardHtmlList, suggestedFolderName),
  aiProxyRequest: (req: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  }) => ipcRenderer.invoke('folio:ai-proxy-request', req),
  checkOllamaModels: (baseUrl: string) => ipcRenderer.invoke('folio:check-ollama-models', baseUrl),
};

contextBridge.exposeInMainWorld('folio', folioApi);
