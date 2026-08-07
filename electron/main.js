import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { startServer } from '../server/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let serverInstance = null;
let serverPort = 5000;
let autoUpdater = null;

// Safe Auto Updater Initialization
async function setupAutoUpdater() {
  try {
    const pkg = await import('electron-updater');
    autoUpdater = pkg.autoUpdater || pkg.default?.autoUpdater;

    if (!autoUpdater) return;

    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('checking-for-update', () => {
      console.log('[AutoUpdater] Checking for updates...');
    });

    autoUpdater.on('update-available', (info) => {
      console.log('[AutoUpdater] Update available:', info?.version);
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('update-available', info);
      }
    });

    autoUpdater.on('update-not-available', (info) => {
      console.log('[AutoUpdater] App is up to date.');
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('update-not-available', info);
      }
    });

    autoUpdater.on('download-progress', (progressObj) => {
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('download-progress', progressObj);
      }
    });

    autoUpdater.on('update-downloaded', (info) => {
      console.log('[AutoUpdater] Update downloaded.');
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('update-downloaded', info);
      }
    });

    autoUpdater.on('error', (err) => {
      console.error('[AutoUpdater] Non-fatal error:', err?.message || err);
    });

    // Perform background update check
    autoUpdater.checkForUpdatesAndNotify().catch(e => {
      console.log('[AutoUpdater] Check skipped:', e.message);
    });
  } catch (err) {
    console.warn('[AutoUpdater] Auto-updater module resolution skipped:', err.message);
  }
}

async function createWindow() {
  const iconPath = path.join(__dirname, '..', 'public', 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 900,
    minHeight: 650,
    title: 'Downloads Organizer Pro',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  if (process.platform === 'win32') {
    app.setAppUserModelId('com.downloadsorganizer.app');
  }

  const appUrl = `http://127.0.0.1:${serverPort}`;

  try {
    await mainWindow.loadURL(appUrl);
  } catch (err) {
    console.error('Failed to load URL, falling back to dist/index.html:', err);
    const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
    if (fs.existsSync(distIndex)) {
      await mainWindow.loadFile(distIndex);
    }
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    serverInstance = await startServer(5000);
    const address = serverInstance.address();
    if (address && typeof address === 'object') {
      serverPort = address.port;
    }
  } catch (err) {
    console.error('Error starting internal Express server:', err);
  }

  await createWindow();

  // Setup auto-updater asynchronously without blocking app launch
  setupAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverInstance) {
    try {
      serverInstance.close();
    } catch (e) {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
