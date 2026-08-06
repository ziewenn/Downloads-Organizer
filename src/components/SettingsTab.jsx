import React, { useState } from 'react';
import { Settings, Eye, Save, ToggleLeft, ToggleRight, Plus, X } from 'lucide-react';

export default function SettingsTab({ config, onSaveConfig }) {
  const [categories, setCategories] = useState(config.categories || {});
  const [autoWatch, setAutoWatch] = useState(!!config.autoWatchEnabled);
  const [newCatName, setNewCatName] = useState('');
  const [newCatExts, setNewCatExts] = useState('');
  const [savedMessage, setSavedMessage] = useState(false);

  const handleToggleWatch = async () => {
    const nextWatch = !autoWatch;
    setAutoWatch(nextWatch);
    await saveSettings(nextWatch, categories);
  };

  const saveSettings = async (watchState = autoWatch, cats = categories) => {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categories: cats,
          autoWatch: watchState
        })
      });
      const data = await res.json();
      if (data.success) {
        setSavedMessage(true);
        setTimeout(() => setSavedMessage(false), 3000);
        if (onSaveConfig) onSaveConfig();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const addCategory = () => {
    if (!newCatName.trim() || !newCatExts.trim()) return;
    const exts = newCatExts.split(',').map(e => e.trim().toLowerCase().replace('.', '')).filter(Boolean);
    const updated = { ...categories, [newCatName.trim()]: exts };
    setCategories(updated);
    setNewCatName('');
    setNewCatExts('');
    saveSettings(autoWatch, updated);
  };

  const removeCategory = (catKey) => {
    const updated = { ...categories };
    delete updated[catKey];
    setCategories(updated);
    saveSettings(autoWatch, updated);
  };

  return (
    <div className="animated-fade">
      {/* Background Watcher Settings */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye size={20} color="var(--cyan)" /> Automated Downloads Directory Watcher
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Automatically scan & organize new incoming downloads in real-time as soon as they finish downloading.
            </p>
          </div>

          <button
            className={`btn ${autoWatch ? 'btn-primary' : 'btn-secondary'}`}
            onClick={handleToggleWatch}
          >
            {autoWatch ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
            {autoWatch ? 'Watcher ACTIVE' : 'Watcher Disabled'}
          </button>
        </div>
      </div>

      {/* Category Editor */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Settings size={20} color="var(--primary)" /> Category Extension Rules
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Customize which file extensions map into each folder category.
            </p>
          </div>

          {savedMessage && (
            <span style={{ color: 'var(--emerald)', fontSize: '0.85rem', fontWeight: 600 }}>
              ✓ Settings Saved!
            </span>
          )}
        </div>

        {/* Add Category Row */}
        <div className="glass-card" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="path-input"
            style={{ width: '180px' }}
            placeholder="New Category Name..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
          />
          <input
            type="text"
            className="path-input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Comma-separated exts (e.g. psd, ai, figma)"
            value={newCatExts}
            onChange={(e) => setNewCatExts(e.target.value)}
          />
          <button className="btn btn-primary" onClick={addCategory}>
            <Plus size={16} /> Add Category
          </button>
        </div>

        {/* Categories List */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          {Object.entries(categories).map(([catName, exts]) => (
            <div key={catName} className="glass-card" style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <strong style={{ fontSize: '0.95rem', color: 'var(--text-main)' }}>{catName}</strong>
                <button
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                  onClick={() => removeCategory(catName)}
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {exts.map((ext, idx) => (
                  <span key={idx} className="mono" style={{ fontSize: '0.75rem', background: 'rgba(255, 255, 255, 0.06)', padding: '0.15rem 0.45rem', borderRadius: '4px', color: 'var(--text-muted)' }}>
                    .{ext}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
