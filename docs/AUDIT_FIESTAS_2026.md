# Auditoría Técnica y Hoja de Ruta — Edición Fiestas 2026

- **Repositorio:** `carnivoras-tucuman`
- **Commit base verificado:** `c10b4b7` (`main` sincronizado con `origin/main` mediante fast-forward limpio desde `30ed4d2`)
- **Fecha:** 21 de diciembre de 2026
- **Alcance:** UX/conversión navideña, rendimiento e imágenes, CSS/HTML moderno, accesibilidad, paridad estáticas vs React, cumplimiento CSP y oportunidades de pulido.

---

## 1. Estado base y resultados exactos de verificación

La sincronización `git fetch origin && git merge --ff-only origin/main` avanzó `30ed4d2..c10b4b7` sin conflictos ni cambios locales pendientes.

| Comando | Estado | Resultado exacto |
| --- | --- | --- |
| `npm test` | OK (`EXIT_CODE=0`) | `server/test/**/*.test.js`: **112/112** aprobados (`0` fallos, `0` skipped, `0` cancelled, `10924.33 ms`) · `src/games/dionaea-strike/game/*.test.ts`: **69/69** aprobados (`0` fallos, `0` skipped, `0` cancelled, `8105.42 ms`). **Total: 181/181.** |
| `npm run lint:game` | OK (`EXIT_CODE=0`) | `tsc --noEmit -p tsconfig.game.json` sin errores ni advertencias. |
| `npm run build` | OK (`EXIT_CODE=0`) | `vite build` completado en `3.95s` (`2311` módulos transformados), `10` páginas React prerenderizadas, `33` bloques JSON-LD validados en `15` páginas públicas. |
| `npm run verify:seo` | OK (`EXIT_CODE=0`) | `14` páginas públicas auditadas \| `32` Productos Merchant validados (`12` SKUs únicos en `src/data/products.js`) \| **995 comprobaciones aprobadas, 0 errores**. |
| `npm run verify:gallery` | OK (`EXIT_CODE=0`) | `27` fotos evaluadas \| **975 comprobaciones aprobadas, 0 fallos**. |

### Verificaciones transversales sin regresiones detectadas
- **CSP estricta (`public/_headers:8`):** Las páginas públicas no cargan `fonts.googleapis.com` ni usan `script-src-attr` inline ni `<script>` ejecutables inline (solo `application/ld+json`).
- **Un solo `<h1>` por página:** Confirmado en componentes (`src/components/HeroSection.jsx:110`, `src/components/PageBanner.jsx:13`, `src/pages/jugar-dionaea-main.jsx:37,54` excluyentes, `src/components/admin/AdminDashboard.jsx:195`, `src/components/admin/AdminLogin.jsx:65`) y en estáticas (`cuidados.html:165`, `terminos.html:102`, `privacidad.html:102`, `devoluciones.html:118`, `smlich.html:257`).
- **`prefers-reduced-motion`:** Presente en `src/styles.css:4290,5229`, `src/mobile-home-nav.css:581`, `src/care-page.css:1496`, `src/smlich-page.css:1262`, `public/404.html:192`, `public/mobile-nav.js:133`, `public/visit-counter.js:16`, `src/components/SiteFooter.jsx:45` y Dionaea Strike.
- **Contrastes verificados (WCAG AA):** `#8ea891` sobre `#051610` (**7.23:1**), `#90aa93` sobre `#051610` (**7.40:1**), `#8c5a00` sobre `#fbfbf3` (**5.64:1**), `#841818` sobre `#fbfbf3` (**9.50:1**), `#7d1919` sobre `#fbfbf3` (**9.97:1**), `#56e0cc` sobre `#051610` (**11.46:1**), `#d93b32` sobre `#f3f3e6` (**4.06:1**, UI ≥ 3:1).
- **Touch targets:** `@media (pointer: coarse)` en `src/styles.css:5311-5372` asegura `min-width`/`min-height: 44px` en los controles principales (incluyendo `.gallery-viewer__arrow`, `.catalog-viewer__stepper button`, `.cart-trigger`, `.add-button` y enlaces del footer).

---

## 2. Hallazgos concretos por prioridad

### Prioridad Alta

