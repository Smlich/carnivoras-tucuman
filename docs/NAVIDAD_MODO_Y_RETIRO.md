# Campañas Estacionales: Año Nuevo 2027, Navidad y Apagado en 1 Clic

Las campañas estacionales de **Carnívoras Tucumán** están modularizadas dentro de `src/holiday/` y controladas por `settings.seasonal` (con `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` y `DEFAULT_SEASONAL_THEME_ID` en código), para alternar entre **Año Nuevo 2027**, **Navidad Botánica** o **sin campaña** en un solo clic.

## Opción A — Cambiar o apagar en 1 clic desde Admin / Personalizador en vivo

Ideal para cambiar de temporada sin tocar código ni volver a desplegar.

### Desde el Panel de Administración (`/admin.html`)
1. Ir a **Configuración → Campaña 2027 / Fiestas**.
2. Elegir cualquiera de los botones rápidos de 1 clic:
   - **«✦ Activar Año Nuevo 2027 (1 clic)»** → activa `themeId = 'new-year'` con textos, renders y estética dorado champán & verde Yungas (sin gorros de Papá Noel ni nieve).
   - **«Modo Navidad (1 clic)»** → activa `themeId = 'christmas'` con textos y renders navideños clásicos.
   - **«Apagar campaña estacional (1 clic)»** → pone `seasonal.enabled = false`.
3. También podés seleccionar el tema desde **Tema estacional activo** o alternar efectos individuales:
   - **Mostrar guirnalda decorativa** (`garlandEnabled`)
   - **Destellos champán / nieve suave** (`snowEnabled`)
   - **Etiqueta de regalo en Catálogo** (`catalogGiftBadgeEnabled`)
   - **Opción «Es para regalo» en Carrito** (`cartGiftOptionEnabled`)
4. Hacer clic en **«Guardar toda la configuración del sitio»** para persistir y publicar el cambio.

### Desde el Personalizador en vivo (botón flotante `Personalizar`)
1. Abrir **Personalizar → Estética → Campaña Estacional · Año Nuevo 2027 / Fiestas**.
2. Usar los botones de 1 clic (**Año Nuevo 2027**, **Modo Navidad** o **Apagar campaña**) y previsualizar al instante.
3. Hacer clic en **«Guardar y publicar»** para persistir en la API.

> Nota: al desactivar `seasonal.enabled` (o elegir `themeId: 'none'`), `SiteContentContext` aplica `data-seasonal="off"`, `data-garland="off"` y `data-holiday-snow="off"` en `<html>`, y los componentes de `src/holiday/` devuelven `null`.

---

## Opción B — Cambiar el default en código

1. Abrí `src/holiday/holiday-config.js`.
2. Ajustá `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` (`true` / `false`) y/o `DEFAULT_SEASONAL_THEME_ID` (`'new-year'` / `'christmas'`).
3. Volvé a compilar y desplegar (`npm run build`).

> Importante: cuando existe un snapshot guardado en la base de datos sin `campaignEpoch` que aún tenía el default viejo `'christmas'` (`'Especial Fiestas'`), `mergeSiteSettings` y `mobile-nav.js` lo migran automáticamente a `'new-year'` (`campaignEpoch: '2027-new-year'`). Cualquier elección explícita hecha desde Admin (que incluye `campaignEpoch`) o un `enabled: false` se respeta siempre.

---

## Opción C — Retiro definitivo de módulos estacionales

1. **Borrar carpetas exclusivas de campaña:** `src/holiday/` y `public/images/holiday/`.
2. **Quitar imports CSS en `src/styles.css`:** `@import './holiday/holiday-christmas.css';` y `@import './holiday/holiday-new-year.css';`.
3. **Limpiar integraciones marcadas con `data-holiday-only` y re-exports:** buscar con `rg -n "data-holiday-only|src/holiday|holiday-config|HolidayGiftBanner|HolidayGarland|HolidaySnowfall|HolidayLogoHat|HolidayHeroDecor|HolidayPriceHat"`.
4. **Verificar antes de desplegar:** `npm test`, `npm run build`, `npm run verify:seo`, `npm run verify:responsive`.

## Resumen de flags (`settings.seasonal`)

| Flag | Default | Efecto |
|---|---|---|
| `enabled` | `HOLIDAY_CAMPAIGN_DEFAULT_ENABLED` (`true`) | Interruptor maestro de la campaña. |
| `themeId` | `'new-year'` | `'new-year'`, `'christmas'` o `'none'`. |
| `campaignEpoch` | `'2027-new-year'` | Controla migración de snapshots viejos sin pisar elecciones explícitas del admin. |
| `garlandEnabled` | `true` | Muestra/oculta `HolidayGarland` (`data-garland`). |
| `snowEnabled` | `true` | Destellos ascendentes champán (`new-year`) o nieve suave (`christmas`). |
| `catalogGiftBadgeEnabled` | `true` | Etiqueta estacional en tarjetas del catálogo. |
| `cartGiftOptionEnabled` | `true` | Opción «Es para regalo» en el carrito. |
