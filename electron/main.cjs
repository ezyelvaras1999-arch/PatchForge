const {app, BrowserWindow, dialog, ipcMain, shell} = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const {
  detectEnvironments,
  scanEnvironment,
  indexEnvironmentPlugins,
  readSkseLogs,
  saveOnlyPatchIniFile,
  applyPatchFilesToDisk,
} = require('./skyrimBackend.cjs');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

function startStaticServer(distDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(distDir, safeRel === '/' ? 'index.html' : safeRel);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'});
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({server, port: addr.port});
    });
  });
}

let staticServer = null;
let lastScanResult = null;

function registerIpcHandlers(mainWin) {
  ipcMain.handle('pf:detect-environments', async () => {
    return detectEnvironments();
  });

  ipcMain.handle('pf:pick-folder', async (_event, title) => {
    const res = await dialog.showOpenDialog(mainWin, {
      title: title || 'Select Folder',
      properties: ['openDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
  });

  ipcMain.handle('pf:scan-environment', async (_event, {rootPath, profileName, gameRootPath}) => {
    const scanned = scanEnvironment(rootPath, profileName, gameRootPath);
    lastScanResult = scanned;
    const {vfsEntries: _ignored, ...summary} = scanned;
    return summary;
  });

  ipcMain.handle('pf:index-plugins', async (_event, {rootPath, profileName, gameRootPath}) => {
    const normRoot = rootPath ? path.normalize(rootPath) : '';
    const normGame = gameRootPath ? path.normalize(gameRootPath) : '';
    const scanData =
      lastScanResult &&
      lastScanResult.rootPath === normRoot &&
      (!profileName || lastScanResult.activeProfile === profileName) &&
      (!normGame || lastScanResult.gamePath === normGame)
        ? lastScanResult
        : scanEnvironment(rootPath, profileName, gameRootPath);

    lastScanResult = scanData;

    return indexEnvironmentPlugins(scanData, (prog) => {
      if (!mainWin.isDestroyed()) {
        mainWin.webContents.send('pf:index-progress', prog);
      }
    });
  });

  ipcMain.handle('pf:read-skse-logs', async (_event, customDir) => {
    return readSkseLogs(customDir);
  });

  ipcMain.handle('pf:save-onlypatch-ini', async (_event, {filePath, rawContent}) => {
    return saveOnlyPatchIniFile(filePath, rawContent);
  });

  ipcMain.handle('pf:apply-patch-disk', async (_event, payload) => {
    return applyPatchFilesToDisk(payload);
  });

  ipcMain.handle('pf:open-path', async (_event, targetPath) => {
    if (targetPath && fs.existsSync(targetPath)) {
      await shell.openPath(targetPath);
      return true;
    }
    return false;
  });
}

app.whenReady().then(async () => {
  const distDir = path.join(__dirname, '..', 'dist');
  const started = await startStaticServer(distDir);
  staticServer = started.server;

  const win = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 1080,
    minHeight: 720,
    title: 'Skyrim LE PatchForge',
    backgroundColor: '#0D0F12',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  registerIpcHandlers(win);
  await win.loadURL(`http://127.0.0.1:${started.port}`);
});

app.on('window-all-closed', () => {
  if (staticServer) {
    staticServer.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