1. **A1 — Imágenes crudas sin optimizar en los visores modales**
   - `src/components/CatalogLightbox.jsx:109` y `src/components/GallerySection.jsx:167` renderizan `<img className="gallery-viewer__image" src={...}>` apuntando al JPEG/PNG original sin `<picture>`, `srcSet` WebP, `sizes`, `width`/`height` ni `decoding="async"`.
   - Ya existen variantes generadas: `-320w/-480w/-720w/-960w.webp` (y `-480w/-960w.jpg`) en `public/images/catalog/optimized/` y `-360w/-480w/-680w/-960w.webp` en `public/images/gallery/optimized/`.
   - Nota de copy: `src/components/CatalogLightbox.jsx:128` dice `"Foto original en máxima calidad"`; si se sirve WebP responsivo `960w` con fallback al original, conviene ajustar el texto a algo fiel (ej. `"Foto real del vivero en alta resolución"`).

2. **A2 — Brecha de paridad en páginas estáticas (tema, barra de avisos y modo estacional)**
   - `cuidados.html`, `terminos.html`, `privacidad.html` y `devoluciones.html` no incluyen el contenedor `.announcement-bar` ni decoración estacional/guirnalda.
   - `public/mobile-nav.js:150-367` (`hydrateStaticSiteSettings`) hidrata WhatsApp, Instagram, Facebook, textos del footer, contador y preview banner, pero **no** aplica tokens de tema (`applyThemeTokensToDocument` de `src/context/SiteContentContext.jsx:56-86`: `--bog-abyss`, `--bog-canopy`, `--lime`, `--lime-deep`, `--crimson`, `--paper`, `--surface`, `--ink`, `data-density`, `data-btn-radius`, ni futuros atributos estacionales), ni inyecta `.announcement-bar` cuando `settings.sections.showAnnouncementBar` es `true`.
   - Dato favorable: `src/care-page.css` ya delega casi toda la paleta a variables CSS (solo aparece un fallback `#fbfbf3` en `src/care-page.css:1196`: `var(--surface, #fbfbf3)`), así que la hidratación de variables cubrirá automáticamente el estilo de estas páginas.

3. **A3 — Caché `immutable` de 1 año para `/mobile-nav.js` y `/visit-counter.js`**
   - `public/_headers:28-32` aplica `Cache-Control: public, max-age=31536000, immutable` a `/visit-counter.js` y `/mobile-nav.js`.
   - Las 4 páginas estáticas referencian `/mobile-nav.js?v=3` (`cuidados.html:922`, `terminos.html:351`, `privacidad.html:327`, `devoluciones.html:328`), mientras que todas las páginas cargan `/visit-counter.js` sin query string de versión.
   - **Riesgo:** cualquier cambio en `public/mobile-nav.js` no llegará a visitantes recurrentes si no se incrementa `?v=3` → `?v=4` en los 4 HTML estáticos.

4. **A4 — Pérdida de borrador en `CartDrawer` entre páginas y ausencia de flujo de regalo**
   - `src/hooks/use-cart.js:6-58` persiste únicamente cantidades (`carnivoras-tucuman-cart-v3`), no datos del formulario.
   - `src/components/CartDrawer.jsx:38-40` guarda `customerName`, `customerNotes` y `deliveryMethod` solo en `useState`, por lo que se pierden al navegar entre `/` ↔ `/catalogo.html` ↔ `/vivero.html`.
   - No hay selector **"Es para regalo"** ni campo de dedicatoria/tarjeta en `CartDrawer.jsx` ni formato festivo/regalo en `src/utils/whatsapp.js:117-168`.
   - Restricción backend a tener en cuenta: `server/src/schemas/admin-schemas.js:442` define `notes: z.string().trim().max(300)` en `orderCreateSchema`; si el regalo se serializa dentro de `notes`, debe mantenerse ≤ 300 caracteres (o ampliar el schema).

5. **A5 — Sin deep-linking por URL ni Web Share API en catálogo y visor**
   - `src/components/ProductCatalog.jsx:32-38` mantiene `activeFilter`, `searchTerm`, `sortBy`, `onlyAvailable` y `activeProductId` únicamente en memoria. No lee ni sincroniza `?producto=<id>` ni `?categoria=<id>`.
   - `src/components/CatalogLightbox.jsx` no ofrece botón **Compartir** (Web Share API con fallback a portapapeles) para enviar una planta puntual como idea de regalo por WhatsApp.
   - `src/components/ProductCard.jsx:31` ya asigna `id={product.id}` a cada `<article>`, pero no existe selector `:target` en CSS para resaltar el ejemplar al llegar por ancla.

### Prioridad Media

