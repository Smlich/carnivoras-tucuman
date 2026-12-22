# Modo Navidad: Activación, Apagado y Retiro Definitivo

La campaña navideña de **Carnívoras Tucumán** está modularizada dentro de `src/holiday/` y controlada por feature flags (`seasonal` en configuración del sitio y `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` en código), para poder apagarla en segundos o retirarla por completo cuando terminen las Fiestas.

## Opción A — Quitar o activar en 1 clic desde Admin / Personalizador en vivo

Ideal para apagar o encender la temática sin tocar código ni volver a desplegar.

### Desde el Panel de Administración (`/admin.html`)
1. Ir a **Configuración → Campaña Fiestas**.
2. Hacer clic en **«Quitar temática de Navidad (1 clic)»** (pone `seasonal.enabled = false`) o en **«Activar temática de Navidad»** (pone `seasonal.enabled = true` y `themeId = 'christmas'` si estaba en `'none'`).
3. También podés controlar efectos individuales sin apagar toda la campaña:
   - **Mostrar guirnalda decorativa** (`garlandEnabled`)
   - **Nieve y destellos suaves** (`snowEnabled`)
   - **Etiqueta de regalo en Catálogo** (`catalogGiftBadgeEnabled`)
   - **Opción «Es para regalo» en Carrito** (`cartGiftOptionEnabled`)
4. Hacer clic en **«Guardar toda la configuración del sitio»** para persistir y publicar el cambio.

### Desde el Personalizador en vivo (botón flotante `Personalizar`)
1. Abrir **Personalizar → Estética → Campaña Fiestas / Modo Navideño**.
2. Pulsar **«Quitar temática de Navidad (1 clic)»** o **«Activar temática de Navidad»** para ver la vista previa al instante.
3. Ajustar, si se desea, los checkboxes **Nieve y destellos suaves** (`snowEnabled`) o **Mostrar guirnalda decorativa** (`garlandEnabled`).
4. Hacer clic en **«Guardar y publicar»** para persistir los cambios en la API.

> Nota: al desactivar `seasonal.enabled`, `SiteContentContext` aplica `data-seasonal="off"`, `data-garland="off"` y `data-holiday-snow="off"` en `<html>`, y los componentes de `src/holiday/` devuelven `null`.

---

## Opción B — Apagar por defecto cambiando 1 booleano en código

Si querés que el sitio arranque sin campaña navideña por defecto (por ejemplo en builds estáticos, prerender o nuevas instalaciones sin configuración persistida):

1. Abrí `src/holiday/holiday-config.js`.
2. Cambiá:
   ```js
   export const HOLIDAY_CAMPAIGN_DEFAULT_ENABLED = false;
   ```
3. Volvé a compilar y desplegar (`npm run build`).

> Importante: `src/data/site-defaults.js` lee ese flag para `defaultSiteSettings.seasonal.enabled`. Si en producción ya existe un documento guardado en la base de datos con `seasonal.enabled: true`, usá la **Opción A** (1 clic en Admin) para actualizar el registro persistido.

---

## Opción C — Retiro definitivo del código y assets de Navidad

Cuando quieras eliminar por completo el módulo navideño del repositorio:

1. **Borrar carpetas exclusivas de la campaña:**
   - `src/holiday/` (incluye `holiday-config.js`, `holiday-christmas.css`, `HolidayGarland.jsx`, `HolidaySnowfall.jsx`, `HolidayLogoHat.jsx`, `HolidayHeroDecor.jsx` y `HolidayGiftBanner.jsx`).
   - `public/images/holiday/`.
2. **Quitar el import CSS de temporada:**
   - Eliminar `@import './holiday/holiday-christmas.css';` de `src/styles.css`.
3. **Limpiar integraciones marcadas con `data-holiday-only` y re-exports:**
   - Buscar referencias con `rg -n "data-holiday-only|src/holiday|holiday-config|HolidayGiftBanner|HolidayGarland|HolidaySnowfall|HolidayLogoHat|HolidayHeroDecor|HolidayPriceHat"` en `src/` y páginas `.html` estáticas.
   - Eliminar `src/components/HolidayGiftBanner.jsx` (re-export de compatibilidad).
   - Quitar los imports/renders de componentes navideños y los bloques marcados con `data-holiday-only` en header, hero, banner, tarjetas, footer y páginas estáticas.
4. **Limpiar flags opcionales si no se reutilizarán en futuras campañas:**
   - `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` en `src/data/site-defaults.js`.
   - `applySeasonalToDocument` y los helpers de `holiday-config.js` en `src/context/SiteContentContext.jsx`.
   - Controles de la sección `fiestas` en `src/components/admin/AdminSettingsTab.jsx` y `src/components/admin/AdminLiveCustomizer.jsx`.
   - (Opcional) Mantener `seasonal` en `server/src/schemas/admin-schemas.js` si preferís compatibilidad con backups viejos, o retirarlo junto con sus tests en `server/test/site-settings.test.js`.
5. **Verificar antes de desplegar:**
   - `npm test`
   - `npm run build`
   - `npm run verify:seo`
   - `npm run verify:responsive`

## Resumen de flags (`settings.seasonal`)

| Flag | Default | Efecto |
|---|---|---|
| `enabled` | `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` (`true`) | Interruptor maestro de la campaña. |
| `themeId` | `'christmas'` | `'christmas'` o `'none'`. |
| `garlandEnabled` | `true` | Muestra/oculta `HolidayGarland` (`data-garland`). |
| `snowEnabled` | `true` | Muestra/oculta `HolidaySnowfall` (`data-holiday-snow`). |
| `catalogGiftBadgeEnabled` | `true` | Etiqueta de regalo en tarjetas del catálogo. |
| `cartGiftOptionEnabled` | `true` | Opción «Es para regalo» en el carrito. |
