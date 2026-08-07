import React, { useState, useEffect } from 'react';
import { Layers, ShieldCheck, Copy, RotateCcw, Settings, HardDrive } from 'lucide-react';

import OverviewHeader from './components/OverviewHeader';
import OrganizeTab from './components/OrganizeTab';
import InstalledAppsTab from './components/InstalledAppsTab';
import DuplicatesTab from './components/DuplicatesTab';
import StorageTab from './components/StorageTab';
import HistoryTab from './components/HistoryTab';
import SettingsTab from './components/SettingsTab';

export default function App() {
  const [activeTab, setActiveTab] = useState('organize');
  const [config, setConfig] = useState({});
  const [currentDir, setDir] = useState('');
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState({ totalFiles: 0, totalSize: 0, tempCount: 0 });
  const [loading, setLoading] = useState(false);

  // Fetch initial config
  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      setConfig(data);
      if (!currentDir) {
        setDir(data.downloadsDir || data.defaultDir);
      }
    } catch (e) {
      console.error('Failed to load server config:', e);
    }
  };

  // Scan current directory
  const scanDirectory = async (dir = currentDir) => {
    if (!dir) return;
    setLoading(true);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: dir })
      });
      const data = await res.json();
      if (data.success) {
        setFiles(data.files);
        setStats({
          totalFiles: data.totalFiles,
          totalSize: data.totalSize,
          tempCount: data.tempCount
        });
      }
    } catch (e) {
      console.error('Directory scan error:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  useEffect(() => {
    if (currentDir) {
      scanDirectory(currentDir);
    }
  }, [currentDir]);

  // WebSocket connection for real-time file updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:5000`;
    let socket = null;

    try {
      socket = new WebSocket(wsUrl);
      socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (['FILE_ADDED', 'ORGANIZATION_COMPLETED', 'UNDO_COMPLETED'].includes(msg.type)) {
          scanDirectory();
        }
      };
    } catch (e) {
      console.log('WS connection deferred');
    }

    return () => {
      if (socket) socket.close();
    };
  }, [currentDir]);

  return (
    <div className="app-container">
      {/* Header & Overview Stats */}
      <OverviewHeader
        stats={stats}
        currentDir={currentDir}
        setDir={setDir}
        onRefresh={() => scanDirectory()}
        loading={loading}
      />

      {/* Navigation Tabs */}
      <nav className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'organize' ? 'active' : ''}`}
          onClick={() => setActiveTab('organize')}
        >
          <Layers size={18} /> Organize Files
        </button>

        <button
          className={`tab-btn ${activeTab === 'installed' ? 'active' : ''}`}
          onClick={() => setActiveTab('installed')}
        >
          <ShieldCheck size={18} /> Delete Installed EXEs
        </button>

        <button
          className={`tab-btn ${activeTab === 'storage' ? 'active' : ''}`}
          onClick={() => setActiveTab('storage')}
        >
          <HardDrive size={18} /> Storage Analytics
        </button>

        <button
          className={`tab-btn ${activeTab === 'duplicates' ? 'active' : ''}`}
          onClick={() => setActiveTab('duplicates')}
        >
          <Copy size={18} /> Duplicate Finder
        </button>

        <button
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <RotateCcw size={18} /> Revert / Undo
        </button>

        <button
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={18} /> Settings & Rules
        </button>
      </nav>

      {/* Tab Contents */}
      <main>
        {activeTab === 'organize' && (
          <OrganizeTab
            currentDir={currentDir}
            files={files}
            onExecuteSuccess={() => scanDirectory()}
          />
        )}

        {activeTab === 'installed' && (
          <InstalledAppsTab
            currentDir={currentDir}
            onRefreshOverview={() => scanDirectory()}
          />
        )}

        {activeTab === 'storage' && (
          <StorageTab
            files={files}
            currentDir={currentDir}
            onRefreshOverview={() => scanDirectory()}
          />
        )}

        {activeTab === 'duplicates' && (
          <DuplicatesTab
            currentDir={currentDir}
            onRefreshOverview={() => scanDirectory()}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            currentDir={currentDir}
            onUndoSuccess={() => scanDirectory()}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            config={config}
            onSaveConfig={fetchConfig}
          />
        )}
      </main>
    </div>
  );
}
