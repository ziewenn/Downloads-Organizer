import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

// Send file directly to Windows Recycle Bin using native Windows shell assembly
export async function sendToWindowsRecycleBin(filePath) {
  const normalizedPath = filePath.replace(/'/g, "''");
  const psScript = `
    Add-Type -AssemblyName Microsoft.VisualBasic;
    [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('${normalizedPath}', 'OnlyErrorDialogs', 'SendToRecycleBin');
  `;

  try {
    await execAsync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript.replace(/\n/g, ' ')}"`);
    return true;
  } catch (err) {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
    return true;
  }
}

// Default Category Definitions
export const DEFAULT_CATEGORIES = {
  'Documents': ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'epub', 'mobi', 'odt', 'ods', 'odp'],
  'Images': ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico', 'tiff', 'psd', 'ai', 'raw', 'heic'],
  'Videos': ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', '3gp'],
  'Audio': ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma', 'mid', 'alac'],
  'Archives': ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'iso', 'tgz'],
  'Installers': ['exe', 'msi', 'bat', 'cmd', 'ps1', 'vbs', 'reg'],
  'Code': ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'php', 'rb', 'go', 'rs', 'sh', 'sql', 'xml', 'yaml', 'yml'],
  'Datasets': ['db', 'sqlite', 'sqlite3', 'jsonl', 'parquet', 'feather'],
};

// System Default Downloads Path
export function getDefaultDownloadsDir() {
  return path.join(os.homedir(), 'Downloads');
}

// Global Undo History
const HISTORY_FILE = path.join(os.tmpdir(), 'downloads_organizer_history.json');

export function loadHistory() {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to load history:', err);
  }
  return [];
}

export function saveHistory(history) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save history:', err);
  }
}

// Extension to Category Lookup
export function getCategoryForFile(filename, customCategories = DEFAULT_CATEGORIES) {
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  if (!ext) return 'Others';

  for (const [category, extensions] of Object.entries(customCategories)) {
    if (extensions.map(e => e.toLowerCase()).includes(ext)) {
      return category;
    }
  }
  return 'Others';
}

// Calculate SHA256 of a file
export function getFileHash(filepath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filepath);
    stream.on('data', data => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', err => reject(err));
  });
}

// Scan downloads folder cleanly (top level + category folders, ignoring hidden dirs)
export async function scanDirectory(dirPath = getDefaultDownloadsDir(), customCategories = DEFAULT_CATEGORIES) {
  if (!fs.existsSync(dirPath)) {
    throw new Error(`Directory does not exist: ${dirPath}`);
  }

  const files = [];
  const categoryNames = new Set(Object.keys(customCategories).concat(['Others', 'Temp_Incomplete', 'Installers']));

  async function scan(currentDir, depth = 0) {
    if (depth > 2) return;
    const entries = await fs.promises.readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === '$RECYCLE.BIN') continue;

      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        // Recursively scan organized subfolders to include files that were previously moved into category folders
        if (depth === 0 && categoryNames.has(entry.name)) {
          await scan(fullPath, depth + 1);
        }
        continue;
      }

      try {
        const stats = await fs.promises.stat(fullPath);
        const ext = path.extname(entry.name).toLowerCase().replace('.', '');
        const isTemp = ['crdownload', 'part', 'tmp', 'download'].includes(ext) || stats.size === 0;
        const category = isTemp ? 'Temp_Incomplete' : getCategoryForFile(entry.name, customCategories);

        files.push({
          name: entry.name,
          path: fullPath,
          size: stats.size,
          ext: ext || 'none',
          category,
          mtime: stats.mtime,
          isTemp
        });
      } catch (e) {
        // Locked file
      }
    }
  }

  await scan(dirPath, 0);
  return files;
}

// Generate unique destination path if file exists
function getUniquePath(targetPath) {
  if (!fs.existsSync(targetPath)) return targetPath;

  const dir = path.dirname(targetPath);
  const ext = path.extname(targetPath);
  const name = path.basename(targetPath, ext);

  let counter = 1;
  let newPath = path.join(dir, `${name} (${counter})${ext}`);
  while (fs.existsSync(newPath)) {
    counter++;
    newPath = path.join(dir, `${name} (${counter})${ext}`);
  }
  return newPath;
}

