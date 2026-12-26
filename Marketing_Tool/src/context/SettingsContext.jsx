import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const DEFAULT_SETTINGS = {
  project_name: 'Marketing Suite',
  project_tagline:
    'Top-quality lead generation, personalized lead nurturing, and higher conversion',
  support_email: '',
  header_brand_mode: 'logo',
  header_brand_text: '',
  logo_url: '',
  favicon_url: '',
  main_panel_url: '',
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  loading: false,
  refreshSettings: async () => {},
  setSettingsData: () => {},
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const applyDocumentBranding = useCallback((next) => {
    if (next?.project_name) {
      document.title = next.project_name;
    }
    const iconLink = document.querySelector("link[rel~='icon']");
    if (iconLink) {
      const targetFavicon = next?.favicon_url || '/favicon.svg';
      const clean = String(targetFavicon).split('?')[0].split('#')[0].toLowerCase();
      if (clean.endsWith('.ico')) iconLink.type = 'image/x-icon';
      else if (clean.endsWith('.png')) iconLink.type = 'image/png';
      else if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) iconLink.type = 'image/jpeg';
      else if (clean.endsWith('.webp')) iconLink.type = 'image/webp';
      else iconLink.type = 'image/svg+xml';
      iconLink.href = targetFavicon;
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await apiRequest('/settings');
      if (res?.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...res.settings };
        setSettings(merged);
        applyDocumentBranding(merged);
      }
    } catch {
      // Keep default branding if settings endpoint is temporarily unavailable
    } finally {
      setLoading(false);
    }
  }, [applyDocumentBranding]);

  const setSettingsData = useCallback(
    (next) => {
      const merged = { ...DEFAULT_SETTINGS, ...next };
      setSettings(merged);
      applyDocumentBranding(merged);
    },
    [applyDocumentBranding],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hasSsoParams = Boolean(params.get('payload') && params.get('sig'));
    if (hasSsoParams) {
      const timer = setTimeout(() => {
        refreshSettings();
      }, 450);
      return () => clearTimeout(timer);
    }
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings, setSettingsData }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