6. **M1 — Sin View Transitions entre documentos, `@starting-style` ni prefetch inteligente**
   - No existe `@view-transition { navigation: auto; }` en `src/styles.css` ni en `src/care-page.css`.
   - `dialog.gallery-viewer` (`src/styles.css:1922-1938`) se abre sin `@starting-style` ni `transition-behavior: allow-discrete` (y `::backdrop` aparece de golpe).
   - `src/components/CartDrawer.jsx:141` retorna `null` cuando `!isOpen`, impidiendo animar la salida con CSS moderno (`@starting-style` / `allow-discrete`).
   - El único prefetch existente es el chunk de `CartDrawer` en `src/components/StoreLayout.jsx:15-39`; no hay prefetch inteligente `'self'` de rutas HTML probables (p. ej. `/catalogo.html`, `/cuidados.html`, `/vivero.html`) desde listeners `pointerenter`/`focus` o `requestIdleCallback` (sin `<script type="speculationrules">` inline para respetar `script-src 'self'`).
   - Solo existe `text-wrap: balance` en `src/styles.css:847` (conviene extender `balance` a `h1/h2/h3` y `pretty` a párrafos de lectura).

7. **M2 — `CatalogLightbox` importado de forma ansiosa en páginas de especie**
   - `src/pages/SpeciesLandingPage.jsx:3` importa `CatalogLightbox` estáticamente, a diferencia de `src/components/ProductCatalog.jsx:7` y `src/components/HomeHighlights.jsx:7` que usan `lazy()`.

8. **M3 — Contraste de foco `:focus-visible` mal acotado en `.games-section`**
   - `src/styles.css:211-216` aplica `outline-color: var(--lime)` a todo `.games-section :focus-visible`, pero `.games-section` (`src/styles.css:2156-2159`) tiene fondo claro (`#eff4e6 → var(--paper)`).
   - `--lime` (`#b7f43e`) sobre `#eff4e6` apenas logra **1.17:1** (incumple WCAG 1.4.11 ≥ 3:1). El foco lima solo corresponde a contenedores oscuros (`.game-card :focus-visible`, donde `#b7f43e` sobre `#051610` da **14.20:1**).

9. **M4 — Sin configuración estacional ("Fiestas 2026") en datos y panel Admin**
   - `src/data/site-defaults.js:5-50` solo incluye 4 presets (`yungas-editorial`, `selva-esmeralda`, `terracota-botanica`, `herbario-nocturno`).
   - `server/src/schemas/admin-schemas.js:66-100` (`themeSettingsSchema` y `sectionsVisibilitySchema`) no tiene todavía un bloque o preset de campaña festiva (`season` / `showHolidayBanner` / `showGarland` / fechas o texto regalo) administrable en vivo.

10. **M5 — Texto de "desde 2024" hardcodeado fuera de `priceFreezeStartDate`**
    - `src/components/SiteFooter.jsx:121` muestra `"Precios congelados desde 2024"` fijo aunque el admin modifique `settings.priceFreezeStartDate`. Lo mismo ocurre en el default de `leadFrozen` (`src/data/site-defaults.js:242`, `src/pages/CatalogoPage.jsx:14`).

11. **M6 — Fuente externa en `jugar-dionaea.html`**
    - `jugar-dionaea.html:36,39` todavía enlaza `https://fonts.googleapis.com` (página `noindex, nofollow`, tolerada por `public/_headers:8`). Unificarla con los WOFF2 autoalojados permitiría a futuro endurecer `style-src` y `font-src` a `'self'`.

12. **M7 — Estilos inline evitables en componentes públicos**
    - `src/components/HeroSection.jsx:161` (`<picture style={{ display: 'block', width: '100%', height: '100%' }}>`) y `src/components/GallerySection.jsx:95` (`<picture style={{ display: 'block', width: '100%' }}>`). Conviene moverlos a CSS. (`src/components/GamesSection.jsx:134` usa `aspectRatio` dinámico y `src/components/CartDrawer.jsx:14` es un `<textarea>` efímero de copia legacy.)

### Prioridad Baja

13. **B1 — Concordancia singular/plural en `aria-label` del botón de pedido**
    - `src/components/SiteHeader.jsx:173` usa `'Abrir pedido, ' + itemCount + ' productos'` y `public/mobile-nav.js:99` usa `` `Ver mi pedido, ${count} productos` ``; muestran `"1 productos"` con una sola unidad.

