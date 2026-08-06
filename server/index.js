import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer } from 'ws';
import chokidar from 'chokidar';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import {
  getDefaultDownloadsDir,
  scanDirectory,
  generateDryRun,
  executeOrganization,
  undoTransaction,
  loadHistory,
  findDuplicates,
  DEFAULT_CATEGORIES
} from './organizer.js';

import {
  getInstalledApps,
  checkInstalledExecutables
} from './appDetector.js';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve static frontend files in production desktop mode
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}

// Application Settings & State
let currentDownloadsDir = getDefaultDownloadsDir();
let currentCategories = { ...DEFAULT_CATEGORIES };
let autoWatchEnabled = false;
let watcher = null;

// Broadcast helper for WebSockets
function broadcast(type, data) {
  const payload = JSON.stringify({ type, data, timestamp: new Date().toISOString() });
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}

// Watcher Initialization
function toggleWatcher(enable, dir = currentDownloadsDir) {
  if (watcher) {
    watcher.close();
    watcher = null;
  }

  if (enable) {
    autoWatchEnabled = true;
    watcher = chokidar.watch(dir, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
      depth: 0,
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 500
      }
    });

    watcher.on('add', async (filePath) => {
      broadcast('FILE_ADDED', { filePath, name: path.basename(filePath) });
      console.log(`[Watcher] New file detected: ${filePath}`);
    });
  } else {
    autoWatchEnabled = false;
  }
}

// API Routes

// Get Configuration & Default Path
app.get('/api/config', (req, res) => {
  res.json({
    downloadsDir: currentDownloadsDir,
    defaultDir: getDefaultDownloadsDir(),
    categories: currentCategories,
    autoWatchEnabled
  });
});

// Update Configuration
app.post('/api/config', (req, res) => {
  const { downloadsDir, categories, autoWatch } = req.body;
  if (downloadsDir && fs.existsSync(downloadsDir)) {
    currentDownloadsDir = downloadsDir;
  }
  if (categories && typeof categories === 'object') {
    currentCategories = categories;
  }
  if (autoWatch !== undefined) {
    toggleWatcher(!!autoWatch, currentDownloadsDir);
  }
  res.json({
    success: true,
    downloadsDir: currentDownloadsDir,
    categories: currentCategories,
    autoWatchEnabled
  });
});

// Scan Downloads Directory
app.post('/api/scan', async (req, res) => {
  try {
    const dir = req.body?.dirPath || currentDownloadsDir;
    const files = await scanDirectory(dir, currentCategories);
    
    const categoryStats = {};
    let totalSize = 0;
    let tempCount = 0;

    for (const f of files) {
      totalSize += f.size;
      if (f.isTemp) tempCount++;
      categoryStats[f.category] = (categoryStats[f.category] || 0) + 1;
    }

    res.json({
      success: true,
      dirPath: dir,
      totalFiles: files.length,
      totalSize,
      tempCount,
      categoryStats,
      files
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Find Duplicate Files
app.post('/api/duplicates', async (req, res) => {
  try {
    const dir = req.body?.dirPath || currentDownloadsDir;
    const files = await scanDirectory(dir, currentCategories);
    const duplicates = await findDuplicates(files);
    res.json({ success: true, duplicates });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Scan for Executable Installers Matching Installed Apps
app.post('/api/installed-apps-scan', async (req, res) => {
  try {
    const dir = req.body?.dirPath || currentDownloadsDir;
    const files = await scanDirectory(dir, currentCategories);
    const installerFiles = files.filter(f => ['exe', 'msi'].includes(f.ext.toLowerCase()));

    const checkResults = await checkInstalledExecutables(installerFiles);

    res.json({
      success: true,
      totalInstallers: installerFiles.length,
      matchedCount: checkResults.filter(r => r.isInstalled).length,
      results: checkResults
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Generate Dry Run Preview Plan
app.post('/api/preview', async (req, res) => {
  try {
    const { dirPath, strategy } = req.body || {};
    const dir = dirPath || currentDownloadsDir;
    const files = await scanDirectory(dir, currentCategories);
    const plan = generateDryRun(files, dir, strategy || 'category', currentCategories);
    
    res.json({
      success: true,
      totalActions: plan.length,
      plan
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Execute Organization Plan or Specific Actions
app.post('/api/execute', async (req, res) => {
  try {
    const { actions, dirPath } = req.body || {};
    const dir = dirPath || currentDownloadsDir;
    
    if (!actions || !Array.isArray(actions) || actions.length === 0) {
      return res.status(400).json({ success: false, error: 'No actions provided' });
    }

    const { results, historyId } = await executeOrganization(actions, dir);
    broadcast('ORGANIZATION_COMPLETED', { results, historyId });

    res.json({
      success: true,
      results,
      historyId
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get Undo History
app.get('/api/history', (req, res) => {
  const history = loadHistory();
  res.json({ success: true, history });
});

// Undo Transaction
app.post('/api/undo', async (req, res) => {
  try {
    const { historyId } = req.body || {};
    if (!historyId) {
      return res.status(400).json({ success: false, error: 'History ID required' });
    }

    const { restored, errors } = await undoTransaction(historyId);
    broadcast('UNDO_COMPLETED', { historyId, restored });

    res.json({ success: true, restored, errors });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// SPA Fallback: Serve index.html for non-API GET requests
if (fs.existsSync(distPath)) {
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global Express JSON Error Handler
app.use((err, req, res, next) => {
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Exportable function to start server natively inside Electron or standalone
export function startServer(port = PORT) {
  return new Promise((resolve, reject) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`[Server] Downloads Organizer backend running on http://127.0.0.1:${port}`);
      resolve(server);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`Port ${port} in use, trying port ${port + 1}...`);
        startServer(port + 1).then(resolve).catch(reject);
      } else {
        reject(err);
      }
    });
  });
}

// Auto-run if executed directly via CLI
if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  startServer();
}
