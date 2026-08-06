import React, { useState } from 'react';
import { Copy, Trash2, CheckCircle2, AlertCircle, RefreshCw, FileText } from 'lucide-react';

export default function DuplicatesTab({ currentDir, onRefreshOverview }) {
  const [loading, setLoading] = useState(false);
  const [duplicates, setDuplicates] = useState([]);
  const [statusMessage, setStatusMessage] = useState(null);
  const [cleaning, setCleaning] = useState(false);

  const scanDuplicates = async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: currentDir })
      });
      const data = await res.json();
      if (data.success) {
        setDuplicates(data.duplicates);
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setLoading(false);
  };

  const handleCleanCopies = async (copies) => {
    if (!copies || copies.length === 0) return;
    setCleaning(true);
    setStatusMessage(null);

    const actions = copies.map(copy => ({
      fileName: copy.name,
      currentPath: copy.path,
      targetDir: '',
      targetPath: '',
      actionType: 'DELETE'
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
          text: `Cleaned ${data.results.moved} duplicate file copies!`
        });
        scanDuplicates();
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

  return (
    <div className="animated-fade">
      {/* Intro Banner */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Copy size={20} color="var(--amber)" /> Duplicate File Finder (SHA-256)
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Identifies identical files downloaded multiple times (e.g. file.pdf and file (1).pdf) by comparing exact content checksums.
            </p>
          </div>

          <button className="btn btn-secondary" onClick={scanDuplicates} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            {loading ? 'Scanning Hashes...' : 'Scan Duplicates'}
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
          {statusMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Duplicate Results List */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, padding: '0.5rem 0.5rem 1rem 0.5rem', color: 'var(--text-muted)' }}>
          Duplicate File Clusters ({duplicates.length})
        </h3>

        {duplicates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-dim)' }}>
            No exact duplicate files found in Downloads directory.
          </div>
        ) : (
          duplicates.map((dup, idx) => (
            <div
              key={idx}
              className="glass-card"
              style={{ padding: '1.25rem', marginBottom: '1rem', background: 'rgba(255, 255, 255, 0.02)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <FileText size={20} color="var(--amber)" />
                  <div>
                    <strong style={{ fontSize: '0.95rem' }}>{dup.original.name}</strong>
                    <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '0.75rem' }}>
                      Size: {formatSize(dup.size)}
                    </span>
                  </div>
                </div>

                <button
                  className="btn btn-danger"
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                  onClick={() => handleCleanCleanCopies(dup.copies)}
                  disabled={cleaning}
                >
                  <Trash2 size={14} /> Remove {dup.copies.length} Duplicate Copy/Copies
                </button>
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', paddingLeft: '2rem' }}>
                <div style={{ marginBottom: '0.25rem', color: 'var(--emerald)' }}>
                  ✓ Original File: <span className="mono">{dup.original.name}</span>
                </div>
                {dup.copies.map((copy, cIdx) => (
                  <div key={cIdx} style={{ color: '#fda4af', marginBottom: '0.2rem' }}>
                    ✗ Duplicate Copy: <span className="mono">{copy.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
