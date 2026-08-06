import React from 'react';
import { Folder, HardDrive, Files, ShieldAlert, RefreshCw } from 'lucide-react';

export default function OverviewHeader({ stats, currentDir, setDir, onRefresh, loading }) {
  const formatSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      {/* Top Brand & Title Bar with Custom Generated Logo */}
      <header className="app-header">
        <div className="brand">
          <img
            src="/icon.png"
            alt="Downloads Organizer Pro Logo"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              boxShadow: '0 0 20px var(--primary-glow)',
              objectFit: 'cover',
              border: '1px solid var(--border-active)'
            }}
          />
          <div className="brand-text">
            <h1>Downloads Organizer Pro</h1>
            <p>Smart directory organization & executable installer cleaner</p>
          </div>
        </div>

        <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          {loading ? 'Scanning...' : 'Scan Directory'}
        </button>
      </header>

      {/* Directory Path Selector */}
      <div className="glass-panel path-selector">
        <Folder size={20} color="var(--primary)" />
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>TARGET:</span>
        <input
          type="text"
          className="path-input"
          value={currentDir}
          onChange={(e) => setDir(e.target.value)}
          placeholder="Path to Downloads directory..."
        />
      </div>

      {/* Live Statistics Cards */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
            <Files size={22} />
          </div>
          <div className="stat-info">
            <h3>Total Files</h3>
            <div className="value">{stats.totalFiles || 0}</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee' }}>
            <HardDrive size={22} />
          </div>
          <div className="stat-info">
            <h3>Folder Size</h3>
            <div className="value">{formatSize(stats.totalSize)}</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185' }}>
            <ShieldAlert size={22} />
          </div>
          <div className="stat-info">
            <h3>Temp / Junk Files</h3>
            <div className="value">{stats.tempCount || 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
