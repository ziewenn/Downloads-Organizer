import React, { useState } from 'react';
import { Layers, ArrowRight, Play, CheckCircle2, AlertCircle } from 'lucide-react';

export default function OrganizeTab({ currentDir, files, onExecuteSuccess }) {
  const [strategy, setStrategy] = useState('category');
  const [previewPlan, setPreviewPlan] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const fetchPreview = async () => {
    setLoadingPreview(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: currentDir, strategy })
      });
      
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(`Server returned HTML instead of JSON (${res.status}). Ensure server backend is running.`);
      }

      const data = await res.json();
      if (data.success) {
        setPreviewPlan(data.plan);
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setLoadingPreview(false);
  };

  const handleExecute = async () => {
    if (previewPlan.length === 0) return;
    setExecuting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: currentDir, actions: previewPlan })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(`Server returned non-JSON response (${res.status}).`);
      }

      const data = await res.json();
      if (data.success) {
        setStatusMessage({
          type: 'success',
          text: `Successfully organized ${data.results.moved} files into folders!`
        });
        setPreviewPlan([]);
        if (onExecuteSuccess) onExecuteSuccess();
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setExecuting(false);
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
      {/* Strategy Control Panel */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={20} color="var(--primary)" /> Organization Strategy
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Choose how you want your downloads sorted into organized subdirectories.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <select
              className="path-input"
              style={{ width: '200px' }}
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
            >
              <option value="category">By File Category (Default)</option>
              <option value="extension">By File Extension</option>
              <option value="date">By Download Date (Year/Month)</option>
              <option value="hybrid">Hybrid (Category + Year)</option>
            </select>

            <button className="btn btn-secondary" onClick={fetchPreview} disabled={loadingPreview}>
              {loadingPreview ? 'Calculating...' : 'Preview Organization Plan'}
            </button>
          </div>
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

      {/* Action Banner when Preview is Ready */}
      {previewPlan.length > 0 && (
        <div
          className="glass-panel"
          style={{
            padding: '1.25rem',
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(6, 182, 212, 0.15))',
            borderColor: 'var(--primary)',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>
              Ready to organize {previewPlan.length} files
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Review the planned file movements below before executing. You can undo this action anytime.
            </p>
          </div>

          <button className="btn btn-primary" onClick={handleExecute} disabled={executing}>
            <Play size={16} />
            {executing ? 'Organizing...' : 'Execute Organization Now'}
          </button>
        </div>
      )}

      {/* Preview Table */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, padding: '0.5rem 0.5rem 1rem 0.5rem', color: 'var(--text-muted)' }}>
          {previewPlan.length > 0 ? `Planned Actions (${previewPlan.length})` : `Unorganized Files in Directory (${files.length})`}
        </h3>

        {files.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-dim)' }}>
            No unorganized files found in target directory.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Category</th>
                  <th>Proposed Target Path</th>
                </tr>
              </thead>
              <tbody>
                {(previewPlan.length > 0 ? previewPlan : files).map((item, idx) => {
                  const isPlanItem = !!item.targetDir;
                  const name = item.fileName || item.name;
                  const category = item.category;
                  const size = item.size;
                  const targetDir = isPlanItem ? item.targetDir : null;

                  return (
                    <tr key={idx}>
                      <td className="file-name-cell">
                        <span style={{ fontWeight: 600 }}>{name}</span>
                      </td>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>
                        {formatSize(size)}
                      </td>
                      <td>
                        <span className="badge badge-category">{category}</span>
                      </td>
                      <td>
                        {targetDir ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
                            <ArrowRight size={14} color="var(--cyan)" />
                            <span className="mono" style={{ color: 'var(--cyan)' }}>
                              {targetDir.split('\\').pop() || targetDir.split('/').pop()}/{name}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>Click 'Preview Organization Plan' above</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