14. **B2 — Selectores CSS duplicados en nivel superior**
    - `src/styles.css`: `.account-menu__trigger` (`529` / `556`), `.account-menu__secondary` (`701` / `728`), `.contact-card__action` (`2388` / `2400`), `.footer-brand` (`328` / `2717`), `.site-footer__social-btn` (`2789` / `2822`), `.catalog-ai-error` (`4427` / `4444`).
    - `src/care-page.css`: `.care-doctor__error` (`1232` / `1251`), `.care-doctor__tip` (`1415` / `1424`).

15. **B3 — Consistencia menor de `rel` y creación DOM**
    - `src/components/ContactSection.jsx:30,54` usa `rel="noreferrer"` (unificar a `rel="noopener noreferrer"`).
    - `public/mobile-nav.js:100` inyecta el SVG del carrito vía `innerHTML` (seguro porque `count` es entero, aunque crear nodos DOM mantiene el estilo de líneas 52-74).

16. **B4 — Ajuste de `scroll-padding-top` al sumar barra/guirnalda estacional**
    - `src/styles.css:172` define `scroll-padding-top: 96px` y `src/care-page.css:281,1061` usan `scroll-margin-top: 104px` / `114px`. Con barra de avisos y guirnalda festiva encima del header sticky conviene sumar holgura (y aplicar `scroll-margin-top` a `.product-card:target`).

17. **B5 — Detalle menor en `SiteFooter.jsx:150-154`**
    - Ambas ramas del ternario para `storeName` renderizan la misma estructura con `settings.city`. No es bug, solo simplificable.

---

## 3. Hoja de ruta — Navidad Botánica ("Edición Fiestas 2026") + Web Moderna

Enfoque visual sugerido: **Navidad Botánica elegante** (sin estridencias ni nieve artificial que tape fotos reales): verde pino/yungas profundo (`#061c14`), crema papel (`#f4f1e6`), acebo carmesí sobrio (`#b92b27` / `#8f1d2c` con contraste AA), acentos latón/dorado cálido (`#c9a14a` / `#f5c842`) y una guirnalda SVG minimalista con respeto estricto a `prefers-reduced-motion`.

| Frente (Wave 2) | Entregables prioritarios | Hallazgos resueltos |
| --- | --- | --- |
| **`seasonal-data-admin`** | Preset **"Navidad Botánica"** en `THEME_PRESETS` (`src/data/site-defaults.js`), flags estacionales (`season` / `showHolidayBanner` / `showHolidayGarland` / texto regalo Fiestas) en `server/src/schemas/admin-schemas.js` y controles en `AdminSettingsTab` / `AdminLiveCustomizer`. Revisar límite de 300 chars en `orderCreateSchema.notes` (o añadir campos opcionales `isGift` / `giftMessage`). | A4 (schema), M4 |
| **`storefront-holiday-ux`** | `<picture>` WebP responsivo (`960w` + fallback original) con `width`/`height`/`decoding="async"` en `CatalogLightbox.jsx` y `GallerySection.jsx`; deep-linking `?producto=` / `?categoria=` y filtro/atajo **Para regalar**; botón **Compartir** (Web Share API + fallback clipboard); borrador persistente en `CartDrawer` (`localStorage`/`sessionStorage`) + opción **"Es para regalo"** con dedicatoria integrada en `src/utils/whatsapp.js`; `lazy()` de `CatalogLightbox` en `SpeciesLandingPage.jsx`; prefetch inteligente `'self'` por hover/focus/idle (CSP-safe, sin `<script>` inline); corrección plural `"1 producto"` en `SiteHeader.jsx` y `rel="noopener noreferrer"` en `ContactSection.jsx`; año dinámico en `SiteFooter.jsx`. | A1, A4, A5, M1 (prefetch), M2, M5, B1, B3 |
| **`styles-and-static-sync`** | `@view-transition { navigation: auto; }` (bajo `prefers-reduced-motion: no-preference`), `@starting-style` + `transition-behavior: allow-discrete` en `dialog.gallery-viewer` (y transición de `CartDrawer` si se mantiene montado o con estado), `text-wrap: balance` / `pretty`, `:target` highlight en `.product-card` + ajuste de `scroll-padding-top`, tokens y estilos de Navidad Botánica (guirnalda sutil y avisos festivos respetando contraste AA), acotar `.games-section :focus-visible` a `.game-card :focus-visible`, clases CSS para `<picture>` de `HeroSection` y `GallerySection`, paridad completa en `public/mobile-nav.js` (hidratar tema, `data-season`, `.announcement-bar`, guirnalda y singular `"1 producto"`), añadir `?v=4` a `/mobile-nav.js` en `cuidados.html`, `terminos.html`, `privacidad.html` y `devoluciones.html`, y consolidar duplicados CSS si no choca con otras reglas. | A2, A3, M1 (CSS), M3, M7, B1 (estáticas), B2, B4 |

