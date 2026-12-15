const { app, BrowserWindow, desktopCapturer, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const BACKEND_PORT = 8765;
let mainWindow = null;
let backendProcess = null;

function resolveBackendScript() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', 'main.py');
  }
  return path.join(__dirname, '..', 'backend', 'main.py');
}

function startPythonBackend() {
  const scriptPath = resolveBackendScript();
  if (!fs.existsSync(scriptPath)) return;

  const backendDir = path.dirname(scriptPath);
  const localVenvPython = path.join(backendDir, '.venv', 'Scripts', 'python.exe');
  const pythonBin = fs.existsSync(localVenvPython) ? localVenvPython : 'python';

  try {
    backendProcess = spawn(pythonBin, [scriptPath], {
      cwd: backendDir,
      env: { ...process.env, PORT: String(BACKEND_PORT) },
      windowsHide: true,
      stdio: 'ignore',
    });
    backendProcess.on('error', () => {
      backendProcess = null;
    });
  } catch {
    backendProcess = null;
  }
}

function stopPythonBackend() {
  if (backendProcess && !backendProcess.killed) {
    try {
      backendProcess.kill();
    } catch {
      // Ignore cleanup errors
    }
    backendProcess = null;
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#090d16',
    title: 'Interview Copilot AI',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  const distIndex = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  const devUrl = process.env.VITE_DEV_SERVER_URL;

  if (!app.isPackaged && devUrl) {
    mainWindow.loadURL(devUrl);
  } else if (fs.existsSync(distIndex)) {
    mainWindow.loadFile(distIndex);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }
}

ipcMain.handle('copilot:get-backend-port', () => BACKEND_PORT);

ipcMain.handle('copilot:get-screen-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 480, height: 270 },
  });
  return sources.map((src) => ({
    id: src.id,
    name: src.name,
    thumbnail: src.thumbnail.toDataURL(),
  }));
});

ipcMain.handle('copilot:capture-source', async (_event, sourceId) => {
  const sources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 1920, height: 1080 },
  });
  const target = sources.find((s) => s.id === sourceId);
  return target ? target.thumbnail.toDataURL() : null;
});

app.whenReady().then(() => {
  startPythonBackend();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('before-quit', () => {
  stopPythonBackend();
});

app.on('window-all-closed', () => {
  stopPythonBackend();
  if (process.platform !== 'darwin') app.quit();
});