// Generate Dry Run Preview
export function generateDryRun(files, dirPath, strategy = 'category', customCategories = DEFAULT_CATEGORIES) {
  const actions = [];

  for (const file of files) {
    if (file.isTemp) continue;

    let subfolder = '';
    const date = new Date(file.mtime);
    const year = date.getFullYear().toString();
    const month = date.toLocaleString('default', { month: 'long' });

    if (strategy === 'category') {
      subfolder = file.category;
    } else if (strategy === 'extension') {
      subfolder = file.ext.toUpperCase() + '_Files';
    } else if (strategy === 'date') {
      subfolder = path.join(year, month);
    } else if (strategy === 'hybrid') {
      subfolder = path.join(file.category, year);
    }

    const targetDir = path.join(dirPath, subfolder);
    const initialTarget = path.join(targetDir, file.name);

    actions.push({
      fileName: file.name,
      currentPath: file.path,
      targetDir,
      targetPath: initialTarget,
      category: file.category,
      size: file.size,
      actionType: 'MOVE'
    });
  }

  return actions;
}

// Execute Organization & Real File Deletion
export async function executeOrganization(actions, dirPath) {
  const historyItem = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    dirPath,
    moves: [],
    deletions: []
  };

  const results = {
    moved: 0,
    failed: 0,
    errors: []
  };

  for (const action of actions) {
    try {
      if (action.actionType === 'MOVE') {
        if (!fs.existsSync(action.targetDir)) {
          await fs.promises.mkdir(action.targetDir, { recursive: true });
        }

        const finalPath = getUniquePath(action.targetPath);
        
        try {
          await fs.promises.rename(action.currentPath, finalPath);
        } catch (err) {
          if (err.code === 'EXDEV') {
            await fs.promises.copyFile(action.currentPath, finalPath);
            await fs.promises.unlink(action.currentPath);
          } else {
            throw err;
          }
        }

        historyItem.moves.push({
          from: action.currentPath,
          to: finalPath
        });
        results.moved++;
      } else if (action.actionType === 'DELETE') {
        let targetFile = action.currentPath;
        if (!fs.existsSync(targetFile)) {
          const potentialSub = path.join(dirPath, action.fileName);
          if (fs.existsSync(potentialSub)) targetFile = potentialSub;
        }

        if (fs.existsSync(targetFile)) {
          if (action.permanent) {
            await fs.promises.unlink(targetFile);
          } else {
            await sendToWindowsRecycleBin(targetFile);
          }
          historyItem.deletions.push({
            originalPath: targetFile,
            fileName: action.fileName
          });
          results.moved++;
        } else {
          results.failed++;
          results.errors.push({ file: action.fileName, error: 'File not found on disk' });
        }
      }
    } catch (err) {
      results.failed++;
      results.errors.push({ file: action.fileName, error: err.message });
    }
  }

  const history = loadHistory();
  history.unshift(historyItem);
  saveHistory(history);

  return { results, historyId: historyItem.id };
}

// Rollback / Undo
export async function undoTransaction(historyId) {
  const history = loadHistory();
  const index = history.findIndex(h => h.id === historyId);
  if (index === -1) {
    throw new Error('Transaction history ID not found');
  }

  const item = history[index];
  let restored = 0;
  let errors = [];

  for (const move of item.moves.reverse()) {
    try {
      if (fs.existsSync(move.to)) {
        const parent = path.dirname(move.from);
        if (!fs.existsSync(parent)) {
          await fs.promises.mkdir(parent, { recursive: true });
        }
        await fs.promises.rename(move.to, move.from);
        restored++;
      }
    } catch (err) {
      errors.push({ file: move.to, error: err.message });
    }
  }

  history.splice(index, 1);
  saveHistory(history);

  return { restored, errors };
}

// Find Duplicates
export async function findDuplicates(files) {
  const sizeMap = new Map();
  for (const file of files) {
    if (file.size === 0 || file.isTemp) continue;
    if (!sizeMap.has(file.size)) {
      sizeMap.set(file.size, []);
    }
    sizeMap.get(file.size).push(file);
  }

  const duplicates = [];

  for (const [size, candidates] of sizeMap.entries()) {
    if (candidates.length > 1) {
      const hashMap = new Map();
      for (const candidate of candidates) {
        try {
          const hash = await getFileHash(candidate.path);
          if (!hashMap.has(hash)) {
            hashMap.set(hash, []);
          }
          hashMap.get(hash).push(candidate);
        } catch (e) {
          // ignore
        }
      }

      for (const [hash, group] of hashMap.entries()) {
        if (group.length > 1) {
          duplicates.push({
            hash,
            size,
            original: group[0],
            copies: group.slice(1)
          });
        }
      }
    }
  }

  return duplicates;
}
