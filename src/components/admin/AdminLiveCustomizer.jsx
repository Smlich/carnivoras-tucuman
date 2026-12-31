import { useEffect, useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { THEME_PRESETS, defaultSiteSettings, mergeSiteSettings } from '../../data/site-defaults';
import { saveAdminSettings } from '../../services/admin-api';
import {
  CHRISTMAS_SEASONAL_PRESET,
  NEW_YEAR_SEASONAL_PRESET,
  SEASONAL_AUTO_END_ISO,
  SEASONAL_CAMPAIGN_EPOCH,
  isHolidayActive,
  isSeasonalExpired,
} from '../../holiday/holiday-config.js';
import './admin-live-customizer.css';

const TABS = [
  { id: 'page', label: 'Esta página' },
  { id: 'theme', label: 'Estética' },
  { id: 'global', label: 'Negocio' },
  { id: 'admin', label: 'Panel' },
];

const COLOR_FIELDS = [
  ['primaryDark', 'Fondo oscuro'],
  ['primaryCanopy', 'Canopy / Tarjeta oscura'],
  ['accentLime', 'Acento lima / CTA'],
  ['accentPrimary', 'Verde principal'],
  ['accentCrimson', 'Acento carmesí'],
  ['paperBg', 'Papel de fondo'],
  ['surfaceBg', 'Fondo de tarjetas'],
  ['inkColor', 'Texto principal'],
];

export default function AdminLiveCustomizer({ currentPage = 'inicio' }) {
  const { savedSettings, gallery, setPreviewSettings, clearPreviewSettings, reloadSiteData } = useSiteContent();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('page');
  const [draft, setDraft] = useState(() => mergeSiteSettings(savedSettings));
  const [status, setStatus] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setDraft(mergeSiteSettings(savedSettings));
    }
  }, [isOpen, savedSettings]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        handleDiscard();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function updateDraft(updater) {
    setDraft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const merged = mergeSiteSettings(next);
      setPreviewSettings(merged);
      return merged;
    });
    setStatus(null);
  }

  function applyThemePreset(presetKey) {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    updateDraft((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        preset: presetKey,
        primaryDark: preset.primaryDark,
        primaryCanopy: preset.primaryCanopy,
        accentLime: preset.accentLime,
        accentPrimary: preset.accentPrimary,
        accentCrimson: preset.accentCrimson,
        paperBg: preset.paperBg,
        surfaceBg: preset.surfaceBg,
        inkColor: preset.inkColor,
      },
    }));
  }

  function handleDiscard() {
    setDraft(mergeSiteSettings(savedSettings));
    clearPreviewSettings();
    setStatus(null);
    setIsOpen(false);
  }

  async function handleSave() {
    setIsSaving(true);
    setStatus(null);
    try {
      const cleanAnnouncements = (draft.announcementItems || []).map((item) => String(item).trim()).filter(Boolean);
      const payload = {
        ...draft,
        announcementItems: cleanAnnouncements.length > 0 ? cleanAnnouncements : ['Vivero botánico · ' + draft.city],
      };
      await saveAdminSettings(payload);
      clearPreviewSettings();
      await reloadSiteData();
      setStatus({ type: 'success', text: 'Cambios guardados y publicados en vivo.' });
    } catch (error) {
      setStatus({ type: 'error', text: error.message || 'No se pudieron guardar los cambios.' });
    } finally {
      setIsSaving(false);
    }
  }

  function restoreThemeDefaults() {
    updateDraft((prev) => ({ ...prev, theme: { ...defaultSiteSettings.theme } }));
  }

  function restoreAllDefaults() {
    updateDraft(() => mergeSiteSettings(defaultSiteSettings));
  }

  const pageLabelMap = {
    inicio: 'Inicio',
    catalogo: 'Catálogo',
    vivero: 'Vivero',
    juegos: 'Juegos',
    contacto: 'Contacto',
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="live-customizer-fab"
          onClick={() => setIsOpen(true)}
          aria-label="Abrir personalizador en vivo del sitio"
        >
          <span aria-hidden="true">✎</span>
          <span>Personalizar</span>
        </button>
      )}

      {isOpen && (
        <aside
          className="live-customizer-drawer"
          role="dialog"
          aria-modal="false"
          aria-label="Personalizar el sitio en vivo"
        >
          <header className="live-customizer-drawer__head">
            <div>
              <strong>Personalizar en vivo</strong>
              <small>Vista previa inmediata · Página: {pageLabelMap[currentPage] || currentPage}</small>
            </div>
            <button type="button" className="live-customizer-close" onClick={handleDiscard} aria-label="Cerrar personalizador">
              ×
            </button>
          </header>

          <div className="live-customizer-tabs" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={'live-customizer-tab' + (activeTab === tab.id ? ' is-active' : '')}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="live-customizer-body">
            {activeTab === 'page' && (
              <>
                {currentPage === 'inicio' && (
                  <>
                    <div className="live-customizer-group">
                      <h3>Portada (Hero)</h3>
                      <label className="live-customizer-field">
                        <span>Etiqueta superior</span>
                        <input type="text" value={draft.heroEyebrow} onChange={(e) => updateDraft((p) => ({ ...p, heroEyebrow: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Titular · inicio</span>
                        <input type="text" value={draft.heroTitlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, heroTitlePrefix: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Palabra destacada</span>
                        <input type="text" value={draft.heroTitleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, heroTitleEmphasis: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Titular · cierre</span>
                        <input type="text" value={draft.heroTitleSuffix} onChange={(e) => updateDraft((p) => ({ ...p, heroTitleSuffix: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Eslogan principal</span>
                        <textarea rows="2" value={draft.heroLead} onChange={(e) => updateDraft((p) => ({ ...p, heroLead: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Botón catálogo</span>
                        <input type="text" value={draft.heroPrimaryCtaLabel} onChange={(e) => updateDraft((p) => ({ ...p, heroPrimaryCtaLabel: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Botón cuidados</span>
                        <input type="text" value={draft.heroSecondaryCtaLabel} onChange={(e) => updateDraft((p) => ({ ...p, heroSecondaryCtaLabel: e.target.value }))} />
                      </label>
                    </div>

                    <div className="live-customizer-group">
                      <h3>Foto principal y lámina</h3>
                      <label className="live-customizer-field">
                        <span>Elegir foto del álbum</span>
                        <select
                          value={gallery.some((g) => g.src === draft.heroImage) ? draft.heroImage : '__custom'}
                          onChange={(e) => {
                            if (e.target.value === '__custom') return;
                            const chosen = gallery.find((g) => g.src === e.target.value);
                            updateDraft((p) => ({
                              ...p,
                              heroImage: e.target.value,
                              heroImageAlt: chosen?.alt || p.heroImageAlt,
                              heroPlateCaption: chosen?.title ? `${chosen.title} · Vivero Tucumán` : p.heroPlateCaption,
                            }));
                          }}
                        >
                          {gallery.map((g) => (
                            <option key={g.id} value={g.src}>{g.label} — {g.title}</option>
                          ))}
                          {!gallery.some((g) => g.src === draft.heroImage) && (
                            <option value="__custom">URL personalizada</option>
                          )}
                        </select>
                      </label>
                      <label className="live-customizer-field">
                        <span>URL de la imagen</span>
                        <input type="text" value={draft.heroImage} onChange={(e) => updateDraft((p) => ({ ...p, heroImage: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Código de lámina</span>
                        <input type="text" value={draft.heroPlateCode} onChange={(e) => updateDraft((p) => ({ ...p, heroPlateCode: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Pie de foto</span>
                        <input type="text" value={draft.heroPlateCaption} onChange={(e) => updateDraft((p) => ({ ...p, heroPlateCaption: e.target.value }))} />
                      </label>
                    </div>

                    <div className="live-customizer-group">
                      <h3>Contador y Destacadas</h3>
                      <label className="live-customizer-check">
                        <input type="checkbox" checked={Boolean(draft.priceFreezeEnabled)} onChange={(e) => updateDraft((p) => ({ ...p, priceFreezeEnabled: e.target.checked }))} />
                        <span>Mostrar contador de precios congelados</span>
                      </label>
                      <label className="live-customizer-field">
                        <span>Insignia del contador</span>
                        <input type="text" value={draft.priceFreezeTag} onChange={(e) => updateDraft((p) => ({ ...p, priceFreezeTag: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Descripción del contador</span>
                        <input type="text" value={draft.priceFreezeLabel} onChange={(e) => updateDraft((p) => ({ ...p, priceFreezeLabel: e.target.value }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Título sección destacadas</span>
                        <input type="text" value={draft.home.featuredTitlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, featuredTitlePrefix: e.target.value } }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Énfasis destacadas</span>
                        <input type="text" value={draft.home.featuredTitleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, featuredTitleEmphasis: e.target.value } }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Bajada destacadas</span>
                        <textarea rows="2" value={draft.home.featuredAside} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, featuredAside: e.target.value } }))} />
                      </label>
                    </div>

                    <div className="live-customizer-group">
                      <h3>Cómo comprar en 3 pasos</h3>
                      <label className="live-customizer-check">
                        <input type="checkbox" checked={draft.sections.showHowToBuy} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showHowToBuy: e.target.checked } }))} />
                        <span>Mostrar sección «Cómo comprar»</span>
                      </label>
                      {draft.home.howToBuySteps.map((step, idx) => (
                        <div className="live-customizer-subcard" key={idx}>
                          <label className="live-customizer-field">
                            <span>Paso {idx + 1} · Título</span>
                            <input
                              type="text"
                              value={step.title}
                              onChange={(e) => updateDraft((p) => {
                                const steps = [...p.home.howToBuySteps];
                                steps[idx] = { ...steps[idx], title: e.target.value };
                                return { ...p, home: { ...p.home, howToBuySteps: steps } };
                              })}
                            />
                          </label>
                          <label className="live-customizer-field">
                            <span>Paso {idx + 1} · Descripción</span>
                            <textarea
                              rows="2"
                              value={step.description}
                              onChange={(e) => updateDraft((p) => {
                                const steps = [...p.home.howToBuySteps];
                                steps[idx] = { ...steps[idx], description: e.target.value };
                                return { ...p, home: { ...p.home, howToBuySteps: steps } };
                              })}
                            />
                          </label>
                        </div>
                      ))}
                    </div>

                    <div className="live-customizer-group">
                      <h3>Franja de confianza</h3>
                      <label className="live-customizer-check">
                        <input type="checkbox" checked={Boolean(draft.sections.showTrustStrip)} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showTrustStrip: e.target.checked } }))} />
                        <span>Mostrar franja de confianza</span>
                      </label>
                      {draft.home.trustBarItems.map((item, idx) => (
                        <div className="live-customizer-subcard" key={idx}>
                          <label className="live-customizer-field">
                            <span>Insignia {idx + 1}</span>
                            <input
                              type="text"
                              value={item.badge}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.trustBarItems];
                                items[idx] = { ...items[idx], badge: e.target.value };
                                return { ...p, home: { ...p.home, trustBarItems: items } };
                              })}
                            />
                          </label>
                          <label className="live-customizer-field">
                            <span>Título {idx + 1}</span>
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.trustBarItems];
                                items[idx] = { ...items[idx], title: e.target.value };
                                return { ...p, home: { ...p.home, trustBarItems: items } };
                              })}
                            />
                          </label>
                          <label className="live-customizer-field">
                            <span>Detalle {idx + 1}</span>
                            <textarea
                              rows="2"
                              value={item.detail}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.trustBarItems];
                                items[idx] = { ...items[idx], detail: e.target.value };
                                return { ...p, home: { ...p.home, trustBarItems: items } };
                              })}
                            />
                          </label>
                          <label className="live-customizer-field">
                            <span>Enlace {idx + 1}</span>
                            <input
                              type="text"
                              placeholder="/catalogo.html"
                              value={item.href || ''}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.trustBarItems];
                                items[idx] = { ...items[idx], href: e.target.value };
                                return { ...p, home: { ...p.home, trustBarItems: items } };
                              })}
                            />
                          </label>
                        </div>
                      ))}
                    </div>

                    <div className="live-customizer-group">
                      <h3>Dudas frecuentes (FAQ)</h3>
                      <label className="live-customizer-check">
                        <input type="checkbox" checked={Boolean(draft.sections.showHomeFaq)} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showHomeFaq: e.target.checked } }))} />
                        <span>Mostrar preguntas frecuentes</span>
                      </label>
                      <label className="live-customizer-field">
                        <span>Eyebrow FAQ</span>
                        <input type="text" value={draft.home.faqEyebrow || ''} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, faqEyebrow: e.target.value } }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Título FAQ · inicio</span>
                        <input type="text" value={draft.home.faqTitlePrefix || ''} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, faqTitlePrefix: e.target.value } }))} />
                      </label>
                      <label className="live-customizer-field">
                        <span>Título FAQ · énfasis</span>
                        <input type="text" value={draft.home.faqTitleEmphasis || ''} onChange={(e) => updateDraft((p) => ({ ...p, home: { ...p.home, faqTitleEmphasis: e.target.value } }))} />
                      </label>
                      {draft.home.faqItems.map((faq, idx) => (
                        <div className="live-customizer-subcard" key={idx}>
                          <label className="live-customizer-field">
                            <span>Pregunta {idx + 1}</span>
                            <input
                              type="text"
                              value={faq.question}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.faqItems];
                                items[idx] = { ...items[idx], question: e.target.value };
                                return { ...p, home: { ...p.home, faqItems: items } };
                              })}
                            />
                          </label>
                          <label className="live-customizer-field">
                            <span>Respuesta {idx + 1}</span>
                            <textarea
                              rows="2"
                              value={faq.answer}
                              onChange={(e) => updateDraft((p) => {
                                const items = [...p.home.faqItems];
                                items[idx] = { ...items[idx], answer: e.target.value };
                                return { ...p, home: { ...p.home, faqItems: items } };
                              })}
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {currentPage === 'catalogo' && (
                  <div className="live-customizer-group">
                    <h3>Página Catálogo</h3>
                    <label className="live-customizer-field">
                      <span>Eyebrow</span>
                      <input type="text" value={draft.pages.catalogo.eyebrow} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, eyebrow: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título inicio</span>
                      <input type="text" value={draft.pages.catalogo.titlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, titlePrefix: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título énfasis</span>
                      <input type="text" value={draft.pages.catalogo.titleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, titleEmphasis: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Bajada (precios congelados)</span>
                      <textarea rows="2" value={draft.pages.catalogo.leadFrozen} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, leadFrozen: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Nota de precios</span>
                      <input type="text" value={draft.pages.catalogo.notePrefix} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, notePrefix: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-check">
                      <input type="checkbox" checked={draft.sections.showCatalogRecommender} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showCatalogRecommender: e.target.checked } }))} />
                      <span>Mostrar Asesor inteligente IA</span>
                    </label>
                    <label className="live-customizer-field">
                      <span>Título del asesor</span>
                      <input type="text" value={draft.pages.catalogo.recommenderTitle} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, catalogo: { ...p.pages.catalogo, recommenderTitle: e.target.value } } }))} />
                    </label>
                  </div>
                )}

                {currentPage === 'vivero' && (
                  <div className="live-customizer-group">
                    <h3>Página Álbum del Vivero</h3>
                    <label className="live-customizer-field">
                      <span>Eyebrow</span>
                      <input type="text" value={draft.pages.vivero.eyebrow} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, vivero: { ...p.pages.vivero, eyebrow: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título inicio</span>
                      <input type="text" value={draft.pages.vivero.titlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, vivero: { ...p.pages.vivero, titlePrefix: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título énfasis</span>
                      <input type="text" value={draft.pages.vivero.titleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, vivero: { ...p.pages.vivero, titleEmphasis: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Bajada</span>
                      <textarea rows="2" value={draft.pages.vivero.lead} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, vivero: { ...p.pages.vivero, lead: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Nota al pie del álbum</span>
                      <textarea rows="2" value={draft.pages.vivero.galleryNote} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, vivero: { ...p.pages.vivero, galleryNote: e.target.value } } }))} />
                    </label>
                  </div>
                )}

                {currentPage === 'juegos' && (
                  <div className="live-customizer-group">
                    <h3>Página Juegos</h3>
                    <label className="live-customizer-field">
                      <span>Eyebrow</span>
                      <input type="text" value={draft.pages.juegos.eyebrow} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, juegos: { ...p.pages.juegos, eyebrow: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título inicio</span>
                      <input type="text" value={draft.pages.juegos.titlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, juegos: { ...p.pages.juegos, titlePrefix: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Título énfasis</span>
                      <input type="text" value={draft.pages.juegos.titleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, juegos: { ...p.pages.juegos, titleEmphasis: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Bajada</span>
                      <textarea rows="2" value={draft.pages.juegos.lead} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, juegos: { ...p.pages.juegos, lead: e.target.value } } }))} />
                    </label>
                  </div>
                )}

                {currentPage === 'contacto' && (
                  <div className="live-customizer-group">
                    <h3>Página Contacto</h3>
                    <label className="live-customizer-field">
                      <span>Título portada</span>
                      <input type="text" value={draft.pages.contacto.titlePrefix} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, contacto: { ...p.pages.contacto, titlePrefix: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Énfasis portada</span>
                      <input type="text" value={draft.pages.contacto.titleEmphasis} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, contacto: { ...p.pages.contacto, titleEmphasis: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Texto tarjeta WhatsApp</span>
                      <textarea rows="2" value={draft.pages.contacto.cardBody} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, contacto: { ...p.pages.contacto, cardBody: e.target.value } } }))} />
                    </label>
                    <label className="live-customizer-field">
                      <span>Botón WhatsApp</span>
                      <input type="text" value={draft.pages.contacto.cardCtaLabel} onChange={(e) => updateDraft((p) => ({ ...p, pages: { ...p.pages, contacto: { ...p.pages.contacto, cardCtaLabel: e.target.value } } }))} />
                    </label>
                  </div>
                )}
              </>
            )}

            {activeTab === 'theme' && (
              <>
                <div className="live-customizer-group">
                  <h3>Campaña Estacional · Año Nuevo 2027 / Fiestas</h3>
                  <button
                    type="button"
                    className={isHolidayActive(draft) && draft.seasonal?.themeId === 'new-year' ? 'live-customizer-save' : 'live-customizer-btn-secondary'}
                    onClick={() => updateDraft((p) => ({
                      ...p,
                      seasonal: {
                        ...NEW_YEAR_SEASONAL_PRESET,
                        enabled: true,
                        themeId: 'new-year',
                        campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                        autoEndAt: Date.now() >= Date.parse(SEASONAL_AUTO_END_ISO) ? '' : SEASONAL_AUTO_END_ISO,
                      },
                    }))}
                  >
                    ✦ Activar Año Nuevo 2027 (1 clic)
                  </button>
                  <button
                    type="button"
                    className={isHolidayActive(draft) && draft.seasonal?.themeId === 'christmas' ? 'live-customizer-save' : 'live-customizer-btn-secondary'}
                    onClick={() => updateDraft((p) => ({
                      ...p,
                      seasonal: {
                        ...CHRISTMAS_SEASONAL_PRESET,
                        enabled: true,
                        themeId: 'christmas',
                        campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                        autoEndAt: Date.now() >= Date.parse(SEASONAL_AUTO_END_ISO) ? '' : SEASONAL_AUTO_END_ISO,
                      },
                    }))}
                  >
                    Modo Navidad (1 clic)
                  </button>
                  {isHolidayActive(draft) && (
                    <button
                      type="button"
                      className="live-customizer-btn-secondary"
                      onClick={() => updateDraft((p) => ({
                        ...p,
                        seasonal: {
                          ...p.seasonal,
                          enabled: false,
                          campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                        },
                      }))}
                    >
                      Apagar campaña estacional (1 clic)
                    </button>
                  )}
                  <label className="live-customizer-field">
                    <span>Tema estacional activo</span>
                    <select
                      value={draft.seasonal?.enabled === false ? 'none' : (draft.seasonal?.themeId || 'new-year')}
                      onChange={(e) => {
                        const nextTheme = e.target.value;
                        updateDraft((p) => ({
                          ...p,
                          seasonal: {
                            ...p.seasonal,
                            enabled: nextTheme !== 'none',
                            themeId: nextTheme,
                            campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                          },
                        }));
                      }}
                    >
                      <option value="new-year">Año Nuevo 2027 (Champán &amp; Yungas)</option>
                      <option value="christmas">Navidad Botánica</option>
                      <option value="none">Desactivado</option>
                    </select>
                  </label>
                  <label className="live-customizer-field">
                    <span>Apagado automático</span>
                    <select
                      value={typeof draft.seasonal?.autoEndAt === 'string' ? draft.seasonal.autoEndAt : SEASONAL_AUTO_END_ISO}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: {
                          ...p.seasonal,
                          autoEndAt: e.target.value,
                        },
                      }))}
                    >
                      <option value={SEASONAL_AUTO_END_ISO}>Automático tras Reyes · 08/01/2027 00:00 hs (ARG)</option>
                      <option value="">Manual · sin apagado automático</option>
                      {typeof draft.seasonal?.autoEndAt === 'string'
                        && draft.seasonal.autoEndAt !== ''
                        && draft.seasonal.autoEndAt !== SEASONAL_AUTO_END_ISO && (
                          <option value={draft.seasonal.autoEndAt}>Fecha personalizada ({draft.seasonal.autoEndAt})</option>
                      )}
                    </select>
                    <small>
                      {isSeasonalExpired({ seasonal: draft.seasonal })
                        ? 'Finalizada automáticamente tras el cierre configurado.'
                        : (draft.seasonal?.autoEndAt === ''
                          ? 'Modo manual: seguirá activa hasta que la apagues.'
                          : 'Activa hasta el 07/01/2027 23:59 hs (ARG).')}
                    </small>
                  </label>
                  <label className="live-customizer-check">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.seasonal?.enabled) && draft.seasonal?.themeId !== 'none'}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: {
                          ...p.seasonal,
                          enabled: e.target.checked,
                          themeId: e.target.checked && p.seasonal?.themeId === 'none' ? 'new-year' : (p.seasonal?.themeId || 'new-year'),
                          campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                        },
                      }))}
                    />
                    <span>Activar campaña estacional</span>
                  </label>
                  <label className="live-customizer-check">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.seasonal?.garlandEnabled)}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, garlandEnabled: e.target.checked },
                      }))}
                    />
                    <span>Mostrar guirnalda decorativa</span>
                  </label>
                  <label className="live-customizer-check">
                    <input
                      type="checkbox"
                      checked={draft.seasonal?.snowEnabled !== false}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, snowEnabled: e.target.checked },
                      }))}
                    />
                    <span>Destellos champán / nieve suave</span>
                  </label>
                  <label className="live-customizer-check">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.seasonal?.catalogGiftBadgeEnabled)}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, catalogGiftBadgeEnabled: e.target.checked },
                      }))}
                    />
                    <span>Etiqueta estacional en Catálogo</span>
                  </label>
                  <label className="live-customizer-check">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.seasonal?.cartGiftOptionEnabled)}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, cartGiftOptionEnabled: e.target.checked },
                      }))}
                    />
                    <span>Opción «Es para regalo» en Carrito</span>
                  </label>
                  <label className="live-customizer-field">
                    <span>Insignia de campaña</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.seasonal?.badge || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, badge: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Aviso en barra superior</span>
                    <input
                      type="text"
                      maxLength={160}
                      value={draft.seasonal?.announcementText || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, announcementText: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Eyebrow</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.seasonal?.eyebrow || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, eyebrow: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Titular · inicio</span>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.seasonal?.titlePrefix || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, titlePrefix: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Titular · énfasis</span>
                    <input
                      type="text"
                      maxLength={50}
                      value={draft.seasonal?.titleEmphasis || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, titleEmphasis: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Bajada principal</span>
                    <textarea
                      rows="2"
                      maxLength={280}
                      value={draft.seasonal?.lead || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, lead: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Nota de retiro y envíos</span>
                    <textarea
                      rows="2"
                      maxLength={200}
                      value={draft.seasonal?.deliveryNote || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, deliveryNote: e.target.value },
                      }))}
                    />
                  </label>
                  <label className="live-customizer-field">
                    <span>Mensaje WhatsApp para regalos</span>
                    <textarea
                      rows="2"
                      maxLength={260}
                      value={draft.seasonal?.whatsappGiftMessage || ''}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        seasonal: { ...p.seasonal, whatsappGiftMessage: e.target.value },
                      }))}
                    />
                  </label>
                </div>

                <div className="live-customizer-group">
                  <h3>Paletas botánicas</h3>
                  <div className="live-customizer-presets">
                    {Object.entries(THEME_PRESETS).map(([key, preset]) => (
                      <button
                        key={key}
                        type="button"
                        className={'live-customizer-preset' + (draft.theme.preset === key ? ' is-active' : '')}
                        onClick={() => applyThemePreset(key)}
                      >
                        <strong>{preset.label}</strong>
                        <div className="live-customizer-swatches" aria-hidden="true">
                          <span style={{ background: preset.primaryDark }} />
                          <span style={{ background: preset.accentLime }} />
                          <span style={{ background: preset.accentPrimary }} />
                          <span style={{ background: preset.paperBg }} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="live-customizer-group">
                  <h3>Colores individuales</h3>
                  <div className="live-customizer-colors">
                    {COLOR_FIELDS.map(([key, label]) => (
                      <label className="live-customizer-color" key={key}>
                        <span>{label}</span>
                        <input
                          type="color"
                          value={draft.theme[key]}
                          onChange={(e) => updateDraft((p) => ({
                            ...p,
                            theme: { ...p.theme, preset: 'custom', [key]: e.target.value },
                          }))}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="live-customizer-group">
                  <h3>Botones y espaciado</h3>
                  <label className="live-customizer-field">
                    <span>Estilo de botones</span>
                    <select
                      value={draft.theme.buttonRadius}
                      onChange={(e) => updateDraft((p) => ({ ...p, theme: { ...p.theme, buttonRadius: e.target.value } }))}
                    >
                      <option value="pill">Redondeado completo (Pill)</option>
                      <option value="rounded">Suave (12px)</option>
                      <option value="sharp">Editorial recto (4px)</option>
                    </select>
                  </label>
                  <label className="live-customizer-field">
                    <span>Densidad de secciones</span>
                    <select
                      value={draft.theme.density}
                      onChange={(e) => updateDraft((p) => ({ ...p, theme: { ...p.theme, density: e.target.value } }))}
                    >
                      <option value="compact">Compacta</option>
                      <option value="comfortable">Equilibrada (recomendada)</option>
                      <option value="spacious">Amplia</option>
                    </select>
                  </label>
                  <button type="button" className="live-customizer-btn-secondary" onClick={restoreThemeDefaults}>
                    Restaurar estética original
                  </button>
                </div>
              </>
            )}

            {activeTab === 'global' && (
              <>
                <div className="live-customizer-group">
                  <h3>Marca y Contacto</h3>
                  <label className="live-customizer-field">
                    <span>Nombre visible</span>
                    <input type="text" value={draft.storeName} onChange={(e) => updateDraft((p) => ({ ...p, storeName: e.target.value }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Subtítulo del logo</span>
                    <input type="text" value={draft.brandSubtitle} onChange={(e) => updateDraft((p) => ({ ...p, brandSubtitle: e.target.value }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>WhatsApp (dígitos)</span>
                    <input type="text" value={draft.whatsappNumber} onChange={(e) => updateDraft((p) => ({ ...p, whatsappNumber: e.target.value }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Teléfono visible</span>
                    <input type="text" value={draft.whatsappDisplay} onChange={(e) => updateDraft((p) => ({ ...p, whatsappDisplay: e.target.value }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Etiqueta botón flotante WhatsApp</span>
                    <input type="text" value={draft.floatingWhatsAppLabel} onChange={(e) => updateDraft((p) => ({ ...p, floatingWhatsAppLabel: e.target.value }))} />
                  </label>
                </div>

                <div className="live-customizer-group">
                  <h3>Barra superior y Visibilidad</h3>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.showAnnouncementBar} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showAnnouncementBar: e.target.checked } }))} />
                    <span>Mostrar barra superior de avisos</span>
                  </label>
                  <label className="live-customizer-field">
                    <span>Avisos (uno por línea)</span>
                    <textarea
                      rows="3"
                      value={(draft.announcementItems || []).join('\n')}
                      onChange={(e) => updateDraft((p) => ({
                        ...p,
                        announcementItems: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                      }))}
                    />
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.floatingWhatsAppEnabled} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, floatingWhatsAppEnabled: e.target.checked } }))} />
                    <span>Mostrar botón flotante de WhatsApp</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.showHeroProof} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showHeroProof: e.target.checked } }))} />
                    <span>Mostrar sello de confianza en portada</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={Boolean(draft.sections.showTrustStrip)} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showTrustStrip: e.target.checked } }))} />
                    <span>Mostrar franja de confianza</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.showSpeciesStrip} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showSpeciesStrip: e.target.checked } }))} />
                    <span>Mostrar franja «Buscá por especie»</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.showDirectory} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showDirectory: e.target.checked } }))} />
                    <span>Mostrar tarjetas de recorrido del vivero</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={Boolean(draft.sections.showHomeFaq)} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showHomeFaq: e.target.checked } }))} />
                    <span>Mostrar dudas frecuentes (FAQ)</span>
                  </label>
                  <label className="live-customizer-check">
                    <input type="checkbox" checked={draft.sections.showVisitCounter} onChange={(e) => updateDraft((p) => ({ ...p, sections: { ...p.sections, showVisitCounter: e.target.checked } }))} />
                    <span>Mostrar contador de visitas en el pie</span>
                  </label>
                </div>

                <div className="live-customizer-group">
                  <h3>Menú, Carrito y Pie</h3>
                  <label className="live-customizer-field">
                    <span>Texto «Sin cobro en la web» del carrito</span>
                    <input type="text" value={draft.cart.noOnlineChargeBadge} onChange={(e) => updateDraft((p) => ({ ...p, cart: { ...p.cart, noOnlineChargeBadge: e.target.value } }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Reaseguro de pago y entrega</span>
                    <input type="text" value={draft.cart.paymentReassurance || ''} onChange={(e) => updateDraft((p) => ({ ...p, cart: { ...p.cart, paymentReassurance: e.target.value } }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Frase del pie de página</span>
                    <textarea rows="2" value={draft.footer.tagline} onChange={(e) => updateDraft((p) => ({ ...p, footer: { ...p.footer, tagline: e.target.value } }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Título consulta en el pie (CTA)</span>
                    <input type="text" maxLength={90} value={draft.footer.ctaTitle || ''} onChange={(e) => updateDraft((p) => ({ ...p, footer: { ...p.footer, ctaTitle: e.target.value } }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>Mensaje WhatsApp del pie</span>
                    <textarea rows="2" maxLength={260} value={draft.footer.ctaMessage || ''} onChange={(e) => updateDraft((p) => ({ ...p, footer: { ...p.footer, ctaMessage: e.target.value } }))} />
                  </label>
                  <label className="live-customizer-field">
                    <span>URL firma desarrollo (opcional)</span>
                    <input type="text" placeholder="/smlich.html o https://... (opcional)" value={draft.footer.developerUrl || ''} onChange={(e) => updateDraft((p) => ({ ...p, footer: { ...p.footer, developerUrl: e.target.value } }))} />
                  </label>
                </div>
              </>
            )}

            {activeTab === 'admin' && (
              <div className="live-customizer-group">
                <h3>Panel completo de administración</h3>
                <p style={{ margin: 0, fontSize: '12.5px', color: '#3c594b' }}>
                  Para cargar nuevas plantas, cambiar precios, subir fotos al álbum o gestionar pedidos y el juego, abrí el panel completo:
                </p>
                <div className="live-customizer-links">
                  <a href="/admin.html">Abrir Panel Admin completo ↗</a>
                  <button type="button" className="live-customizer-btn-secondary" onClick={restoreAllDefaults}>
                    Restaurar textos y estética predeterminados
                  </button>
                </div>
              </div>
            )}
          </div>

          {status && (
            <div className={'live-customizer-status is-' + status.type} role="status">
              {status.text}
            </div>
          )}

          <footer className="live-customizer-foot">
            <button type="button" className="live-customizer-save" disabled={isSaving} onClick={handleSave}>
              {isSaving ? 'Publicando…' : 'Guardar y publicar'}
            </button>
            <button type="button" className="live-customizer-btn-secondary" onClick={handleDiscard}>
              Descartar
            </button>
          </footer>
        </aside>
      )}
    </>
  );
}
