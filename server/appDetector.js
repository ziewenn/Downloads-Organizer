import { exec } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';

const execAsync = util.promisify(exec);

// Cache installed apps
let installedAppsCache = null;
let lastCacheTime = 0;
const CACHE_TTL = 300000; // 5 minutes cache

/**
 * Clean & normalize strings for fuzzy app name matching
 */
function normalizeName(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\b(setup|installer|install|win64|win32|x64|x86|v\d+|\d+bit|community|edition|portable|latest|64bit|desktop)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Scan Windows Registry and system directories for installed applications
 */
export async function getInstalledApps(forceRefresh = false) {
  const now = Date.now();
  if (installedAppsCache && !forceRefresh && (now - lastCacheTime < CACHE_TTL)) {
    return installedAppsCache;
  }

  const apps = new Map();

  // PowerShell script to extract installed applications from Windows Registry cleanly
  const psScript = `
    $keys = @('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*', 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*', 'HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*');
    $apps = Get-ItemProperty $keys -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.SystemComponent -ne 1 -and $_.ParentDisplayName -eq $null } | Select-Object DisplayName, DisplayVersion, Publisher, InstallLocation;
    $apps | ConvertTo-Json -Compress;
  `;

  try {
    const { stdout } = await execAsync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript.replace(/\n/g, ' ')}"`, { maxBuffer: 15 * 1024 * 1024 });
    
    if (stdout && stdout.trim()) {
      const parsed = JSON.parse(stdout.trim());
      const appList = Array.isArray(parsed) ? parsed : [parsed];
      for (const app of appList) {
        if (app && app.DisplayName) {
          const norm = normalizeName(app.DisplayName);
          if (norm.length >= 2) {
            apps.set(norm, {
              displayName: app.DisplayName,
              displayVersion: app.DisplayVersion || '',
              publisher: app.Publisher || '',
              installLocation: app.InstallLocation || '',
              normName: norm
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('Error scanning Windows Registry for installed apps:', err.message);
  }

  // Common Program Files folders check
  const programDirs = [
    process.env['ProgramFiles'],
    process.env['ProgramFiles(x86)'],
    path.join(process.env['LOCALAPPDATA'] || '', 'Programs')
  ].filter(Boolean);

  for (const pDir of programDirs) {
    try {
      if (fs.existsSync(pDir)) {
        const subdirs = fs.readdirSync(pDir);
        for (const sub of subdirs) {
          const norm = normalizeName(sub);
          if (norm.length >= 3 && !apps.has(norm)) {
            apps.set(norm, {
              displayName: sub,
              displayVersion: '',
              publisher: '',
              installLocation: path.join(pDir, sub),
              normName: norm
            });
          }
        }
      }
    } catch (e) {
      // Ignore
    }
  }

  const result = Array.from(apps.values());
  installedAppsCache = result;
  lastCacheTime = now;
  return result;
}

/**
 * Batch extract FileVersionInfo metadata for multiple files in a SINGLE PowerShell process!
 */
export async function getBatchExeMetadata(filePaths) {
  if (!filePaths || filePaths.length === 0) return {};

  // Normalize paths with forward slashes for clean PowerShell string handling
  const pathArrayStr = filePaths.map(p => `'${p.replace(/\\/g, '/').replace(/'/g, "''")}'`).join(',');
  const psScript = `
    $files = @(${pathArrayStr});
    $res = @{};
    foreach ($f in $files) {
      if (Test-Path $f) {
        try {
          $val = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($f);
          $res[$f] = @{
            FileDescription = $val.FileDescription;
            ProductName = $val.ProductName;
            CompanyName = $val.CompanyName;
            FileVersion = $val.FileVersion;
            ProductVersion = $val.ProductVersion;
            OriginalFilename = $val.OriginalFilename;
          };
        } catch {}
      }
    };
    $res | ConvertTo-Json -Compress;
  `;

  try {
    const { stdout } = await execAsync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript.replace(/\n/g, ' ')}"`, { maxBuffer: 10 * 1024 * 1024 });
    if (stdout && stdout.trim()) {
      return JSON.parse(stdout.trim());
    }
  } catch (e) {
    console.error('Batch exe metadata error:', e.message);
  }
  return {};
}

/**
 * Check if a list of installer files match any installed PC application
 */
export async function checkInstalledExecutables(installerFiles) {
  const installedApps = await getInstalledApps();
  const exes = installerFiles.filter(f => ['exe', 'msi'].includes(f.ext.toLowerCase()));
  
  if (exes.length === 0) return [];

  // Batch extract metadata in 1 single fast powershell call
  const metadataMap = await getBatchExeMetadata(exes.map(f => f.path));

  const results = [];

  for (const file of exes) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    const metadata = metadataMap[file.path] || metadataMap[normalizedPath] || metadataMap[file.path.replace(/\//g, '\\')] || null;
    const fileNameNorm = normalizeName(path.basename(file.name, path.extname(file.name)));

    let matchedApp = null;
    let matchReason = '';

    const candidates = [
      metadata?.ProductName,
      metadata?.FileDescription,
      fileNameNorm
    ].filter(Boolean);

    for (const app of installedApps) {
      for (const cand of candidates) {
        const candNorm = normalizeName(cand);
        if (candNorm.length < 3) continue;

        // Exact match or string inclusion
        if (app.normName === candNorm || app.normName.includes(candNorm) || candNorm.includes(app.normName)) {
          matchedApp = app;
          matchReason = `Installer '${cand}' matches installed PC app '${app.displayName}'`;
          break;
        }
      }
      if (matchedApp) break;
    }

    results.push({
      file,
      metadata,
      isInstalled: !!matchedApp,
      matchedApp: matchedApp ? {
        displayName: matchedApp.displayName,
        installedVersion: matchedApp.displayVersion,
        publisher: matchedApp.publisher
      } : null,
      matchReason,
      recommendation: matchedApp ? 'DELETE_INSTALLER' : 'KEEP_OR_STORE'
    });
  }

  return results;
}
