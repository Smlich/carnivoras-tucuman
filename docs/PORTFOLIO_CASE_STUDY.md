# Caso de estudio — Carnívoras Tucumán

> **Tipo de proyecto:** Sitio comercial en producción para un microemprendimiento real + proyecto de portafolio full-stack.  
> **Producción:** [https://carnivorastucuman.com.ar](https://carnivorastucuman.com.ar) · **Rama integrada:** `main`

---

## 1. Qué es el negocio y qué problema resuelve

**Carnívoras Tucumán** cultiva y ofrece plantas carnívoras (*Dionaea muscipula*, *Drosera*, *Sarracenia*, *Nepenthes* y *Pinguicula*) en San Miguel de Tucumán.

### El problema
Las consultas llegaban sueltas por Instagram o WhatsApp a partir de publicaciones mezcladas con fotos y textos desactualizados. Quien recién empieza con carnívoras necesita:
- ver fotos reales del vivero y precios de referencia en pesos argentinos,
- filtrar rápido por especie o promo inicial,
- entender cómo cuidar la planta antes de consultar, y
- enviar su selección armada en un solo mensaje sin esperar un carrito con tarjeta ni promesas falsas de stock automático.

### La solución
Una web multipágina rápida y pensada para móvil que funciona como **catálogo + armador de consulta por WhatsApp**:
- **Sin cobro ni checkout automático:** la web aclara explícitamente en Home, Catálogo, Carrito y Legales que **no vende ni cobra en línea**; precio vigente, disponibilidad real y retiro/envío se confirman por WhatsApp con el dueño.
- **Mensaje de WhatsApp listo para responder:** `src/utils/whatsapp.js` genera una URL `https://wa.me/...` con saludo cálido rioplatense, ítems y cantidades, precios de referencia, total estimado, nombre del cliente (precargado si inició sesión con Google), entrega, nota opcional y cierre `"Precio y stock a confirmar por WhatsApp."`, protegiendo emojis y respetando un tope seguro de `<= 1800` caracteres.

---

## 2. Arquitectura y stack técnico

| Capa | Tecnología | Rol en el sistema |
|---|---|---|
| **Frontend & Build** | Vite 8, React 19, Tailwind CSS 4, CSS modular | 14 páginas públicas auditadas (`sitemap.xml`) + `404.html`, portal `/smlich.html` (`noindex`) y panel `/admin.html` (`noindex`), código diferido para admin/OAuth y `<picture>` optimizado con Sharp (`WebP`/JPEG). |
| **SEO y Prerender** | `scripts/prerender-seo.mjs` | Inyecta HTML inicial, Open Graph/Twitter cards, `sitemap.xml`, `robots.txt`, `llms.txt`, `merchant-feed.xml` y 33 bloques JSON-LD validados. |
| **Producción (Netlify)** | `netlify/functions/api.mjs` + **Netlify Blobs** | API unificada (`/api/*`) sin costo fijo: catálogo editable, galería, contador de visitas, consultas, Google OAuth (PKCE), panel admin y asistente Gemini. |
| **Backend local / MERN** | Express 5, MongoDB Atlas (Mongoose), Better Auth, Zod, Helmet | Paridad para desarrollo local y eventual migración a hosting Node dedicado sin reescribir el frontend. |
| **Asistencia e interactividad** | Gemini API (`gemini-3.5-flash-lite`) + TypeScript Canvas | Recomendador en catálogo, Doctor de carnívoras en cuidados, copiloto admin y minijuego embebido *Dionaea Strike* con tests propios. |
| **Calidad & CI** | Node test runner, `tsx --test`, Chrome CDP, Lighthouse, GitHub Actions, Dependabot | `181` tests automatizados (`112` API/SEO/utils + `69` juego), auditoría SEO (`995` checks), matriz responsive Chrome headless y `npm audit --omit=dev`. |

---

## 3. Decisiones de ingeniería y seguridad

1. **Arquitectura dual sin costo fijo en producción:** correr producción sobre Netlify estático + una única Netlify Function con Netlify Blobs permite mantener costos en `$ 0` en el tier gratuito mientras se conserva un servidor Express + MongoDB listo para desarrollo o crecimiento futuro.
2. **Endurecimiento de CSP (`public/_headers` y `server/src/app.js`):** se eliminaron los wildcards `img-src https:` y `frame-src https:` tras auditar el código fuente. Hoy solo se permiten orígenes propios (`'self'`), `data:`/`blob:` para previsualizaciones locales y dominios explícitos de avatares OAuth (`googleusercontent.com`, `fbcdn.net`, `fbsbx.com`, `graph.facebook.com`). Verificado en Chrome headless con **0 violaciones de CSP** en las 15 rutas públicas, `404` y `/admin.html`.
3. **Límites defensivos en la API serverless (`netlify/functions/api.mjs`):**
   - Tope explícito de payload JSON (`16 KB` / `128 KB` / `3 MB` -> `413 PAYLOAD_TOO_LARGE`).
   - Rutas `/api/admin/*` protegidas por sesión firmada `HttpOnly; SameSite=Lax` (`Secure` en HTTPS/prod) + cabecera `X-Admin-Request` + validación Zod + respuestas `5xx` sin stack traces.
   - Throttle de login admin por `ip` (máx. `20/15m`) e `ip:email`, más cuota diaria de Gemini persistente por IP hasheada con SHA-256 en Netlify Blobs para evitar que una sola IP agote la cuota gratuita ante cold starts.
4. **Honestidad comercial y legal:** los términos, privacidad y política de devoluciones reflejan que la web solo genera una consulta por WhatsApp; durante el pulido ningún dato comercial fue inventado (se usaron marcadores `[[PENDIENTE: ...]]` hasta recibir confirmación del titular para completar retiro en Asunción 1474, envíos por Uber a cargo del comprador, pagos en efectivo/transferencia y correo de seguridad).

---

## 4. Proceso de pulido y capturas Antes / Después

El pulido final se ejecutó con auditoría previa sobre producción ([`docs/QA_REPORT.md`](QA_REPORT.md)), correcciones en paralelo (flujo WhatsApp, pulido visual móvil y revisión de seguridad en [`docs/SECURITY_REVIEW.md`](SECURITY_REVIEW.md)) y verificación integral sobre la rama integrada `integration/pulido`.

### Qué se corrigió

- **Flujo WhatsApp (`src/utils/whatsapp.js`, `CartDrawer.jsx`, `CatalogLightbox.jsx`):**
  - Saludo rioplatense, listado de plantas con subtotal de referencia, `Total estimado (referencia)`, estado de cuenta Google y cierre explícito `"Precio y stock a confirmar por WhatsApp."`.
  - Truncado seguro por grafemas (`<= 1800` chars en la URL final) para no partir emojis (surrogate pairs) ni recortar la confirmación final en pedidos largos.
  - Unificación de lenguaje de consulta (`"Consultar por WhatsApp"`, `"Consulta sin registro"`, `"Tu pedido se confirma por chat de WhatsApp"`).
- **UI móvil (390 px) y catálogo:**
  - Eliminado el doble scroll vertical y el recorte derecho de subtotales en `CartDrawer` con 3+ plantas.
  - Corregida la nota rota `(tiempo sin aumentar nuestros precios.).` en catálogo mediante `formatPriceFreezeDurationText` y `formatCatalogPriceNote`.
  - Removido `line-clamp: 2` del banner de catálogo móvil, movido el botón `Ampliar ↗` fuera de las fotos en móvil, compactado `.floating-whatsapp` sin solapar controles y agregado indicador fade de scroll horizontal en tiras de pills.
  - Agregado el bloque **"Cómo comprar"** en 3 pasos visibles en Home y Catálogo (`HowToBuySection.jsx`), rediseñado `public/404.html` con la paleta del sitio y completados los metadatos/imágenes OG de `cuidados.html`, `juegos.html` y `jugar-dionaea.html`.
  - Corregido 404 en `/admin.html` (`AdminProductsTab.jsx` apuntaba a `venus-small.png` en vez de `.jpg`) y placeholder `admin@carnivorastucuman.com.ar`.
- **Pie editorial unificado, zonas en Tucumán y portal SMlich (`SiteFooter.jsx`, `styles.css`, `terminos.html`, `smlich.html`):**
  - Pie *mobile-first* de 4 bandas unificado en las `14` páginas públicas y `public/404.html`, con sellos vectoriales SVG sin `<text>` (`hecho-en-argentina.svg`, `codeado-en-argentina.svg`, `smlich-soluciones.svg`), consulta WhatsApp sutil (`ctaMessage`), experiencias reales en Instagram (`reviewsUrl`) y edición en vivo desde Admin.
  - Nueva sección `terminos.html#zonas-entrega` alineada con retiro en Asunción 1474 (San Miguel de Tucumán) y envíos coordinados por Uber en Yerba Buena, Tafí Viejo y Gran Tucumán.
  - Portal en construcción `/smlich.html` (`noindex, nofollow`) para **SMlich Soluciones IT**.

### Comparativa visual (móvil 390 px y escritorio 1280 px)

#### Carrito en móvil (390 px) con varias plantas
| Antes (`qa-cart-multi-390.png`) | Después (`after-cart-multi-390.png`) |
|---|---|
| ![Carrito antes en 390 px](screenshots/before-cart-multi-390.png) | ![Carrito después en 390 px](screenshots/after-cart-multi-390.png) |
| *Doble scroll vertical, último dígito de subtotales recortado a la derecha y etiqueta "Compra sin registro".* | *Scroll único fluido, subtotales completos con `tabular-nums`, "Consulta sin registro" y aclaración de confirmación por chat.* |

#### Catálogo en móvil (390 px) y escritorio (1280 px)
| Antes (`qa-catalogo-390.png`) | Después (`after-catalogo-390.png`) |
|---|---|
| ![Catálogo móvil antes](screenshots/before-catalogo-390.png) | ![Catálogo móvil después](screenshots/after-catalogo-390.png) |
| *Lead truncado en `...desde`, `Ampliar ↗` tapado por botón flotante de WhatsApp y superpuesto al texto de la foto.* | *Lead completo, botón flotante compacto sin tapar controles, `Ampliar ↗` en franja propia y fade de scroll en filtros.* |

| Antes (`qa-catalogo-1280.png`) | Después (`after-catalogo-1280.png`) |
|---|---|
| ![Catálogo escritorio antes](screenshots/before-catalogo-1280.png) | ![Catálogo escritorio después](screenshots/after-catalogo-1280.png) |
| *Nota literal rota `(tiempo sin aumentar nuestros precios.).` debajo del contador.* | *Nota formateada con duración real (`2 años, 4 meses y 13 días...`) y bloque "Cómo comprar" integrado.* |

#### Home en móvil (390 px)
| Antes (`qa-home-390.png`) | Después (`after-home-390.png`) |
|---|---|
| ![Home móvil antes](screenshots/before-home-390.png) | ![Home móvil después](screenshots/after-home-390.png) |

---

## 5. Resultados verificados en `main`

| Verificación | Resultado |
|---|---|
| `npm test` | **PASS** — `112/112` tests servidor/API/WhatsApp/SEO + `69/69` tests *Dionaea Strike* (`181` totales) |
| `npm run lint:game` | **PASS** — verificación estricta de tipos TypeScript (`0` errores) |
| `npm run build` | **PASS** — `vite build` + `prerender-seo.mjs` (`33` JSON-LD en `15` páginas públicas) |
| `npm run verify:seo` | **PASS** — `995` comprobaciones aprobadas sobre `14` páginas y `32` productos, `0` errores |
| `npm run verify:responsive` | **PASS** — `14/14` páginas × 7 viewports, `4/4` vistas admin × 7 viewports, `5/5` flujos interactivos |
| `npm audit --omit=dev` *(en `integration/pulido`)* | **PASS** — `0` vulnerabilidades en dependencias de producción |
| **Lighthouse móvil *(dist/ local en `integration/pulido`)*** | **Home:** Performance `100` · Accessibility `100` · Best Practices `100` · SEO `100`<br>**Catálogo:** Performance `96` · Accessibility `100` · Best Practices `100` · SEO `100` |
| **Consola / CSP** | `0` errores JS, `0` imágenes rotas y `0` violaciones de CSP |

---

## 6. Guion corto para demo técnica (60 segundos)

> *"Carnívoras Tucumán es un microemprendimiento real de plantas carnívoras que necesitaba ordenar sus consultas sin montar un e-commerce complejo ni pagar infraestructura fija. Armé un catálogo multipágina con Vite y React, optimizado con Sharp y prerenderizado SEO en JSON-LD, conectado a un carrito que construye una consulta validada para WhatsApp con límite seguro de URL y confirmación humana de stock y precio. En producción corre sin costo con Netlify Functions, Netlify Blobs, Google OAuth y cuotas de Gemini persistentes por IP; además mantiene paridad con Express + MongoDB para desarrollo local, CSP estricta sin wildcards y 181 tests automatizados más auditoría Chrome headless y Lighthouse 96–100 en móvil."*

---

## 7. Enlaces internos

- [README y arranque local](../README.md)
- [Informe QA de producción](QA_REPORT.md)
- [Revisión de seguridad](SECURITY_REVIEW.md)
- [Arquitectura](ARCHITECTURE.md) · [Decisiones técnicas](DECISIONS.md) · [API](API.md)
