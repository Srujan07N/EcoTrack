import React, { useState, useEffect } from 'react';
import {
  Palette,
  RotateCcw,
  Save,
  Check,
  Eye,
  Type,
  Layout,
  Sun,
  Moon,
  Sparkles
} from 'lucide-react';
import { useTheme, defaultTheme } from '../../theme/ThemeProvider';
import StatusBadge from '../../components/common/StatusBadge';

export default function AppearanceSettings() {
  const { theme, updateThemePreview, saveThemeToDb, resetThemeToDefaults } = useTheme();

  // Local draft state for editing with live preview
  const [draft, setDraft] = useState({ ...theme });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setDraft({ ...theme });
  }, [theme]);

  // Handle individual color/font/layout change
  const handleChange = (key, val) => {
    const next = { ...draft, [key]: val };
    setDraft(next);
    // Instant live preview across the entire application!
    updateThemePreview(next);
  };

  // Preset Palettes for quick brand selection
  const BRAND_PRESETS = [
    {
      name: 'Forest Emerald (Default)',
      primary: '#176B4D',
      deep: '#124936',
      accent: '#2D8A68',
      sidebar: '#12251D',
      subtle: '#EAF4EE'
    },
    {
      name: 'Nordic Pine',
      primary: '#0F5B46',
      deep: '#0A3F30',
      accent: '#1D8266',
      sidebar: '#0B1C16',
      subtle: '#E8F5EE'
    },
    {
      name: 'Deep Oceanic Ocean',
      primary: '#0284C7',
      deep: '#0369A1',
      accent: '#38BDF8',
      sidebar: '#082F49',
      subtle: '#F0F9FF'
    },
    {
      name: 'Vibrant Botanical',
      primary: '#16A34A',
      deep: '#15803D',
      accent: '#22C55E',
      sidebar: '#143820',
      subtle: '#F0FDF4'
    },
    {
      name: 'Slate Monochrome',
      primary: '#334155',
      deep: '#1E293B',
      accent: '#64748B',
      sidebar: '#0F172A',
      subtle: '#F1F5F9'
    }
  ];

  const applyPreset = (preset) => {
    const updated = {
      ...draft,
      primaryColor: preset.primary,
      deepGreen: preset.deep,
      accentColor: preset.accent,
      sidebarBg: preset.sidebar,
      sidebarActive: preset.primary,
      subtleSurface: preset.subtle
    };
    setDraft(updated);
    updateThemePreview(updated);
  };

  // Save to MongoDB
  const handleSave = async () => {
    try {
      setIsSaving(true);
      await saveThemeToDb(draft);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Failed to persist theme settings: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Reset to default
  const handleReset = async () => {
    if (window.confirm('Reset all appearance & branding variables to default EcoTrack tokens?')) {
      await resetThemeToDefaults();
      setDraft({ ...defaultTheme });
    }
  };

  // Cancel changes
  const handleCancel = () => {
    setDraft({ ...theme });
    updateThemePreview(theme);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Appearance & Branding Customization
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Customize centralized brand tokens, surfaces, sidebar colors, and typography with real-time preview and MongoDB persistence.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {saveSuccess ? <Check size={14} /> : <Save size={14} />}
            {saveSuccess ? 'Saved to Database!' : (isSaving ? 'Saving...' : 'Save & Publish Theme')}
          </button>
        </div>
      </div>

      {/* Preset Theme Quick Bar */}
      <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
          Quick Brand Palettes:
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {BRAND_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => applyPreset(p)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: p.primary }}></span>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Live Preview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'flex-start' }}>
        {/* Left: Customizer Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 1. Core Brand Colors */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Palette size={16} /> Brand & Accent Colors
            </h3>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Primary Brand Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.primaryColor}
                    onChange={(e) => handleChange('primaryColor', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.primaryColor}
                    onChange={(e) => handleChange('primaryColor', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Secondary / Deep Green</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.deepGreen}
                    onChange={(e) => handleChange('deepGreen', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.deepGreen}
                    onChange={(e) => handleChange('deepGreen', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Accent Highlight Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onChange={(e) => handleChange('accentColor', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.accentColor}
                    onChange={(e) => handleChange('accentColor', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Subtle Green Surface</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.subtleSurface}
                    onChange={(e) => handleChange('subtleSurface', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.subtleSurface}
                    onChange={(e) => handleChange('subtleSurface', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Page & Surface Colors */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layout size={16} /> Backgrounds, Text & Borders
            </h3>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Page Background</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.mainBg}
                    onChange={(e) => handleChange('mainBg', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.mainBg}
                    onChange={(e) => handleChange('mainBg', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Card Surface Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.surface}
                    onChange={(e) => handleChange('surface', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.surface}
                    onChange={(e) => handleChange('surface', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Main Text Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.mainText}
                    onChange={(e) => handleChange('mainText', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.mainText}
                    onChange={(e) => handleChange('mainText', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Border Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.border}
                    onChange={(e) => handleChange('border', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.border}
                    onChange={(e) => handleChange('border', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Sidebar Appearance */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layout size={16} /> Sidebar Styling
            </h3>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Sidebar Background</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.sidebarBg}
                    onChange={(e) => handleChange('sidebarBg', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.sidebarBg}
                    onChange={(e) => handleChange('sidebarBg', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Sidebar Active Navigation</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={draft.sidebarActive}
                    onChange={(e) => handleChange('sidebarActive', e.target.value)}
                    style={{ width: '38px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '2px' }}
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={draft.sidebarActive}
                    onChange={(e) => handleChange('sidebarActive', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. Typography, Radius & Mode */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Type size={16} /> Typography & Layout Configuration
            </h3>

            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Interface Font</label>
                <select
                  className="form-control"
                  value={draft.fontFamily}
                  onChange={(e) => handleChange('fontFamily', e.target.value)}
                >
                  <option value="Inter">Inter (Recommended)</option>
                  <option value="Geist">Geist</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Roboto">Roboto</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Border Radius</label>
                <select
                  className="form-control"
                  value={draft.borderRadius}
                  onChange={(e) => handleChange('borderRadius', e.target.value)}
                >
                  <option value="4px">4px (Sharp / Technical)</option>
                  <option value="6px">6px (Clean Standard)</option>
                  <option value="8px">8px (Modern Balanced)</option>
                  <option value="12px">12px (Soft Curved)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Color Theme Mode</label>
                <select
                  className="form-control"
                  value={draft.mode}
                  onChange={(e) => handleChange('mode', e.target.value)}
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Interactive Sandbox Preview */}
        <div style={{ position: 'sticky', top: '80px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Eye size={16} /> Live Component Preview
              </h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tokens render live</span>
            </div>

            {/* Preview Components */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Buttons */}
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Action Buttons:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary">Primary Action</button>
                  <button className="btn btn-secondary">Secondary</button>
                  <button className="btn btn-subtle">Subtle</button>
                  <button className="btn btn-danger">Alert</button>
                </div>
              </div>

              {/* Status Badges */}
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Semantic Status Badges:
                </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <StatusBadge status="Pending Verification" />
                  <StatusBadge status="Assigned" />
                  <StatusBadge status="In Progress" />
                  <StatusBadge status="Resolved" />
                  <StatusBadge status="Critical" />
                </div>
              </div>

              {/* Sample Card Surface */}
              <div className="card" style={{ padding: '16px', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Sample Operational Metric
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600 }}>+24%</span>
                </div>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
                  142 Resolved
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Verified by municipal environmental response units across 8 active wards.
                </p>
              </div>

              {/* Sample Input Field */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Form Input Focus State</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Focus here to test focus ring..."
                  defaultValue="EcoTrack Smart Environmental Monitoring"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
