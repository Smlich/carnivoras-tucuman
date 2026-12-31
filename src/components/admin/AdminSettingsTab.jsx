import { useEffect, useState } from 'react';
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

const SUB_TABS = [
  { id: 'negocio', label: 'Negocio y Redes' },
  { id: 'fiestas', label: 'Campaña 2027 / Fiestas' },
  { id: 'estetica', label: 'Estética y Colores' },
  { id: 'barras', label: 'Barras y Menú' },
  { id: 'portada', label: 'Portada y Pasos' },
  { id: 'paginas', label: 'Páginas Internas' },
  { id: 'carrito', label: 'Carrito y Pie' },
  { id: 'secciones', label: 'Destacadas y Visibilidad' },
];

const COLOR_FIELDS = [
  ['primaryDark', 'Fondo oscuro (Hero / Footer)'],
  ['primaryCanopy', 'Canopy / Tarjeta oscura'],
  ['accentLime', 'Acento lima / Botón primario'],
  ['accentPrimary', 'Verde principal'],
  ['accentCrimson', 'Acento carmesí / Detalles'],
  ['paperBg', 'Papel de fondo claro'],
  ['surfaceBg', 'Fondo de tarjetas'],
  ['inkColor', 'Texto principal'],
];

export default function AdminSettingsTab({ settings, products, gallery = [], onChanged, onStatus }) {
  const [form, setForm] = useState(() => mergeSiteSettings(settings));
  const [subTab, setSubTab] = useState('negocio');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(mergeSiteSettings(settings));
  }, [settings]);

  function toggleFeatured(productId) {
    setForm((current) => {
      const exists = current.featuredProductIds.includes(productId);
      if (exists && current.featuredProductIds.length === 1) return current;
      const nextIds = exists
        ? current.featuredProductIds.filter((id) => id !== productId)
        : [...current.featuredProductIds, productId].slice(0, 8);
      return { ...current, featuredProductIds: nextIds };
    });
  }

  function applyThemePreset(presetKey) {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    setForm((current) => ({
      ...current,
      theme: {
        ...current.theme,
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

  function updateSeasonal(patch) {
    setForm((current) => {
      const merged = mergeSiteSettings(current);
      return {
        ...merged,
        seasonal: {
          ...merged.seasonal,
          ...patch,
        },
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const mergedForm = mergeSiteSettings(form);
      const cleanAnnouncements = (mergedForm.announcementItems || []).map((item) => String(item).trim()).filter(Boolean);
      const saved = await saveAdminSettings({
        ...mergedForm,
        announcementItems: cleanAnnouncements.length > 0 ? cleanAnnouncements : ['Vivero botánico · ' + mergedForm.city],
      });
      setForm(mergeSiteSettings(saved));
      onStatus({ type: 'success', text: 'Toda la configuración estética, textos y secciones fueron guardados.' });
      await onChanged();
    } catch (error) {
      onStatus({ type: 'error', text: error.message });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="admin-form admin-settings-stack" onSubmit={handleSubmit}>
      <div className="admin-subtabs" role="tablist" aria-label="Categorías de personalización">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            className={'admin-subtab' + (subTab === tab.id ? ' is-active' : '')}
            onClick={() => setSubTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'negocio' && (
        <section className="admin-panel">
          <h2>Negocio, WhatsApp y Redes</h2>
          <div className="admin-grid-3">
            <label className="admin-field">
              <span>Nombre visible</span>
              <input type="text" required value={form.storeName} onChange={(e) => setForm((c) => ({ ...c, storeName: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>Subtítulo del logo</span>
              <input type="text" required value={form.brandSubtitle || ''} onChange={(e) => setForm((c) => ({ ...c, brandSubtitle: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>Ciudad</span>
              <input type="text" required value={form.city} onChange={(e) => setForm((c) => ({ ...c, city: e.target.value }))} />
            </label>
          </div>
          <div className="admin-grid-2">
            <label className="admin-field">
              <span>Número WhatsApp (solo dígitos, ej. 5493816168898)</span>
              <input type="text" required pattern="[0-9]{8,16}" value={form.whatsappNumber} onChange={(e) => setForm((c) => ({ ...c, whatsappNumber: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>Teléfono visible</span>
              <input type="text" required value={form.whatsappDisplay} onChange={(e) => setForm((c) => ({ ...c, whatsappDisplay: e.target.value }))} />
            </label>
          </div>
          <div className="admin-grid-2">
            <label className="admin-field">
              <span>Mensaje predeterminado al abrir WhatsApp</span>
              <input type="text" required value={form.whatsappDefaultMessage || ''} onChange={(e) => setForm((c) => ({ ...c, whatsappDefaultMessage: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>Etiqueta botón flotante de WhatsApp</span>
              <input type="text" required value={form.floatingWhatsAppLabel || ''} onChange={(e) => setForm((c) => ({ ...c, floatingWhatsAppLabel: e.target.value }))} />
            </label>
          </div>
          <div className="admin-grid-3">
            <label className="admin-field">
              <span>Usuario Instagram</span>
              <input type="text" required value={form.instagramHandle} onChange={(e) => setForm((c) => ({ ...c, instagramHandle: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>URL Instagram</span>
              <input type="text" required value={form.instagramUrl} onChange={(e) => setForm((c) => ({ ...c, instagramUrl: e.target.value }))} />
            </label>
            <label className="admin-field">
              <span>URL Facebook (opcional)</span>
              <input type="text" value={form.facebookUrl || ''} onChange={(e) => setForm((c) => ({ ...c, facebookUrl: e.target.value }))} />
            </label>
          </div>
        </section>
      )}

      {subTab === 'fiestas' && (() => {
        const seasonal = mergeSiteSettings(form).seasonal;
        const holidayOn = isHolidayActive({ seasonal });
        return (
          <section className="admin-panel">
            <div className="admin-panel__head">
              <div>
                <h2>Campaña Estacional · Año Nuevo 2027 / Fiestas</h2>
                <p>Alterná en un clic entre Año Nuevo 2027, Navidad Botánica o desactivá la campaña estacional.</p>
              </div>
              <button
                type="button"
                className="admin-btn-secondary"
                onClick={() => updateSeasonal({ ...NEW_YEAR_SEASONAL_PRESET })}
              >
                Restaurar textos 2027
              </button>
            </div>

            <div className="admin-form-actions">
              <button
                type="button"
                className={holidayOn && seasonal.themeId === 'new-year' ? 'button button--dark' : 'admin-btn-secondary'}
                onClick={() => updateSeasonal({
                  ...NEW_YEAR_SEASONAL_PRESET,
                  enabled: true,
                  themeId: 'new-year',
                  campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                  autoEndAt: Date.now() >= Date.parse(SEASONAL_AUTO_END_ISO) ? '' : SEASONAL_AUTO_END_ISO,
                })}
              >
                ✦ Activar Año Nuevo 2027 (1 clic)
              </button>
              <button
                type="button"
                className={holidayOn && seasonal.themeId === 'christmas' ? 'button button--dark' : 'admin-btn-secondary'}
                onClick={() => updateSeasonal({
                  ...CHRISTMAS_SEASONAL_PRESET,
                  enabled: true,
                  themeId: 'christmas',
                  campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                  autoEndAt: Date.now() >= Date.parse(SEASONAL_AUTO_END_ISO) ? '' : SEASONAL_AUTO_END_ISO,
                })}
              >
                Modo Navidad (1 clic)
              </button>
              {holidayOn && (
                <button
                  type="button"
                  className="admin-btn-danger"
                  onClick={() => updateSeasonal({
                    enabled: false,
                    campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                  })}
                >
                  Apagar campaña estacional (1 clic)
                </button>
              )}
              <small>Luego hacé clic en «Guardar toda la configuración del sitio» para publicar el cambio.</small>
            </div>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Tema estacional activo</span>
                <select
                  value={seasonal.enabled === false ? 'none' : (seasonal.themeId || 'new-year')}
                  onChange={(e) => {
                    const nextTheme = e.target.value;
                    if (nextTheme === 'none') {
                      updateSeasonal({
                        enabled: false,
                        themeId: 'none',
                        campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                      });
                    } else {
                      updateSeasonal({
                        enabled: true,
                        themeId: nextTheme,
                        campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                      });
                    }
                  }}
                >
                  <option value="new-year">Año Nuevo 2027 (Champán &amp; Yungas)</option>
                  <option value="christmas">Navidad Botánica</option>
                  <option value="none">Desactivado</option>
                </select>
              </label>
              <label className="admin-field">
                <span>Apagado automático</span>
                <select
                  value={typeof seasonal.autoEndAt === 'string' ? seasonal.autoEndAt : SEASONAL_AUTO_END_ISO}
                  onChange={(e) => updateSeasonal({ autoEndAt: e.target.value })}
                >
                  <option value={SEASONAL_AUTO_END_ISO}>Automático tras Reyes · 08/01/2027 00:00 hs (ARG)</option>
                  <option value="">Manual · sin apagado automático</option>
                  {typeof seasonal.autoEndAt === 'string'
                    && seasonal.autoEndAt !== ''
                    && seasonal.autoEndAt !== SEASONAL_AUTO_END_ISO && (
                      <option value={seasonal.autoEndAt}>Fecha personalizada ({seasonal.autoEndAt})</option>
                  )}
                </select>
                <small>
                  {isSeasonalExpired({ seasonal })
                    ? 'Finalizada automáticamente tras el cierre configurado.'
                    : (seasonal.autoEndAt === ''
                      ? 'Modo manual: seguirá activa hasta que la apagues.'
                      : 'Activa hasta el 07/01/2027 23:59 hs (ARG).')}
                </small>
              </label>
            </div>

            <div className="admin-featured-grid">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(seasonal.enabled) && seasonal.themeId !== 'none'}
                  onChange={(e) => updateSeasonal({
                    enabled: e.target.checked,
                    themeId: e.target.checked && seasonal.themeId === 'none' ? 'new-year' : (seasonal.themeId || 'new-year'),
                    campaignEpoch: SEASONAL_CAMPAIGN_EPOCH,
                  })}
                />
                <span>Activar campaña estacional</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(seasonal.garlandEnabled)}
                  onChange={(e) => updateSeasonal({ garlandEnabled: e.target.checked })}
                />
                <span>Mostrar guirnalda decorativa</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={seasonal.snowEnabled !== false}
                  onChange={(e) => updateSeasonal({ snowEnabled: e.target.checked })}
                />
                <span>Destellos champán / nieve suave</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(seasonal.catalogGiftBadgeEnabled)}
                  onChange={(e) => updateSeasonal({ catalogGiftBadgeEnabled: e.target.checked })}
                />
                <span>Etiqueta estacional en Catálogo</span>
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(seasonal.cartGiftOptionEnabled)}
                  onChange={(e) => updateSeasonal({ cartGiftOptionEnabled: e.target.checked })}
                />
                <span>Opción «Es para regalo» en Carrito</span>
              </label>
            </div>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Insignia de campaña</span>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={seasonal.badge}
                  onChange={(e) => updateSeasonal({ badge: e.target.value })}
                />
              </label>
              <label className="admin-field">
                <span>Eyebrow de portada</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={seasonal.eyebrow}
                  onChange={(e) => updateSeasonal({ eyebrow: e.target.value })}
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Texto para barra superior de avisos</span>
              <input
                type="text"
                required
                maxLength={160}
                value={seasonal.announcementText}
                onChange={(e) => updateSeasonal({ announcementText: e.target.value })}
              />
            </label>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Titular · inicio</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={seasonal.titlePrefix}
                  onChange={(e) => updateSeasonal({ titlePrefix: e.target.value })}
                />
              </label>
              <label className="admin-field">
                <span>Titular · énfasis</span>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={seasonal.titleEmphasis}
                  onChange={(e) => updateSeasonal({ titleEmphasis: e.target.value })}
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Bajada principal</span>
              <textarea
                rows="2"
                required
                maxLength={280}
                value={seasonal.lead}
                onChange={(e) => updateSeasonal({ lead: e.target.value })}
              />
            </label>

            <label className="admin-field">
              <span>Nota de retiro y envíos</span>
              <textarea
                rows="2"
                required
                maxLength={200}
                value={seasonal.deliveryNote}
                onChange={(e) => updateSeasonal({ deliveryNote: e.target.value })}
              />
            </label>

            <label className="admin-field">
              <span>Mensaje WhatsApp para regalos</span>
              <textarea
                rows="2"
                required
                maxLength={260}
                value={seasonal.whatsappGiftMessage}
                onChange={(e) => updateSeasonal({ whatsappGiftMessage: e.target.value })}
              />
            </label>
          </section>
        );
      })()}

      {subTab === 'estetica' && (
        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <h2>Estética, Paleta y Densidad</h2>
              <p>Elegí un estilo botánico prearmado o ajustá cada color y forma de botón.</p>
            </div>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => setForm((c) => ({ ...c, theme: { ...defaultSiteSettings.theme } }))}
            >
              Restaurar diseño original
            </button>
          </div>

          <div className="admin-theme-presets">
            {Object.entries(THEME_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                className={'admin-theme-preset' + (form.theme.preset === key ? ' is-active' : '')}
                onClick={() => applyThemePreset(key)}
              >
                <strong>{preset.label}</strong>
                <div className="admin-theme-swatches" aria-hidden="true">
                  <span style={{ background: preset.primaryDark }} />
                  <span style={{ background: preset.accentLime }} />
                  <span style={{ background: preset.accentPrimary }} />
                  <span style={{ background: preset.accentCrimson }} />
                  <span style={{ background: preset.paperBg }} />
                </div>
              </button>
            ))}
          </div>

          <div className="admin-color-grid">
            {COLOR_FIELDS.map(([key, label]) => (
              <label className="admin-color-field" key={key}>
                <span>{label}</span>
                <div>
                  <code>{form.theme[key]}</code>
                  <input
                    type="color"
                    value={form.theme[key]}
                    onChange={(e) => setForm((c) => ({
                      ...c,
                      theme: { ...c.theme, preset: 'custom', [key]: e.target.value },
                    }))}
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="admin-grid-2">
            <label className="admin-field">
              <span>Forma de botones y filtros</span>
              <select
                value={form.theme.buttonRadius}
                onChange={(e) => setForm((c) => ({ ...c, theme: { ...c.theme, buttonRadius: e.target.value } }))}
              >
                <option value="pill">Redondeado completo (Pill)</option>
                <option value="rounded">Suave (12px)</option>
                <option value="sharp">Editorial recto (4px)</option>
              </select>
            </label>
            <label className="admin-field">
              <span>Densidad de espacios y tarjetas</span>
              <select
                value={form.theme.density}
                onChange={(e) => setForm((c) => ({ ...c, theme: { ...c.theme, density: e.target.value } }))}
              >
                <option value="compact">Compacta</option>
                <option value="comfortable">Equilibrada (recomendada)</option>
                <option value="spacious">Amplia</option>
              </select>
            </label>
          </div>
        </section>
      )}

      {subTab === 'barras' && (
        <>
          <section className="admin-panel">
            <h2>Barra superior de avisos y Banner de prueba</h2>
            <label className="admin-checkbox">
              <input type="checkbox" checked={Boolean(form.sections.showAnnouncementBar)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showAnnouncementBar: e.target.checked } }))} />
              <span>Mostrar barra superior oscura con mensajes cortos del vivero</span>
            </label>
            <label className="admin-field">
              <span>Mensajes de la barra superior (uno por línea)</span>
              <textarea
                rows="3"
                value={(form.announcementItems || []).join('\n')}
                onChange={(e) => setForm((c) => ({
                  ...c,
                  announcementItems: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                }))}
              />
            </label>
            <label className="admin-checkbox">
              <input type="checkbox" checked={Boolean(form.showPreviewBanner)} onChange={(e) => setForm((c) => ({ ...c, showPreviewBanner: e.target.checked }))} />
              <span>Mostrar banner superior de aviso especial (ej. envíos o mantenimiento)</span>
            </label>
            <label className="admin-field">
              <span>Texto del banner especial</span>
              <input type="text" required value={form.previewBannerText} onChange={(e) => setForm((c) => ({ ...c, previewBannerText: e.target.value }))} />
            </label>
          </section>

          <section className="admin-panel">
            <h2>Etiquetas del menú principal</h2>
            <div className="admin-grid-3">
              {Object.entries(form.navLabels).map(([key, val]) => (
                <label className="admin-field" key={key}>
                  <span>Enlace «{key}»</span>
                  <input
                    type="text"
                    required
                    value={val}
                    onChange={(e) => setForm((c) => ({ ...c, navLabels: { ...c.navLabels, [key]: e.target.value } }))}
                  />
                </label>
              ))}
            </div>
          </section>
        </>
      )}

      {subTab === 'portada' && (
        <>
          <section className="admin-panel">
            <h2>Portada (Hero), Imagen principal y Contador de Precios</h2>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Etiqueta superior (eyebrow)</span>
                <input type="text" required value={form.heroEyebrow} onChange={(e) => setForm((c) => ({ ...c, heroEyebrow: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Título del botón «?»</span>
                <input type="text" required value={form.heroLatInfoTitle} onChange={(e) => setForm((c) => ({ ...c, heroLatInfoTitle: e.target.value }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Explicación al abrir «?»</span>
              <textarea rows="2" required value={form.heroLatInfoText} onChange={(e) => setForm((c) => ({ ...c, heroLatInfoText: e.target.value }))} />
            </label>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Titular · inicio</span>
                <input type="text" required value={form.heroTitlePrefix} onChange={(e) => setForm((c) => ({ ...c, heroTitlePrefix: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Palabra destacada</span>
                <input type="text" required value={form.heroTitleEmphasis} onChange={(e) => setForm((c) => ({ ...c, heroTitleEmphasis: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Titular · cierre</span>
                <input type="text" value={form.heroTitleSuffix} onChange={(e) => setForm((c) => ({ ...c, heroTitleSuffix: e.target.value }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Eslogan principal</span>
              <textarea rows="2" required value={form.heroLead} onChange={(e) => setForm((c) => ({ ...c, heroLead: e.target.value }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Botón principal (Catálogo)</span>
                <input type="text" required value={form.heroPrimaryCtaLabel || ''} onChange={(e) => setForm((c) => ({ ...c, heroPrimaryCtaLabel: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Botón secundario (Cuidados)</span>
                <input type="text" required value={form.heroSecondaryCtaLabel || ''} onChange={(e) => setForm((c) => ({ ...c, heroSecondaryCtaLabel: e.target.value }))} />
              </label>
            </div>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Sello · etiqueta corta</span>
                <input type="text" required value={form.heroProofTag || ''} onChange={(e) => setForm((c) => ({ ...c, heroProofTag: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Sello · título</span>
                <input type="text" required value={form.heroProofTitle || ''} onChange={(e) => setForm((c) => ({ ...c, heroProofTitle: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Sello · subtítulo</span>
                <input type="text" required value={form.heroProofSubtitle || ''} onChange={(e) => setForm((c) => ({ ...c, heroProofSubtitle: e.target.value }))} />
              </label>
            </div>

            <div className="admin-grid-2">
              {gallery.length > 0 && (
                <label className="admin-field">
                  <span>Foto del álbum para la portada</span>
                  <select
                    value={gallery.some((g) => g.src === form.heroImage) ? form.heroImage : '__custom'}
                    onChange={(e) => {
                      if (e.target.value === '__custom') return;
                      const chosen = gallery.find((g) => g.src === e.target.value);
                      setForm((c) => ({
                        ...c,
                        heroImage: e.target.value,
                        heroImageAlt: chosen?.alt || c.heroImageAlt,
                        heroPlateCaption: chosen?.title ? `${chosen.title} · Vivero Tucumán` : c.heroPlateCaption,
                      }));
                    }}
                  >
                    {gallery.map((g) => (
                      <option key={g.id} value={g.src}>{g.label} — {g.title}</option>
                    ))}
                    {!gallery.some((g) => g.src === form.heroImage) && (
                      <option value="__custom">URL personalizada</option>
                    )}
                  </select>
                </label>
              )}
              <label className="admin-field">
                <span>URL de la imagen principal</span>
                <input type="text" required value={form.heroImage || ''} onChange={(e) => setForm((c) => ({ ...c, heroImage: e.target.value }))} />
              </label>
            </div>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Alt SEO de la foto</span>
                <input type="text" required value={form.heroImageAlt || ''} onChange={(e) => setForm((c) => ({ ...c, heroImageAlt: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Código de lámina</span>
                <input type="text" required value={form.heroPlateCode || ''} onChange={(e) => setForm((c) => ({ ...c, heroPlateCode: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Pie de lámina</span>
                <input type="text" required value={form.heroPlateCaption || ''} onChange={(e) => setForm((c) => ({ ...c, heroPlateCaption: e.target.value }))} />
              </label>
            </div>

            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Insignia del contador</span>
                <input type="text" required value={form.priceFreezeTag} onChange={(e) => setForm((c) => ({ ...c, priceFreezeTag: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Descripción del contador</span>
                <input type="text" required value={form.priceFreezeLabel} onChange={(e) => setForm((c) => ({ ...c, priceFreezeLabel: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Fecha base (AAAA-MM-DD)</span>
                <input type="date" required value={form.priceFreezeStartDate} onChange={(e) => setForm((c) => ({ ...c, priceFreezeStartDate: e.target.value }))} />
              </label>
            </div>
            <label className="admin-checkbox">
              <input type="checkbox" checked={Boolean(form.priceFreezeEnabled)} onChange={(e) => setForm((c) => ({ ...c, priceFreezeEnabled: e.target.checked }))} />
              <span>Mostrar contador en vivo de precios congelados</span>
            </label>
          </section>

          <section className="admin-panel">
            <h2>Sección «Cómo comprar en 3 pasos», Franja de confianza y Preguntas frecuentes</h2>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Eyebrow destacadas</span>
                <input type="text" required value={form.home.featuredEyebrow} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, featuredEyebrow: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Título destacadas</span>
                <input type="text" required value={form.home.featuredTitlePrefix} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, featuredTitlePrefix: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Énfasis destacadas</span>
                <input type="text" required value={form.home.featuredTitleEmphasis} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, featuredTitleEmphasis: e.target.value } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Bajada de destacadas</span>
              <textarea rows="2" required value={form.home.featuredAside} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, featuredAside: e.target.value } }))} />
            </label>
            <div className="admin-grid-3">
              {form.home.howToBuySteps.map((step, idx) => (
                <div className="admin-subcard" key={idx}>
                  <label className="admin-field">
                    <span>Paso {idx + 1} · Título</span>
                    <input
                      type="text"
                      required
                      value={step.title}
                      onChange={(e) => setForm((c) => {
                        const steps = [...c.home.howToBuySteps];
                        steps[idx] = { ...steps[idx], title: e.target.value };
                        return { ...c, home: { ...c.home, howToBuySteps: steps } };
                      })}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Paso {idx + 1} · Descripción</span>
                    <textarea
                      rows="2"
                      required
                      value={step.description}
                      onChange={(e) => setForm((c) => {
                        const steps = [...c.home.howToBuySteps];
                        steps[idx] = { ...steps[idx], description: e.target.value };
                        return { ...c, home: { ...c.home, howToBuySteps: steps } };
                      })}
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="admin-panel__head" style={{ marginTop: '14px', marginBottom: 0 }}>
              <div>
                <h3>Franja de confianza (Trust Strip)</h3>
                <p>Hasta 6 puntos cortos de garantía y respaldo en la portada.</p>
              </div>
              {form.home.trustBarItems.length < 6 && (
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setForm((c) => ({
                    ...c,
                    home: {
                      ...c.home,
                      trustBarItems: [
                        ...c.home.trustBarItems,
                        { badge: 'VIVERO', title: 'Nuevo beneficio', detail: 'Explicación breve del respaldo para tu compra.', href: '' },
                      ],
                    },
                  }))}
                >
                  + Agregar tarjeta
                </button>
              )}
            </div>
            <div className="admin-grid-2">
              {form.home.trustBarItems.map((item, idx) => (
                <div className="admin-subcard" key={idx}>
                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span>Insignia {idx + 1}</span>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={item.badge}
                        onChange={(e) => setForm((c) => {
                          const items = [...c.home.trustBarItems];
                          items[idx] = { ...items[idx], badge: e.target.value };
                          return { ...c, home: { ...c.home, trustBarItems: items } };
                        })}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Título {idx + 1}</span>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={item.title}
                        onChange={(e) => setForm((c) => {
                          const items = [...c.home.trustBarItems];
                          items[idx] = { ...items[idx], title: e.target.value };
                          return { ...c, home: { ...c.home, trustBarItems: items } };
                        })}
                      />
                    </label>
                  </div>
                  <label className="admin-field">
                    <span>Detalle {idx + 1}</span>
                    <textarea
                      rows="2"
                      required
                      maxLength={160}
                      value={item.detail}
                      onChange={(e) => setForm((c) => {
                        const items = [...c.home.trustBarItems];
                        items[idx] = { ...items[idx], detail: e.target.value };
                        return { ...c, home: { ...c.home, trustBarItems: items } };
                      })}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Enlace {idx + 1} (opcional)</span>
                    <input
                      type="text"
                      placeholder="/catalogo.html"
                      value={item.href || ''}
                      onChange={(e) => setForm((c) => {
                        const items = [...c.home.trustBarItems];
                        items[idx] = { ...items[idx], href: e.target.value };
                        return { ...c, home: { ...c.home, trustBarItems: items } };
                      })}
                    />
                  </label>
                  {form.home.trustBarItems.length > 1 && (
                    <button
                      type="button"
                      className="admin-btn-danger"
                      onClick={() => setForm((c) => ({
                        ...c,
                        home: {
                          ...c.home,
                          trustBarItems: c.home.trustBarItems.filter((_, i) => i !== idx),
                        },
                      }))}
                    >
                      Quitar tarjeta
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="admin-panel__head" style={{ marginTop: '14px', marginBottom: 0 }}>
              <div>
                <h3>Preguntas frecuentes (FAQ) en portada</h3>
                <p>Resuelve objeciones de pago, envío y cuidados antes de ir al carrito.</p>
              </div>
              {form.home.faqItems.length < 8 && (
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setForm((c) => ({
                    ...c,
                    home: {
                      ...c.home,
                      faqItems: [
                        ...c.home.faqItems,
                        { question: '¿Nueva pregunta frecuente?', answer: 'Respuesta clara y breve para ayudar al comprador.' },
                      ],
                    },
                  }))}
                >
                  + Agregar pregunta
                </button>
              )}
            </div>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Eyebrow FAQ</span>
                <input type="text" required value={form.home.faqEyebrow || ''} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, faqEyebrow: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Título FAQ · inicio</span>
                <input type="text" required value={form.home.faqTitlePrefix || ''} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, faqTitlePrefix: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Título FAQ · énfasis</span>
                <input type="text" required value={form.home.faqTitleEmphasis || ''} onChange={(e) => setForm((c) => ({ ...c, home: { ...c.home, faqTitleEmphasis: e.target.value } }))} />
              </label>
            </div>
            <div className="admin-grid-2">
              {form.home.faqItems.map((faq, idx) => (
                <div className="admin-subcard" key={idx}>
                  <label className="admin-field">
                    <span>Pregunta {idx + 1}</span>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={faq.question}
                      onChange={(e) => setForm((c) => {
                        const items = [...c.home.faqItems];
                        items[idx] = { ...items[idx], question: e.target.value };
                        return { ...c, home: { ...c.home, faqItems: items } };
                      })}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Respuesta {idx + 1}</span>
                    <textarea
                      rows="3"
                      required
                      maxLength={400}
                      value={faq.answer}
                      onChange={(e) => setForm((c) => {
                        const items = [...c.home.faqItems];
                        items[idx] = { ...items[idx], answer: e.target.value };
                        return { ...c, home: { ...c.home, faqItems: items } };
                      })}
                    />
                  </label>
                  {form.home.faqItems.length > 1 && (
                    <button
                      type="button"
                      className="admin-btn-danger"
                      onClick={() => setForm((c) => ({
                        ...c,
                        home: {
                          ...c.home,
                          faqItems: c.home.faqItems.filter((_, i) => i !== idx),
                        },
                      }))}
                    >
                      Quitar pregunta
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Opiniones en Google (Portada)</h2>
              {(form.home.googleReviews?.items || []).length < 6 && (
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setForm((c) => {
                    const current = c.home.googleReviews || {};
                    const items = Array.isArray(current.items) ? current.items : [];
                    return {
                      ...c,
                      home: {
                        ...c.home,
                        googleReviews: {
                          ...current,
                          items: [
                            ...items,
                            { author: 'Cliente de Google', rating: 5, quote: '', meta: 'Opinión en Google Maps' },
                          ],
                        },
                      },
                    };
                  })}
                >
                  + Agregar reseña
                </button>
              )}
            </div>
            <p className="admin-hint">
              Solo visual (no emite JSON-LD Review/AggregateRating en productos para cumplir las políticas de Google).
            </p>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Puntuación (ej. 5,0)</span>
                <input
                  type="text"
                  maxLength={10}
                  value={form.home.googleReviews?.ratingScore || '5,0'}
                  onChange={(e) => setForm((c) => ({
                    ...c,
                    home: { ...c.home, googleReviews: { ...c.home.googleReviews, ratingScore: e.target.value } },
                  }))}
                />
              </label>
              <label className="admin-field">
                <span>Cantidad total de opiniones</span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={form.home.googleReviews?.reviewCount ?? 0}
                  onChange={(e) => setForm((c) => ({
                    ...c,
                    home: { ...c.home, googleReviews: { ...c.home.googleReviews, reviewCount: Number(e.target.value) || 0 } },
                  }))}
                />
              </label>
            </div>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>URL para dejar reseña en Google</span>
                <input
                  type="url"
                  value={form.home.googleReviews?.reviewUrl || ''}
                  onChange={(e) => setForm((c) => ({
                    ...c,
                    home: { ...c.home, googleReviews: { ...c.home.googleReviews, reviewUrl: e.target.value } },
                  }))}
                />
              </label>
              <label className="admin-field">
                <span>URL de ficha / opiniones en Google Maps</span>
                <input
                  type="url"
                  value={form.home.googleReviews?.mapsUrl || ''}
                  onChange={(e) => setForm((c) => ({
                    ...c,
                    home: { ...c.home, googleReviews: { ...c.home.googleReviews, mapsUrl: e.target.value } },
                  }))}
                />
              </label>
            </div>
            <div className="admin-stack-sm">
              {(form.home.googleReviews?.items || []).map((review, idx) => (
                <div className="admin-repeat-row" key={idx}>
                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span>Autor #{idx + 1}</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={review.author}
                        onChange={(e) => setForm((c) => {
                          const items = [...(c.home.googleReviews?.items || [])];
                          items[idx] = { ...items[idx], author: e.target.value };
                          return { ...c, home: { ...c.home, googleReviews: { ...c.home.googleReviews, items } } };
                        })}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Etiqueta / fecha</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={review.meta || ''}
                        onChange={(e) => setForm((c) => {
                          const items = [...(c.home.googleReviews?.items || [])];
                          items[idx] = { ...items[idx], meta: e.target.value };
                          return { ...c, home: { ...c.home, googleReviews: { ...c.home.googleReviews, items } } };
                        })}
                      />
                    </label>
                  </div>
                  <label className="admin-field">
                    <span>Texto real de la reseña en Google</span>
                    <textarea
                      rows={2}
                      required
                      minLength={6}
                      maxLength={360}
                      value={review.quote}
                      onChange={(e) => setForm((c) => {
                        const items = [...(c.home.googleReviews?.items || [])];
                        items[idx] = { ...items[idx], quote: e.target.value };
                        return { ...c, home: { ...c.home, googleReviews: { ...c.home.googleReviews, items } } };
                      })}
                    />
                  </label>
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => setForm((c) => ({
                      ...c,
                      home: {
                        ...c.home,
                        googleReviews: {
                          ...c.home.googleReviews,
                          items: (c.home.googleReviews?.items || []).filter((_, i) => i !== idx),
                        },
                      },
                    }))}
                  >
                    Quitar reseña
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {subTab === 'paginas' && (
        <>
          <section className="admin-panel">
            <h2>Página Catálogo (/catalogo.html)</h2>
            <div className="admin-grid-3">
              <label className="admin-field">
                <span>Eyebrow</span>
                <input type="text" required value={form.pages.catalogo.eyebrow} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, eyebrow: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Título inicio</span>
                <input type="text" required value={form.pages.catalogo.titlePrefix} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, titlePrefix: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Título énfasis</span>
                <input type="text" required value={form.pages.catalogo.titleEmphasis} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, titleEmphasis: e.target.value } } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Bajada (con precios congelados activos)</span>
              <textarea rows="2" required value={form.pages.catalogo.leadFrozen} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, leadFrozen: e.target.value } } }))} />
            </label>
            <label className="admin-field">
              <span>Bajada estándar</span>
              <textarea rows="2" required value={form.pages.catalogo.lead} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, lead: e.target.value } } }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Nota sobre precios</span>
                <input type="text" required value={form.pages.catalogo.notePrefix} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, notePrefix: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Título del Asesor IA</span>
                <input type="text" required value={form.pages.catalogo.recommenderTitle} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, catalogo: { ...c.pages.catalogo, recommenderTitle: e.target.value } } }))} />
              </label>
            </div>
          </section>

          <section className="admin-panel">
            <h2>Páginas Vivero, Juegos y Contacto</h2>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Vivero · Título</span>
                <input type="text" required value={`${form.pages.vivero.titlePrefix}`} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, vivero: { ...c.pages.vivero, titlePrefix: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Vivero · Énfasis</span>
                <input type="text" required value={form.pages.vivero.titleEmphasis} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, vivero: { ...c.pages.vivero, titleEmphasis: e.target.value } } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Vivero · Bajada</span>
              <textarea rows="2" required value={form.pages.vivero.lead} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, vivero: { ...c.pages.vivero, lead: e.target.value } } }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Juegos · Título</span>
                <input type="text" required value={form.pages.juegos.titlePrefix} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, juegos: { ...c.pages.juegos, titlePrefix: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Juegos · Énfasis</span>
                <input type="text" required value={form.pages.juegos.titleEmphasis} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, juegos: { ...c.pages.juegos, titleEmphasis: e.target.value } } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Juegos · Bajada</span>
              <textarea rows="2" required value={form.pages.juegos.lead} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, juegos: { ...c.pages.juegos, lead: e.target.value } } }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Contacto · Título tarjeta</span>
                <input type="text" required value={form.pages.contacto.cardTitlePrefix} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, contacto: { ...c.pages.contacto, cardTitlePrefix: e.target.value } } }))} />
              </label>
              <label className="admin-field">
                <span>Contacto · Énfasis tarjeta</span>
                <input type="text" required value={form.pages.contacto.cardTitleEmphasis} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, contacto: { ...c.pages.contacto, cardTitleEmphasis: e.target.value } } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Contacto · Texto de la tarjeta</span>
              <textarea rows="2" required value={form.pages.contacto.cardBody} onChange={(e) => setForm((c) => ({ ...c, pages: { ...c.pages, contacto: { ...c.pages.contacto, cardBody: e.target.value } } }))} />
            </label>
          </section>
        </>
      )}

      {subTab === 'carrito' && (
        <>
          <section className="admin-panel">
            <h2>Carrito / Pedido por WhatsApp</h2>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Título del cajón</span>
                <input type="text" required value={form.cart.title} onChange={(e) => setForm((c) => ({ ...c, cart: { ...c.cart, title: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Sello de confianza (sin cobro online)</span>
                <input type="text" required value={form.cart.noOnlineChargeBadge} onChange={(e) => setForm((c) => ({ ...c, cart: { ...c.cart, noOnlineChargeBadge: e.target.value } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Reaseguro de pago y entrega</span>
              <input type="text" required maxLength={140} value={form.cart.paymentReassurance || ''} onChange={(e) => setForm((c) => ({ ...c, cart: { ...c.cart, paymentReassurance: e.target.value } }))} />
            </label>
            <label className="admin-field">
              <span>Nota antes de enviar por WhatsApp</span>
              <textarea rows="2" required value={form.cart.checkoutNote} onChange={(e) => setForm((c) => ({ ...c, cart: { ...c.cart, checkoutNote: e.target.value } }))} />
            </label>
            <label className="admin-field">
              <span>Texto del botón de envío</span>
              <input type="text" required value={form.cart.checkoutCtaLabel} onChange={(e) => setForm((c) => ({ ...c, cart: { ...c.cart, checkoutCtaLabel: e.target.value } }))} />
            </label>
          </section>

          <section className="admin-panel">
            <h2>Pie de página (Footer)</h2>
            <label className="admin-field">
              <span>Frase principal del pie</span>
              <input type="text" required maxLength={160} value={form.footer.tagline} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, tagline: e.target.value } }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Título caja de consulta (CTA)</span>
                <input type="text" required maxLength={90} value={form.footer.ctaTitle || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, ctaTitle: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Etiqueta botón WhatsApp del pie</span>
                <input type="text" required maxLength={48} value={form.footer.ctaLabel || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, ctaLabel: e.target.value } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>Mensaje WhatsApp al consultar desde el pie</span>
              <textarea rows="2" required maxLength={260} value={form.footer.ctaMessage || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, ctaMessage: e.target.value } }))} />
            </label>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Etiqueta de especies</span>
                <input type="text" required maxLength={50} value={form.footer.speciesLabel} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, speciesLabel: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Nota inferior</span>
                <input type="text" required maxLength={120} value={form.footer.bottomNote} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, bottomNote: e.target.value } }))} />
              </label>
            </div>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Etiqueta reseñas / experiencias</span>
                <input type="text" required maxLength={60} value={form.footer.reviewsLabel || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, reviewsLabel: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>URL reseñas / experiencias (opcional)</span>
                <input type="text" placeholder="https://... o /... (vacío usa Instagram)" value={form.footer.reviewsUrl || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, reviewsUrl: e.target.value } }))} />
              </label>
            </div>
            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Rol de firma desarrollo</span>
                <input type="text" required maxLength={60} value={form.footer.developerRole || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, developerRole: e.target.value } }))} />
              </label>
              <label className="admin-field">
                <span>Nombre firma desarrollo</span>
                <input type="text" required maxLength={60} value={form.footer.developerName || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, developerName: e.target.value } }))} />
              </label>
            </div>
            <label className="admin-field">
              <span>URL firma desarrollo (opcional)</span>
              <input type="text" placeholder="/smlich.html o https://... (vacío para mostrar sin enlace)" value={form.footer.developerUrl || ''} onChange={(e) => setForm((c) => ({ ...c, footer: { ...c.footer, developerUrl: e.target.value } }))} />
            </label>
          </section>
        </>
      )}

      {subTab === 'secciones' && (
        <>
          <section className="admin-panel">
            <h2>Plantas destacadas en el Inicio</h2>
            <p>Elegí hasta 8 productos para mostrar en la página principal:</p>
            <div className="admin-featured-grid">
              {products.map((product) => (
                <label className="admin-checkbox" key={product.id}>
                  <input
                    type="checkbox"
                    checked={form.featuredProductIds.includes(product.id)}
                    onChange={() => toggleFeatured(product.id)}
                  />
                  <span>{product.name}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <h2>Visibilidad de bloques y accesos rápidos</h2>
            <div className="admin-featured-grid">
              <label className="admin-checkbox">
                <input type="checkbox" checked={form.sections.showAnnouncementBar} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showAnnouncementBar: e.target.checked } }))} />
                <span>Barra superior de confianza</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showHeroProof)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showHeroProof: e.target.checked } }))} />
                <span>Sello de atención en portada</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showTrustStrip)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showTrustStrip: e.target.checked } }))} />
                <span>Franja de confianza (garantías)</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showHowToBuy)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showHowToBuy: e.target.checked } }))} />
                <span>Cómo comprar en 3 pasos</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showSpeciesStrip)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showSpeciesStrip: e.target.checked } }))} />
                <span>Franja «Buscá por especie»</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showDirectory)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showDirectory: e.target.checked } }))} />
                <span>Tarjetas «Recorré el vivero»</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showGoogleReviews)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showGoogleReviews: e.target.checked } }))} />
                <span>Opiniones en Google en portada</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={Boolean(form.sections.showHomeFaq)} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showHomeFaq: e.target.checked } }))} />
                <span>Preguntas frecuentes (FAQ) en portada</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={form.sections.showCatalogRecommender} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showCatalogRecommender: e.target.checked } }))} />
                <span>Asesor inteligente en Catálogo</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={form.sections.floatingWhatsAppEnabled} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, floatingWhatsAppEnabled: e.target.checked } }))} />
                <span>Botón flotante de WhatsApp</span>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={form.sections.showVisitCounter} onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, showVisitCounter: e.target.checked } }))} />
                <span>Contador de visitas en pie de página</span>
              </label>
            </div>
          </section>
        </>
      )}

      <div className="admin-form-actions">
        <button type="submit" className="button button--dark" disabled={isSaving}>
          {isSaving ? 'Guardando cambios…' : 'Guardar toda la configuración del sitio'}
        </button>
        <button
          type="button"
          className="admin-btn-secondary"
          onClick={() => setForm(mergeSiteSettings(defaultSiteSettings))}
        >
          Cargar valores predeterminados
        </button>
      </div>
    </form>
  );
}
