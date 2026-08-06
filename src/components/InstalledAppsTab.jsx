import React, { useState, useEffect } from 'react';
import { ShieldCheck, Trash2, CheckCircle2, AlertTriangle, RefreshCw, Box } from 'lucide-react';

export default function InstalledAppsTab({ currentDir, onRefreshOverview }) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [stats, setStats] = useState({ total: 0, matched: 0 });
  const [statusMessage, setStatusMessage] = useState(null);
  const [cleaning, setCleaning] = useState(false);
  const [permanentDelete, setPermanentDelete] = useState(false);

  const scanInstalledExecutables = async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/installed-apps-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: currentDir })
      });
      const data = await res.json();
      if (data.success) {
        setResults(data.results);
        setStats({ total: data.totalInstallers, matched: data.matchedCount });
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setLoading(false);
  };

  useEffect(() => {
    scanInstalledExecutables();
  }, [currentDir]);

  const handleCleanSelected = async (targetItems) => {
    if (!targetItems || targetItems.length === 0) return;
    setCleaning(true);
    setStatusMessage(null);

    const actions = targetItems.map(item => ({
      fileName: item.file.name,
      currentPath: item.file.path,
      actionType: 'DELETE',
      permanent: permanentDelete
    }));

    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: currentDir, actions })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({
          type: 'success',
          text: `DELETED ${data.results.moved} duplicate installer executables (${permanentDelete ? 'Permanently Deleted' : 'Moved to Windows Recycle Bin'}).`
        });
        scanInstalledExecutables();
        if (onRefreshOverview) onRefreshOverview();
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setCleaning(false);
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const matchedInstallers = results.filter(r => r.isInstalled);

  return (
    <div className="animated-fade">
      {/* Intro Banner */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={22} color="var(--cyan)" /> Already-Installed PC App Cleaner
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Automatically detects installer executables (.exe / .msi) for applications that are already installed on Windows.
            </p>
          </div>

          <button className="btn btn-secondary" onClick={scanInstalledExecutables} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            {loading ? 'Scanning Installed Apps...' : 'Rescan PC Software'}
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {statusMessage && (
        <div
          className="glass-panel"
          style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            borderColor: statusMessage.type === 'success' ? 'var(--emerald)' : 'var(--rose)',
            color: statusMessage.type === 'success' ? '#6ee7b7' : '#fda4af',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          {statusMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Action Banner for Deleting EXEs */}
      {matchedInstallers.length > 0 && (
        <div
          className="glass-panel"
          style={{
            padding: '1.25rem',
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.15), rgba(185, 28, 28, 0.15))',
            borderColor: 'var(--rose)',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={18} color="#fda4af" /> Found {matchedInstallers.length} installer executable(s) for apps already on this PC
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#fecdd3' }}>
              These installer files correspond to software already installed on Windows. Click below to delete them!
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label style={{ fontSize: '0.8rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={permanentDelete}
                onChange={(e) => setPermanentDelete(e.target.checked)}
              />
              Permanent Delete (Bypass Recycle Bin)
            </label>

            <button className="btn btn-danger" onClick={() => handleCleanSelected(matchedInstallers)} disabled={cleaning}>
              <Trash2 size={16} />
              {cleaning ? 'Deleting Files...' : `Delete All ${matchedInstallers.length} Installed EXEs`}
            </button>
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, padding: '0.5rem 0.5rem 1rem 0.5rem', color: 'var(--text-muted)' }}>
          Installer Executables in Downloads ({results.length})
        </h3>

        {results.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-dim)' }}>
            No installer executables (.exe / .msi) found in the Downloads directory.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Installer File</th>
                  <th>Size</th>
                  <th>Status & Installed PC App Match</th>
                  <th>Recommendation</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {results.map((item, idx) => (
                  <tr key={idx}>
                    <td className="file-name-cell">
                      <Box size={18} color="var(--primary)" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.file.name}</div>
                        {item.metadata?.ProductName && (
                          <div className="subtext">Product: {item.metadata.ProductName}</div>
                        )}
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--text-muted)' }}>
                      {formatSize(item.file.size)}
                    </td>
                    <td>
                      {item.isInstalled ? (
                        <div>
                          <span className="badge badge-installed" style={{ marginBottom: '0.2rem' }}>
                            ALREADY INSTALLED ON PC
                          </span>
                          <div style={{ fontSize: '0.82rem', color: '#fecdd3', marginTop: '0.2rem' }}>
                            Matched App: <strong>{item.matchedApp.displayName}</strong> {item.matchedApp.installedVersion ? `(v${item.matchedApp.installedVersion})` : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="badge badge-safe">App Not Installed</span>
                      )}
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', color: item.isInstalled ? 'var(--rose)' : 'var(--text-muted)' }}>
                        {item.isInstalled ? 'Delete File' : 'Keep or Move to Installers Folder'}
                      </span>
                    </td>
                    <td>
                      {item.isInstalled && (
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          onClick={() => handleCleanSelected([item])}
                          disabled={cleaning}
                        >
                          <Trash2 size={14} /> Delete EXE
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
