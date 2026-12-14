---
name: gsc-seo-agent
description: >-
  Use this skill whenever the user reports Google Search Console alerts,
  Merchant Listings or Product Snippets warnings/errors, Shopping tab
  eligibility issues, sitemap/indexing problems, or SEO/performance header
  regressions for carnivorastucuman.com.ar.
---

# Agente SEO y Google Search Console — Carnívoras Tucumán

Procedimiento operativo estándar para diagnosticar, corregir y verificar incidencias de Google Search Console (GSC), Fichas de comerciantes, Fragmentos de productos, pestaña de Shopping e indexación técnica en `carnivorastucuman.com.ar`.

## Reglas comerciales y de cumplimiento (no negociables)

1. **Política de devoluciones (`hasMerchantReturnPolicy`)**:
   - URL canónica pública: `https://carnivorastucuman.com.ar/devoluciones.html` (registrada en `netlify.toml` con redirect 301 `/devoluciones` -> `/devoluciones.html`, en `vite.config.js`, `server/src/app.js` y `scripts/seo-config.mjs`).
   - Categoría vigente: `https://schema.org/MerchantReturnNotPermitted`, `applicableCountry: "AR"`, `merchantReturnLink: "https://carnivorastucuman.com.ar/devoluciones.html"`. No declarar `merchantReturnDays` mientras se use `MerchantReturnNotPermitted`.
   - Cualquier cambio comercial debe reflejarse primero en el texto visible de `devoluciones.html` antes de actualizar el JSON-LD.
2. **Envíos (`shippingDetails`)**:
   - Cada `Offer` declara retiro coordinado sin cargo en San Miguel de Tucumán: `@type: "OfferShippingDetails"`, `shippingRate: { value: 0, currency: "ARS" }`, `shippingDestination: { "@type": "DefinedRegion", addressCountry: "AR" }`, `deliveryTime` (`handlingTime` 0–2 `DAY`, `transitTime` 0–2 `DAY`).
3. **Reseñas y valoraciones (`review` / `aggregateRating`)**:
   - **PROHIBIDO** inventar, hardcodear o insertar calificaciones o reseñas ficticias en JSON-LD (viola las políticas anti-spam de Google y expone a acción manual). Solo agregar `review`/`aggregateRating` si en el futuro existe un sistema real de reseñas verificadas visibles en la página.
4. **URLs únicas e imágenes optimizadas para Shopping / Merchant Listings**:
   - Cada `<article>` de `ProductCard` conserva `id={product.id}` y cada `Product` / `Offer` en JSON-LD usa `sku: product.id` y `url` con fragmento `#<id>` único en su página.
   - Tanto `Product.image` en JSON-LD (`index.html`, `catalogo.html`, fichas de especie) como `<g:image_link>` en el feed `https://carnivorastucuman.com.ar/merchant-feed.xml` (`dist/merchant-feed.xml`) deben apuntar siempre a la variante optimizada `/images/catalog/optimized/<base>-960w.jpg` (generada con `npm run images:optimize`), nunca a `.png` originales de 2–3 MB.
5. **Rendimiento y caché**:
   - Nunca inlinees el bundle completo de CSS en los HTML públicos (`Cache-Control: no-cache` en HTML vs `/assets/*` inmutable).
   - Nunca marques `/images/*` con `immutable` porque sus rutas no tienen hash de contenido; mantener `public, max-age=604800, stale-while-revalidate=86400`.
   - Mantener las fuentes autohospedadas en `public/fonts/` para páginas públicas, conservando Google Fonts en `jugar-dionaea.html` (usa `Outfit`).

## Archivos clave

- Configuración SEO, sitemap, `llms.txt` y builders JSON-LD: [seo-config.mjs](../../../scripts/seo-config.mjs)
- Prerenderizado SSR post-build y JSON-LD en `dist/`: [prerender-seo.mjs](../../../scripts/prerender-seo.mjs)
- Validador automático GSC: [verify-gsc-seo.mjs](../../../scripts/verify-gsc-seo.mjs)
- Datos estructurados de tienda (`GardenStore`): [index.html](../../../index.html)
- Catálogo y fallback JSON-LD: [catalogo.html](../../../catalogo.html) y [ProductCard.jsx](../../../src/components/ProductCard.jsx)
- Política de devoluciones pública: [devoluciones.html](../../../devoluciones.html)
- Cabeceras y redirecciones: [public/_headers](../../../public/_headers), [netlify.toml](../../../netlify.toml), [server/src/app.js](../../../server/src/app.js)

## Flujo de diagnóstico y verificación

1. Clasificá el aviso de Search Console:
   - *Crítico vs. no crítico*: confirmá si bloquea indexación/resultados o si es una sugerencia opcional (como `review`/`aggregateRating` sin reseñas reales).
   - *Fuente de verdad*: verificá qué genera `scripts/seo-config.mjs` y `scripts/prerender-seo.mjs`, y si el archivo HTML fuente (`index.html`, `catalogo.html`, `devoluciones.html`) coincide con el build.
2. Aplicá los cambios en los generadores (`seo-config.mjs`, páginas fuente, componentes) y nunca edites `dist/` a mano.
3. Ejecutá siempre la batería completa de verificación (en Windows PowerShell usar `npm.cmd`):
   ```powershell
   npm.cmd test
   npm.cmd run build
   npm.cmd run verify:seo
   ```
4. Confirmá que `verify:seo` aprueba el 100% de las comprobaciones con 0 errores antes de responder al usuario y recordale qué URLs debe marcar como "Validar corrección" en Search Console tras desplegar a producción.