### Checklist de validación posterior a Wave 2
1. Re-ejecutar `npm test`, `npm run lint:game`, `npm run build`, `npm run verify:seo` y `npm run verify:gallery` (0 regresiones).
2. Confirmar que el build no introduce `<script>` inline ni `script-src-attr` ni fuentes externas en páginas públicas.
3. Probar visualmente (desktop + móvil `390px` y `320px`) el preset **Navidad Botánica**, la apertura/cierre de `CatalogLightbox`, la persistencia del borrador + regalo al navegar `/` → `/catalogo.html`, y la paridad de tema/guirnalda en `/cuidados.html` y `/terminos.html`.
4. Verificar contraste ≥ 4.5:1 en texto y ≥ 3:1 en bordes/foco dentro del nuevo preset festivo.

---

## 4. Resultados finales de verificación (post-Wave 2 — QA)

### Comandos automatizados sobre el build final (`dist/`)

| Comando | Estado | Resultado exacto |
| --- | --- | --- |
| `npm test` | OK (`EXIT_CODE=0`) | `server/test/**/*.test.js`: **115/115** aprobados (`0` fallos, `0` skipped, `0` cancelled, `9646.76 ms`; +3 tests nuevos de campaña Fiestas/regalo) · `src/games/dionaea-strike/game/*.test.ts`: **69/69** aprobados (`0` fallos, `0` skipped, `0` cancelled, `7536.23 ms`). **Total: 184/184.** |
| `npm run lint:game` | OK (`EXIT_CODE=0`) | `tsc --noEmit -p tsconfig.game.json` sin errores ni advertencias. |
| `npm run build` | OK (`EXIT_CODE=0`) | `vite build` en `3.03s` (`2312` módulos transformados), `10` páginas React prerenderizadas, `33` bloques JSON-LD validados en `15` páginas públicas. |
| `npm run verify:seo` | OK (`EXIT_CODE=0`) | `14` páginas públicas auditadas \| `32` Productos Merchant validados \| **995 comprobaciones aprobadas, 0 errores**. |
| `npm run verify:gallery` | OK (`EXIT_CODE=0`) | `27` fotos evaluadas \| **975 comprobaciones aprobadas, 0 fallos**. |
| `npm run verify:responsive` | OK (`EXIT_CODE=0`) | Matriz pública `14×7`: **98/98 PASS** (nota: el encabezado del script imprime texto legacy `"13 Pages"` pero evalúa las 14 páginas) · Matriz Admin `4×7`: **28/28 PASS** · Flujos interactivos: **5/5 PASS**. **Total: 131/131 PASS.** |
| Check estático CSP en `dist/` | OK (`EXIT_CODE=0`) | `16` archivos HTML públicos revisados (14 sitemap + `smlich.html` + `404.html`): `0` referencias a `fonts.googleapis.com`, `0` atributos `onclick=`, `0` `<script>` ejecutables inline. |

> Nota: `npm test` y `npm run lint:game` se ejecutaron sobre el árbol inmediatamente previo a dos ajustes visuales mínimos de CSS/JSX (`src/styles.css` `@media (max-width: 350px)` y `src/components/AnnouncementBar.jsx` 1 línea en modo Fiestas); `build`, `verify:seo`, `verify:gallery`, `verify:responsive` y `verify-holiday-2026.mjs` se re-ejecutaron sobre el `dist/` final tras esos dos ajustes.

### Verificación específica Fiestas 2026 (`verify-holiday-2026.mjs`, Chrome headless CDP + CSP real)

`EXIT_CODE=0` — **10/10 comprobaciones aprobadas**, `0` errores de consola, `0` errores HTTP `>= 400`, `0` violaciones CSP (`public/_headers` sin `upgrade-insecure-requests` en loopback HTTP).

