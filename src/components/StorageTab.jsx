import React, { useState } from 'react';
import { HardDrive, Trash2, ArrowRight, CheckCircle2, AlertCircle, PieChart, ShieldAlert } from 'lucide-react';

export default function StorageTab({ files, currentDir, onRefreshOverview }) {
  const [minSizeMB, setMinSizeMB] = useState(100);
  const [cleaning, setCleaning] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const largeFiles = files.filter(f => (f.size / (1024 * 1024)) >= minSizeMB);
  const totalLargeSize = largeFiles.reduce((acc, f) => acc + f.size, 0);

  const handleCleanLargeFile = async (file) => {
    setCleaning(true);
    setStatusMessage(null);

    const actions = [{
      fileName: file.name,
      currentPath: file.path,
      actionType: 'DELETE',
      permanent: false
    }];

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
          text: `Deleted large file '${file.name}' (${formatSize(file.size)}) into Windows Recycle Bin!`
        });
        if (onRefreshOverview) onRefreshOverview();
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setCleaning(false);
  };

  return (
    <div className="animated-fade">
      {/* Intro Header */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <HardDrive size={22} color="var(--cyan)" /> Storage Analytics & Large File Finder
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Spot space-hogging downloads (&gt;100MB, &gt;500MB, &gt;1GB) and reclaim valuable disk space instantly.
            </p>
          </div>

          <div style={{ display: 'flex', items: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>MIN FILE SIZE:</span>
            <select
              className="path-input"
              style={{ width: '130px' }}
              value={minSizeMB}
              onChange={(e) => setMinSizeMB(Number(e.target.value))}
            >
              <option value={50}>&gt; 50 MB</option>
              <option value={100}>&gt; 100 MB</option>
              <option value={500}>&gt; 500 MB</option>
              <option value={1000}>&gt; 1 GB</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alert Status */}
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
          {statusMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Stats Summary Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem',
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.12), rgba(99, 102, 241, 0.12))',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>
            Found {largeFiles.length} file(s) larger than {minSizeMB} MB
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            These files take up a combined total of <strong style={{ color: 'var(--cyan)' }}>{formatSize(totalLargeSize)}</strong> of storage space.
          </p>
        </div>
      </div>

      {/* Large Files Table */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, padding: '0.5rem 0.5rem 1rem 0.5rem', color: 'var(--text-muted)' }}>
          Large Files List ({largeFiles.length})
        </h3>

        {largeFiles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-dim)' }}>
            No files found matching the minimum size threshold ({minSizeMB} MB).
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Category</th>
                  <th>Size</th>
                  <th>Last Modified</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {largeFiles.map((file, idx) => (
                  <tr key={idx}>
                    <td className="file-name-cell">
                      <span style={{ fontWeight: 600 }}>{file.name}</span>
                    </td>
                    <td>
                      <span className="badge badge-category">{file.category}</span>
                    </td>
                    <td className="mono" style={{ color: 'var(--cyan)', fontWeight: 700 }}>
                      {formatSize(file.size)}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(file.mtime).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                        onClick={() => handleCleanLargeFile(file)}
                        disabled={cleaning}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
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
