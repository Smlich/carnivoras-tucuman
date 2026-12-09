import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  defaultAdminGames,
  defaultAdminProducts,
  defaultGalleryItems,
  defaultSiteSettings,
  mergeSiteSettings,
} from '../data/site-defaults';

const isStaticPreview = import.meta.env.VITE_STATIC_PREVIEW === 'true';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const defaultValue = {
  settings: defaultSiteSettings,
  savedSettings: defaultSiteSettings,
  previewSettings: null,
  setPreviewSettings: () => {},
  clearPreviewSettings: () => {},
  products: defaultAdminProducts,
  gallery: defaultGalleryItems,
  gamesPreview: defaultAdminGames.filter((game) => game.status !== 'admin-only'),
  assistantEnabled: null,
  isLoaded: false,
  reloadSiteData: async () => null,
};

const SiteContentContext = createContext(defaultValue);

async function fetchSiteData(signal) {
  const response = await fetch('/api/site-data', {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error('No se pudo cargar el contenido dinámico.');
  const payload = await response.json();
  return payload?.data ?? null;
}

function applyThemeTokensToDocument(theme) {
  if (typeof document === 'undefined' || !theme) return;
  const root = document.documentElement;
  const tokenMap = [
    ['--bog-abyss', theme.primaryDark],
    ['--bog-canopy', theme.primaryCanopy],
    ['--lime', theme.accentLime],
    ['--lime-deep', theme.accentPrimary],
    ['--crimson', theme.accentCrimson],
    ['--paper', theme.paperBg],
    ['--surface', theme.surfaceBg],
    ['--ink', theme.inkColor],
  ];

  for (const [prop, val] of tokenMap) {
    if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
      root.style.setProperty(prop, val.trim());
    }
  }

  const density = ['compact', 'comfortable', 'spacious'].includes(theme.density)
    ? theme.density
    : 'comfortable';
  const btnRadius = ['pill', 'rounded', 'sharp'].includes(theme.buttonRadius)
    ? theme.buttonRadius
    : 'pill';

  root.style.setProperty('--density', density);
  root.dataset.density = density;
  root.dataset.btnRadius = btnRadius;
}

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState({
    settings: defaultSiteSettings,
    products: defaultAdminProducts,
    gallery: defaultGalleryItems,
    gamesPreview: defaultValue.gamesPreview,
    assistantEnabled: null,
    isLoaded: false,
  });
  const [previewSettings, setPreviewSettingsState] = useState(null);

  const applyPayload = useCallback((data) => {
    if (!data) return;
    setContent({
      settings: data.settings ? mergeSiteSettings(data.settings) : defaultSiteSettings,
      products: Array.isArray(data.products) ? data.products : defaultAdminProducts,
      gallery: Array.isArray(data.gallery) ? data.gallery : defaultGalleryItems,
      gamesPreview: Array.isArray(data.gamesPreview) ? data.gamesPreview : defaultValue.gamesPreview,
      assistantEnabled: typeof data.assistantEnabled === 'boolean' ? data.assistantEnabled : null,
      isLoaded: true,
    });
  }, []);

  useEffect(() => {
    if (isStaticPreview) return undefined;

    const controller = new AbortController();
    fetchSiteData(controller.signal)
      .then(applyPayload)
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setContent((current) => ({ ...current, isLoaded: true }));
        }
      });

    return () => controller.abort();
  }, [applyPayload]);

  const reloadSiteData = useCallback(async () => {
    if (isStaticPreview) return null;
    try {
      const data = await fetchSiteData();
      applyPayload(data);
      return data;
    } catch {
      return null;
    }
  }, [applyPayload]);

  const setPreviewSettings = useCallback((nextSettings) => {
    setPreviewSettingsState(nextSettings ? mergeSiteSettings(nextSettings) : null);
  }, []);

  const clearPreviewSettings = useCallback(() => {
    setPreviewSettingsState(null);
  }, []);

  const effectiveSettings = useMemo(
    () => (previewSettings ? mergeSiteSettings(previewSettings) : content.settings),
    [content.settings, previewSettings],
  );

  useEffect(() => {
    applyThemeTokensToDocument(effectiveSettings.theme);
  }, [effectiveSettings.theme]);

  const value = useMemo(() => ({
    ...content,
    settings: effectiveSettings,
    savedSettings: content.settings,
    previewSettings,
    setPreviewSettings,
    clearPreviewSettings,
    reloadSiteData,
  }), [clearPreviewSettings, content, effectiveSettings, previewSettings, reloadSiteData, setPreviewSettings]);

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
