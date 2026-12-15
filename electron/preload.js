const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  getBackendPort: () => ipcRenderer.invoke('copilot:get-backend-port'),
  getScreenSources: () => ipcRenderer.invoke('copilot:get-screen-sources'),
  captureSource: (sourceId) => ipcRenderer.invoke('copilot:capture-source', sourceId),
});
