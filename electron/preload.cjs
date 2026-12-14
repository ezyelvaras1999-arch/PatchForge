const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('patchForgeDesktop', {
  isDesktop: true,
  platform: process.platform,
  detectEnvironments: () => ipcRenderer.invoke('pf:detect-environments'),
  pickFolder: (title) => ipcRenderer.invoke('pf:pick-folder', title),
  scanEnvironment: (rootPath, profileName) =>
    ipcRenderer.invoke('pf:scan-environment', {rootPath, profileName}),
  indexEnvironmentPlugins: (rootPath, profileName) =>
    ipcRenderer.invoke('pf:index-plugins', {rootPath, profileName}),
  readSkseLogs: (customDir) => ipcRenderer.invoke('pf:read-skse-logs', customDir),
  saveOnlyPatchIni: (filePath, rawContent) =>
    ipcRenderer.invoke('pf:save-onlypatch-ini', {filePath, rawContent}),
  applyPatchToDisk: (payload) => ipcRenderer.invoke('pf:apply-patch-disk', payload),
  onIndexProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('pf:index-progress', handler);
    return () => ipcRenderer.removeListener('pf:index-progress', handler);
  },
});