| Escenario | Estado | Detalle verificado |
| --- | --- | --- |
| `index.html` @ `320px` | PASS | `overflow=320/320`, `h1=1`, `.announcement-bar--holiday` / `.holiday-garland` / `.holiday-banner` / `.product-card__gift-tag` visibles, `.brand__seasonal-badge` oculto para evitar solapamiento en header estrecho (`qa-holiday-home-320.png`). |
| `index.html` @ `360px` | PASS | `overflow=360/360`, `h1=1`, los 5 elementos festivos visibles (`qa-holiday-home-360.png`, `qa-holiday-banner-360.png`, `qa-holiday-card-360.png`). |
| `index.html` @ `1280px` | PASS | `overflow=1265/1280`, `h1=1`, los 5 elementos festivos visibles en una sola línea de aviso superior (`qa-holiday-home-1280.png`, `qa-holiday-banner-1280.png`). |
| `/catalogo.html?categoria=combos` @ `360px` | PASS | Chip `Combos y promos` con `aria-pressed="true"` desde URL, `3` cards, `3` `.product-card__gift-tag`, `overflow=360/360`. |
| `/catalogo.html?categoria=combos` @ `1280px` | PASS | Chip `Combos y promos` con `aria-pressed="true"`, `3` cards, `3` `.product-card__gift-tag`, `overflow=1265/1280` (`qa-holiday-catalog-combos-1280.png`). |
| `CatalogLightbox` @ `1280px` | PASS | `<picture class="gallery-viewer__picture">` con `source[type="image/webp"]`, imagen `720×960` cargada, botón `.catalog-viewer__share-btn` (`"Compartir"`) visible (`qa-holiday-lightbox-1280.png`). |
| `CartDrawer` toggle regalo @ `360px` | PASS | `.cart-gift-toggle` clicable (`aria-pressed="true"`, `.is-active`), enlace `https://wa.me/` decodificado incluye `Regalo de Fiestas`, `drawerW=360/360` (`qa-holiday-cart-gift-360.png`). |
| `/cuidados.html` @ `1280px` y `320px` | PASS | `data-seasonal="christmas"`, `[data-seasonal-bar]`, `.holiday-garland` y `.brand__seasonal-badge` visibles, `overflow1280=1265/1280`, `overflow320=320/320` (`qa-holiday-cuidados-1280.png`). |
| Toggle `seasonal.enabled=false` en `/` | PASS | Persistido vía `PUT /api/admin/settings` autenticado (`Origin` + `x-admin-request: 1`): `data-seasonal="off"`, `data-garland="off"`, sin `.holiday-banner`, sin `.holiday-garland`, sin `.announcement-bar--holiday`, sin `.product-card__gift-tag`, `.brand__seasonal-badge` oculto. |
| Toggle `seasonal.enabled=false` en `/cuidados.html` | PASS | Hidratación en `public/mobile-nav.js?v=4`: `data-seasonal="off"`, `[data-seasonal-bar]`, `.holiday-garland` y `.brand__seasonal-badge` ocultos. |

### Revisión visual de capturas PNG y correcciones aplicadas en QA

1. **Solapamiento a `320px` (detectado y resuelto):** En la primera captura `qa-holiday-home-320.png`, el pill icono `.brand__seasonal-badge` se superponía con la `"s"` de `"Carnívoras"`. Resuelto en `src/styles.css` con `@media (max-width: 350px) { .brand__seasonal-badge { display: none; } }`; re-verificado en captura limpia.
2. **Salto de línea con punto huérfano a `1280px` (detectado y resuelto):** En `qa-holiday-home-1280.png` y `qa-holiday-catalog-combos-1280.png`, `.announcement-bar--holiday` concatenaba 3 ítems provocando `"· Fotos reales de nuestras plantas"` en una segunda línea. Resuelto en `src/components/AnnouncementBar.jsx` mostrando solo `[holidayText]` cuando hay texto festivo (o `items.slice(0, 2)` como fallback); re-verificado en una sola línea alineada con `cuidados.html`.
3. **Observación menor no bloqueante:** En `cuidados.html` el texto estático de `.brand__seasonal-badge` dice `FIESTAS` mientras que en páginas React muestra `ESPECIAL FIESTAS` (ambos legibles y sin desborde). Las capturas `qa-holiday-banner-360/1280.png`, `qa-holiday-card-360.png`, `qa-holiday-cart-gift-360.png`, `qa-holiday-lightbox-1280.png` y `qa-holiday-cuidados-1280.png` muestran buen contraste, tipografía limpia, guirnalda sutil y targets táctiles cómodos.

