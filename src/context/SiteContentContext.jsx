import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  defaultAdminProducts,
  defaultSiteSettings,
  mergeSiteSettings,
} from '../data/site-defaults';
import {
  getActiveSeasonalTheme,
  getSeasonalAutoEndMs,
  isHolidayGarlandEnabled,
  isHolidaySnowEnabled,
  isSeasonalExpired,
} from '../holiday/holiday-config.js';

const isStaticPreview = import.meta.env.VITE_STATIC_PREVIEW === 'true';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

let defaultGalleryItemsRef = [];
let defaultGamesPreviewRef = [];

if (import.meta.env.SSR) {
  const ssrDefaults = await import('../data/site-defaults.js');
  defaultGalleryItemsRef = ssrDefaults.defaultGalleryItems;
  defaultGamesPreviewRef = ssrDefaults.defaultAdminGames.filter((game) => game.status !== 'admin-only');
}

export function registerSitePageDefaults({ gallery, gamesPreview } = {}) {
  if (Array.isArray(gallery)) {
    defaultGalleryItemsRef = gallery;
  }
  if (Array.isArray(gamesPreview)) {
    defaultGamesPreviewRef = gamesPreview;
  }
}

const defaultValue = {
  settings: defaultSiteSettings,
  savedSettings: defaultSiteSettings,
  previewSettings: null,
  setPreviewSettings: () => {},
  clearPreviewSettings: () => {},
  products: defaultAdminProducts,
  gallery: defaultGalleryItemsRef,
  gamesPreview: defaultGamesPreviewRef,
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

function applySeasonalToDocument(seasonal) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.seasonal = getActiveSeasonalTheme({ seasonal });
  root.dataset.garland = isHolidayGarlandEnabled({ seasonal }) ? 'on' : 'off';
  root.dataset.holidaySnow = isHolidaySnowEnabled({ seasonal }) ? 'on' : 'off';
}

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(() => ({
    settings: defaultSiteSettings,
    products: defaultAdminProducts,
    gallery: defaultGalleryItemsRef,
    gamesPreview: defaultGamesPreviewRef,
    assistantEnabled: null,
    isLoaded: false,
  }));
  const [previewSettings, setPreviewSettingsState] = useState(null);
  const [seasonalClockTick, setSeasonalClockTick] = useState(0);

  const applyPayload = useCallback((data) => {
    if (!data) return;
    setContent({
      settings: data.settings ? mergeSiteSettings(data.settings) : defaultSiteSettings,
      products: Array.isArray(data.products) ? data.products : defaultAdminProducts,
      gallery: Array.isArray(data.gallery) ? data.gallery : defaultGalleryItemsRef,
      gamesPreview: Array.isArray(data.gamesPreview) ? data.gamesPreview : defaultGamesPreviewRef,
      assistantEnabled: typeof data.assistantEnabled === 'boolean' ? data.assistantEnabled : null,
      isLoaded: true,
    });
  }, []);

  useEffect(() => {
    if (isStaticPreview) return undefined;

    const controller = new AbortController();
    let isActive = true;
    let idleId = null;
    let idleTimer = null;

    const loadSiteData = () => {
      if (!isActive) return;
      fetchSiteData(controller.signal)
        .then(applyPayload)
        .catch((error) => {
          if (error.name !== 'AbortError') {
            setContent((current) => ({ ...current, isLoaded: true }));
          }
        });
    };

    const pathname = window.location.pathname || '/';
    const isAdminPage = pathname === '/admin' || pathname === '/admin.html';

    if (isAdminPage) {
      loadSiteData();
      return () => {
        isActive = false;
        controller.abort();
      };
    }

    const scheduleIdle = () => {
      if (!isActive) return;
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(loadSiteData, { timeout: 1200 });
      } else {
        idleTimer = window.setTimeout(loadSiteData, 150);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      isActive = false;
      window.removeEventListener('load', scheduleIdle);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
      }
      controller.abort();
    };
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
    setSeasonalClockTick((tick) => (tick === 0 ? 1 : tick));
    const endMs = getSeasonalAutoEndMs(effectiveSettings);
    if (endMs === null) return undefined;
    const remaining = endMs - Date.now();
    if (remaining <= 0 || remaining > 2_147_483_647) return undefined;
    const timerId = window.setTimeout(() => {
      setSeasonalClockTick((tick) => tick + 1);
    }, remaining + 250);
    return () => window.clearTimeout(timerId);
  }, [effectiveSettings.seasonal]);

  const resolvedSettings = useMemo(() => {
    if (seasonalClockTick > 0 && isSeasonalExpired(effectiveSettings)) {
      return {
        ...effectiveSettings,
        seasonal: {
          ...effectiveSettings.seasonal,
          enabled: false,
        },
      };
    }
    return effectiveSettings;
  }, [effectiveSettings, seasonalClockTick]);

  useEffect(() => {
    applyThemeTokensToDocument(resolvedSettings.theme);
  }, [resolvedSettings.theme]);

  useEffect(() => {
    applySeasonalToDocument(resolvedSettings.seasonal);
  }, [resolvedSettings.seasonal]);

  const value = useMemo(() => ({
    ...content,
    settings: resolvedSettings,
    savedSettings: content.settings,
    previewSettings,
    setPreviewSettings,
    clearPreviewSettings,
    reloadSiteData,
  }), [clearPreviewSettings, content, resolvedSettings, previewSettings, reloadSiteData, setPreviewSettings]);

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
