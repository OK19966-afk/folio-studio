import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  net,
  protocol,
  shell,
} from 'electron';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

let mainWindow: BrowserWindow | null = null;

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'folio-settings.json');
}

function getDefaultVaultPath(): string {
  return path.join(app.getPath('documents'), 'Folio 素刊文稿');
}

async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'folio-media',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    title: 'Folio 素刊',
    width: 1460,
    height: 920,
    minWidth: 1120,
    minHeight: 700,
    backgroundColor: '#F7F6F3',
    autoHideMenuBar: process.platform !== 'darwin',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Custom protocol for cleanly displaying local workspace images in preview & exports
  protocol.handle('folio-media', (request) => {
    try {
      const url = new URL(request.url);
      const rawFilePath = decodeURIComponent(url.searchParams.get('path') || '');
      if (!rawFilePath) {
        return new Response('Missing path', { status: 400 });
      }
      return net.fetch(pathToFileURL(rawFilePath).toString());
    } catch {
      return new Response('Invalid media path', { status: 400 });
    }
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ---------------- IPC: Settings & Local Vault ----------------

ipcMain.handle('folio:get-settings', async () => {
  try {
    const raw = await fs.readFile(getSettingsPath(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
});

ipcMain.handle('folio:save-settings', async (_event, nextSettings: Record<string, unknown>) => {
  try {
    const existing = await fs
      .readFile(getSettingsPath(), 'utf-8')
      .then((r) => JSON.parse(r))
      .catch(() => ({}));
    const merged = { ...existing, ...nextSettings };
    await fs.writeFile(getSettingsPath(), JSON.stringify(merged, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('folio:ensure-default-vault', async (_event, seedFiles: { name: string; content: string }[]) => {
  const vaultPath = getDefaultVaultPath();
  await ensureDir(vaultPath);
  const existing = await fs.readdir(vaultPath);
  const hasMd = existing.some((f) => f.endsWith('.md'));
  if (!hasMd && Array.isArray(seedFiles)) {
    for (const file of seedFiles) {
      await fs.writeFile(path.join(vaultPath, file.name), file.content, 'utf-8');
    }
  }
  return vaultPath;
});

ipcMain.handle('folio:open-folder-dialog', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择本地 Markdown 文稿文件夹',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('folio:list-files', async (_event, folderPath: string) => {
  try {
    await ensureDir(folderPath);
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    const mdFiles = [];
    for (const entry of entries) {
      if (entry.isFile() && /\.(md|markdown|txt)$/i.test(entry.name) && !entry.name.startsWith('.')) {
        const fullPath = path.join(folderPath, entry.name);
        const stat = await fs.stat(fullPath);
        mdFiles.push({
          name: entry.name,
          path: fullPath,
          updatedAt: stat.mtimeMs,
        });
      }
    }
    mdFiles.sort((a, b) => b.updatedAt - a.updatedAt);
    return mdFiles;
  } catch {
    return [];
  }
});

ipcMain.handle('folio:read-file', async (_event, filePath: string) => {
  return fs.readFile(filePath, 'utf-8');
});

ipcMain.handle('folio:write-file', async (_event, filePath: string, content: string) => {
  await fs.writeFile(filePath, content, 'utf-8');
  return { ok: true };
});

ipcMain.handle('folio:create-file', async (_event, folderPath: string, fileName: string, content: string) => {
  await ensureDir(folderPath);
  const safeName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
  let targetPath = path.join(folderPath, safeName);
  let counter = 1;
  while (true) {
    try {
      await fs.access(targetPath);
      const base = safeName.replace(/\.md$/i, '');
      targetPath = path.join(folderPath, `${base}-${counter}.md`);
      counter++;
    } catch {
      break;
    }
  }
  await fs.writeFile(targetPath, content, 'utf-8');
  const stat = await fs.stat(targetPath);
  return {
    name: path.basename(targetPath),
    path: targetPath,
    updatedAt: stat.mtimeMs,
  };
});

ipcMain.handle('folio:delete-file', async (_event, filePath: string) => {
  await shell.trashItem(filePath);
  return { ok: true };
});

ipcMain.handle('folio:save-image-asset', async (_event, folderPath: string, fileName: string, base64Data: string) => {
  const assetsDir = path.join(folderPath, 'assets');
  await ensureDir(assetsDir);
  const ext = path.extname(fileName) || '.png';
  const safeBase = path
    .basename(fileName, ext)
    .replace(/[^a-zA-Z0-9\u4e00-\u9fff-_]/g, '')
    .slice(0, 32) || 'image';
  const finalName = `${Date.now()}-${safeBase}${ext}`;
  const fullPath = path.join(assetsDir, finalName);
  const cleanedBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');
  await fs.writeFile(fullPath, Buffer.from(cleanedBase64, 'base64'));
  return {
    relativePath: `./assets/${finalName}`,
    absolutePath: fullPath,
  };
});

ipcMain.handle('folio:reveal-in-finder', async (_event, targetPath: string) => {
  shell.showItemInFolder(targetPath);
});

// ---------------- IPC: Clipboard (WeChat & Plain Text) ----------------

ipcMain.handle('folio:copy-wechat-html', async (_event, html: string, plainText: string) => {
  clipboard.write({
    html,
    text: plainText,
  });
  return { ok: true };
});

ipcMain.handle('folio:copy-plain-text', async (_event, text: string) => {
  clipboard.writeText(text);
  return { ok: true };
});

// ---------------- IPC: Native Print-Grade PDF Export ----------------

async function waitForWindowReady(win: BrowserWindow): Promise<void> {
  await win.webContents.executeJavaScript(`
    (async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const imgs = Array.from(document.images || []);
      await Promise.all(imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((res) => { img.onload = res; img.onerror = res; });
      }));
    })();
  `);
  await new Promise((r) => setTimeout(r, 120));
}

ipcMain.handle('folio:export-pdf', async (_event, html: string, suggestedTitle: string) => {
  if (!mainWindow) return { ok: false, canceled: true };
  const safeTitle = (suggestedTitle || 'folio-article').replace(/[/\\?%*:|"<>]/g, '-');
  const saveRes = await dialog.showSaveDialog(mainWindow, {
    title: '导出印刷级 PDF 电子刊物',
    defaultPath: `${safeTitle}.pdf`,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  });

  if (saveRes.canceled || !saveRes.filePath) {
    return { ok: false, canceled: true };
  }

  const hiddenWin = new BrowserWindow({
    show: false,
    width: 794,
    height: 1123,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  try {
    await hiddenWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    await waitForWindowReady(hiddenWin);
    const pdfBuffer = await hiddenWin.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
    await fs.writeFile(saveRes.filePath, pdfBuffer);
    shell.showItemInFolder(saveRes.filePath);
    return { ok: true, filePath: saveRes.filePath };
  } finally {
    hiddenWin.destroy();
  }
});

// ---------------- IPC: Crisp 1080x1440 Xiaohongshu PNG Cards Export ----------------

ipcMain.handle(
  'folio:export-xhs-cards',
  async (_event, cardHtmlList: string[], suggestedFolderName: string) => {
    if (!mainWindow) return { ok: false, canceled: true };
    const openRes = await dialog.showOpenDialog(mainWindow, {
      title: '选择小红书杂志卡片 PNG 导出目录',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (openRes.canceled || openRes.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }

    const safeSubDir = (suggestedFolderName || 'folio-cards').replace(/[/\\?%*:|"<>]/g, '-');
    const outDir = path.join(openRes.filePaths[0], `${safeSubDir}-杂志卡片`);
    await ensureDir(outDir);

    // 1080x1440 window with zoomFactor 2 renders the 540x720 card at razor-sharp 2x Retina resolution
    const captureWin = new BrowserWindow({
      show: false,
      width: 1080,
      height: 1440,
      useContentSize: true,
      enableLargerThanScreen: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    const exportedPaths: string[] = [];
    try {
      for (let i = 0; i < cardHtmlList.length; i++) {
        const html = cardHtmlList[i];
        await captureWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
        captureWin.webContents.setZoomFactor(2);
        await waitForWindowReady(captureWin);
        const image = await captureWin.webContents.capturePage({
          x: 0,
          y: 0,
          width: 1080,
          height: 1440,
        });
        const fileName = `${String(i + 1).padStart(2, '0')}-${i === 0 ? 'cover' : 'page'}.png`;
        const filePath = path.join(outDir, fileName);
        await fs.writeFile(filePath, image.toPNG());
        exportedPaths.push(filePath);
      }
      if (exportedPaths.length > 0) {
        shell.showItemInFolder(exportedPaths[0]);
      }
      return { ok: true, outDir, count: exportedPaths.length };
    } finally {
      captureWin.destroy();
    }
  }
);

// ---------------- IPC: AI Request Proxy & Ollama Probe ----------------

ipcMain.handle(
  'folio:ai-proxy-request',
  async (
    _event,
    req: { url: string; method: string; headers: Record<string, string>; body?: string }
  ) => {
    try {
      const response = await fetch(req.url, {
        method: req.method || 'POST',
        headers: req.headers,
        body: req.body,
      });
      const body = await response.text();
      return {
        ok: response.ok,
        status: response.status,
        body,
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        body: String(err),
      };
    }
  }
);

ipcMain.handle('folio:check-ollama-models', async (_event, baseUrl: string) => {
  try {
    const endpoint = `${(baseUrl || 'http://localhost:11434').replace(/\/+$/, '')}/api/tags`;
    const response = await fetch(endpoint);
    if (!response.ok) return { ok: false, models: [] };
    const data = (await response.json()) as { models?: { name: string }[] };
    return {
      ok: true,
      models: (data.models || []).map((m) => m.name),
    };
  } catch {
    return { ok: false, models: [] };
  }
});
