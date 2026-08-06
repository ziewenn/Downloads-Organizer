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
    show: false, // Don't show until ready to prevent white flicker
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Windows Taskbar Model ID for custom Taskbar icon & pinning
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
    // Start Express server natively inside Electron main process
    serverInstance = await startServer(5000);
    const address = serverInstance.address();
    if (address && typeof address === 'object') {
      serverPort = address.port;
    }
  } catch (err) {
    console.error('Error starting internal Express server:', err);
  }

  createWindow();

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
