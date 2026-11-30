import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const ThemeContext = createContext();

export const defaultTheme = {
  name: 'Default EcoTrack Brand',
  primaryColor: '#176B4D',
  deepGreen: '#124936',
  accentColor: '#2D8A68',
  mainBg: '#F6F8F6',
  surface: '#FFFFFF',
  mainText: '#18231F',
  secondaryText: '#5C6B64',
  border: '#E2E8E4',
  subtleSurface: '#EAF4EE',
  sidebarBg: '#12251D',
  sidebarText: '#EAF4EE',
  sidebarActive: '#176B4D',
  fontFamily: 'Inter',
  borderRadius: '8px',
  density: 'normal',
  mode: 'light'
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(defaultTheme);
  const [isLoading, setIsLoading] = useState(true);

  // Apply theme tokens to DOM root
  const applyTokens = (t) => {
    const root = document.documentElement;

    root.style.setProperty('--primary', t.primaryColor);
    root.style.setProperty('--primary-deep', t.deepGreen);
    root.style.setProperty('--primary-hover', adjustColorBrightness(t.primaryColor, -15));
    root.style.setProperty('--primary-light', t.subtleSurface);
    root.style.setProperty('--accent', t.accentColor);
    root.style.setProperty('--focus-ring', `${t.primaryColor}55`);

    root.style.setProperty('--bg-page', t.mode === 'dark' ? '#0C1210' : t.mainBg);
    root.style.setProperty('--bg-surface', t.mode === 'dark' ? '#141D19' : t.surface);
    root.style.setProperty('--bg-subtle', t.mode === 'dark' ? '#18231E' : t.subtleSurface);

    root.style.setProperty('--text-main', t.mode === 'dark' ? '#EFF5F2' : t.mainText);
    root.style.setProperty('--text-secondary', t.mode === 'dark' ? '#97A69E' : t.secondaryText);
    root.style.setProperty('--border-color', t.mode === 'dark' ? '#23312B' : t.border);

    root.style.setProperty('--sidebar-bg', t.sidebarBg);
    root.style.setProperty('--sidebar-text', t.sidebarText);
    root.style.setProperty('--sidebar-active', t.sidebarActive);

    root.style.setProperty('--font-family', `'${t.fontFamily}', -apple-system, sans-serif`);
    root.style.setProperty('--radius', t.borderRadius || '8px');

    root.setAttribute('data-theme', t.mode);
  };

  // Helper to slightly darken color for hover
  function adjustColorBrightness(col, amt) {
    let usePound = false;
    if (col[0] === '#') {
      col = col.slice(1);
      usePound = true;
    }
    const num = parseInt(col, 16);
    let r = (num >> 16) + amt;
    let b = ((num >> 8) & 0x00FF) + amt;
    let g = (num & 0x0000FF) + amt;
    r = r > 255 ? 255 : r < 0 ? 0 : r;
    b = b > 255 ? 255 : b < 0 ? 0 : b;
    g = g > 255 ? 255 : g < 0 ? 0 : g;
    return (usePound ? '#' : '') + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
  }

  // Load from backend on start
  useEffect(() => {
    api.getTheme()
      .then((data) => {
        if (data && data.primaryColor) {
          setTheme(data);
          applyTokens(data);
        } else {
          applyTokens(defaultTheme);
        }
      })
      .catch(() => {
        applyTokens(defaultTheme);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Update in real-time (preview)
  const updateThemePreview = (partial) => {
    const updated = { ...theme, ...partial };
    setTheme(updated);
    applyTokens(updated);
  };

  // Persist to MongoDB
  const saveThemeToDb = async (overrideData) => {
    const payload = overrideData || theme;
    const res = await api.updateTheme(payload);
    setTheme(res);
    applyTokens(res);
    return res;
  };

  // Reset to default
  const resetThemeToDefaults = async () => {
    const res = await api.resetTheme();
    setTheme(res);
    applyTokens(res);
    return res;
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      updateThemePreview,
      saveThemeToDb,
      resetThemeToDefaults,
      isLoading
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
