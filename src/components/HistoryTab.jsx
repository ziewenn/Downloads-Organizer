import React, { useState, useEffect } from 'react';
import { RotateCcw, Clock, CheckCircle2, AlertCircle, RefreshCw, Folder } from 'lucide-react';

export default function HistoryTab({ currentDir, onUndoSuccess }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (data.success) {
        setHistory(data.history);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleUndo = async (historyId) => {
    setUndoing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ historyId })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({
          type: 'success',
          text: `Successfully restored ${data.restored} files back to their original locations!`
        });
        fetchHistory();
        if (onUndoSuccess) onUndoSuccess();
      } else {
        setStatusMessage({ type: 'error', text: data.error });
      }
    } catch (e) {
      setStatusMessage({ type: 'error', text: e.message });
    }
    setUndoing(false);
  };

  return (
    <div className="animated-fade">
      {/* Intro Header */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <RotateCcw size={20} color="var(--primary)" /> Organization History & 1-Click Undo
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Every organization batch is logged. You can revert any move or file cleanup action instantly.
            </p>
          </div>

          <button className="btn btn-secondary" onClick={fetchHistory} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            Refresh Log
          </button>
        </div>
      </div>

      {/* Status Alert */}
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

      {/* History Log Items */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, padding: '0.5rem 0.5rem 1rem 0.5rem', color: 'var(--text-muted)' }}>
          Past Organization Sessions ({history.length})
        </h3>

        {history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-dim)' }}>
            No organization history recorded yet. Revert options will appear here after organizing files.
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="glass-card"
              style={{ padding: '1.25rem', marginBottom: '1rem' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Clock size={18} color="var(--primary)" />
                  <div>
                    <strong style={{ fontSize: '0.95rem' }}>
                      Session {new Date(item.timestamp).toLocaleString()}
                    </strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Moved {item.moves.length} file(s), Quarantined/Cleaned {item.deletions.length} file(s)
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn-primary"
                  style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem' }}
                  onClick={() => handleUndo(item.id)}
                  disabled={undoing}
                >
                  <RotateCcw size={14} /> Revert / Undo Session
                </button>
              </div>

              {/* Sample file movements in this transaction */}
              <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', paddingLeft: '1.8rem' }}>
                {item.moves.slice(0, 3).map((m, idx) => (
                  <div key={idx} className="mono" style={{ marginBottom: '0.15rem' }}>
                    • Moved <span style={{ color: 'var(--text-main)' }}>{m.from.split('\\').pop().split('/').pop()}</span> → <span style={{ color: 'var(--cyan)' }}>{m.to.split('\\').slice(-2).join('/')}</span>
                  </div>
                ))}
                {item.moves.length > 3 && (
                  <div>...and {item.moves.length - 3} more file(s)</div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
