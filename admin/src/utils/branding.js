import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const BASE_PATH = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/');
export const DEFAULT_APP_NAME = 'Vyapar AdNET';
export const DEFAULT_LOGO_URL = `${BASE_PATH}logo.png`;
export const DEFAULT_FAVICON_URL = `${BASE_PATH}favicon.ico`;
export const STORAGE_KEY = 'app_branding_name';
export const STORAGE_KEY_NAME = 'app_branding_name';
export const STORAGE_KEY_LOGO = 'app_branding_logo';
export const STORAGE_KEY_FAVICON = 'app_branding_favicon';

/**
 * Get currently cached app name synchronously
 */
export function getCachedAppName() {
  try {
    return localStorage.getItem(STORAGE_KEY_NAME) || DEFAULT_APP_NAME;
  } catch (e) {
    return DEFAULT_APP_NAME;
  }
}

/**
 * Get currently cached logo url synchronously
 */
export function getCachedLogoUrl() {
  try {
    const cached = localStorage.getItem(STORAGE_KEY_LOGO);
    if (!cached || cached === '/logo.png') return DEFAULT_LOGO_URL;
    return cached;
  } catch (e) {
    return DEFAULT_LOGO_URL;
  }
}

/**
 * Get currently cached favicon url synchronously
 */
export function getCachedFaviconUrl() {
  try {
    const cached = localStorage.getItem(STORAGE_KEY_FAVICON);
    if (!cached || cached === '/favicon.ico') return DEFAULT_FAVICON_URL;
    return cached;
  } catch (e) {
    return DEFAULT_FAVICON_URL;
  }
}

function resolveFaviconMimeType(url) {
  const clean = String(url || '').split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return 'image/x-icon';
}

/**
 * Replace browser tab icon links with a cache-busted favicon URL
 */
export function applyFavicon(url) {
  if (typeof document === 'undefined' || !document.head) return;
  const targetUrl = (typeof url === 'string' && url.trim()) ? url.trim() : DEFAULT_FAVICON_URL;
  const existing = Array.from(
    document.head.querySelectorAll("link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon'], link[rel*='icon']")
  );

  if (existing.length > 0 && existing.every((node) => node.dataset?.brandingFavicon === targetUrl)) {
    return;
  }

  existing.forEach((node) => node.parentNode && node.parentNode.removeChild(node));

  const mimeType = resolveFaviconMimeType(targetUrl);
  const specs = [
    { rel: 'icon', type: mimeType },
    { rel: 'shortcut icon', type: mimeType },
    { rel: 'apple-touch-icon' },
  ];

  specs.forEach((spec) => {
    const link = document.createElement('link');
    link.rel = spec.rel;
    if (spec.type) link.type = spec.type;
    link.href = targetUrl;
    link.dataset.brandingFavicon = targetUrl;
    document.head.appendChild(link);
  });
}

/**
 * Broadcast an update when admin changes branding (name, logo, and/or favicon)
 */
export function broadcastBrandingUpdate(update) {
  let newName = null;
  let newLogo = null;
  let newFavicon = null;

  if (typeof update === 'string') {
    newName = update;
  } else if (update && typeof update === 'object') {
    newName = update.app_name || update.appName || update.company_name;
    newLogo = update.company_logo_url || update.logo_url || update.logoUrl;
    newFavicon = update.favicon_url || update.faviconUrl || update.company_favicon_url;
  }

  try {
    if (newName) localStorage.setItem(STORAGE_KEY_NAME, newName);
    if (newLogo) localStorage.setItem(STORAGE_KEY_LOGO, newLogo);
    if (newFavicon) {
      localStorage.setItem(STORAGE_KEY_FAVICON, newFavicon);
      applyFavicon(newFavicon);
    }
  } catch (e) {}

  window.dispatchEvent(
    new CustomEvent('app-branding-updated', {
      detail: {
        app_name: newName,
        appName: newName,
        company_logo_url: newLogo,
        logo_url: newLogo,
        logoUrl: newLogo,
        favicon_url: newFavicon,
        faviconUrl: newFavicon,
        company_favicon_url: newFavicon,
      },
    })
  );
}

/**
 * React hook to access and synchronize branding across tabs and components
 */
export function useBranding() {
  const [appName, setAppName] = useState(() => getCachedAppName());
  const [logoUrl, setLogoUrl] = useState(() => getCachedLogoUrl());
  const [faviconUrl, setFaviconUrl] = useState(() => getCachedFaviconUrl());

  const updateTitle = useCallback((name) => {
    if (typeof document !== 'undefined' && document.title) {
      document.title = document.title.replace(
        /ChhotaBusiness|Chhota Business|ChhotaBiz|adminchhotabiz/gi,
        name
      );
      if (!document.title.includes(name)) {
        document.title = `${name} - Admin Portal`;
      }
    }
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const res = await api.get('/branding', { params: { _t: Date.now() } });
      const data = res.data?.branding || res.data || {};
      const name = data.app_name || data.company_name;
      const logo = data.company_logo_url || data.logo_url;
      const favicon = data.favicon_url || data.company_favicon_url;

      if (name) {
        setAppName(name);
        updateTitle(name);
        try {
          localStorage.setItem(STORAGE_KEY_NAME, name);
        } catch (e) {}
      }

      if (logo) {
        setLogoUrl(logo);
        try {
          localStorage.setItem(STORAGE_KEY_LOGO, logo);
        } catch (e) {}
      }

      if (favicon) {
        setFaviconUrl(favicon);
        applyFavicon(favicon);
        try {
          localStorage.setItem(STORAGE_KEY_FAVICON, favicon);
        } catch (e) {}
      }
    } catch (err) {
      // Fallback gracefully
    }
  }, [updateTitle]);

  useEffect(() => {
    applyFavicon(faviconUrl);
  }, [faviconUrl]);

  useEffect(() => {
    let mounted = true;
    updateTitle(appName);
    applyFavicon(faviconUrl);
    refreshBranding();

    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY_NAME && e.newValue) {
        setAppName(e.newValue);
        updateTitle(e.newValue);
      }
      if (e.key === STORAGE_KEY_LOGO && e.newValue) {
        setLogoUrl(e.newValue);
      }
      if (e.key === STORAGE_KEY_FAVICON && e.newValue) {
        setFaviconUrl(e.newValue);
        applyFavicon(e.newValue);
      }
    };

    const handleCustom = (e) => {
      const detail = e.detail || {};
      const name = detail.app_name || detail.appName;
      const logo = detail.company_logo_url || detail.logo_url || detail.logoUrl;
      const favicon = detail.favicon_url || detail.faviconUrl || detail.company_favicon_url;

      if (name) {
        setAppName(name);
        updateTitle(name);
      }
      if (logo) {
        setLogoUrl(logo);
      }
      if (favicon) {
        setFaviconUrl(favicon);
        applyFavicon(favicon);
      }
    };

    const handleFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshBranding();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('app-branding-updated', handleCustom);
    window.addEventListener('focus', handleFocusOrVisible);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleFocusOrVisible);
    }

    return () => {
      mounted = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('app-branding-updated', handleCustom);
      window.removeEventListener('focus', handleFocusOrVisible);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleFocusOrVisible);
      }
    };
  }, [appName, updateTitle, refreshBranding]);

  return {
    appName,
    companyName: appName,
    logoUrl,
    companyLogoUrl: logoUrl,
    faviconUrl,
    refreshBranding,
  };
}
