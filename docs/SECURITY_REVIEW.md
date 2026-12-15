# Revisión de Seguridad — Carnívoras Tucumán

Revisión proporcional a un microemprendimiento sobre la arquitectura dual (sitio estático + Netlify Functions/Blobs + servidor Express/MongoDB opcional).

---

## 1. Resumen de qué se revisó y qué se corrigió

### 1.1 Content Security Policy (`public/_headers` y `server/src/app.js`)
- **Hallazgo:** `public/_headers` y la configuración de `helmet` en `server/src/app.js` incluían wildcards `frame-src 'self' https:` e `img-src ... https:`.
- **Auditoría real de fuentes en el código:**
  - **Imágenes:** assets propios (`'self'`, `/images/**`, `/api/media/**`), previsualizaciones locales en `src/services/assistant-api.js` (`blob:`, `data:`), avatares de Google OAuth (`https://lh3.googleusercontent.com`, `https://*.googleusercontent.com`) y avatares de Facebook OAuth en `netlify/functions/api.mjs` (`https://*.fbcdn.net`, `https://platform-lookaside.fbsbx.com`, `https://graph.facebook.com`).
  - **Iframes / embeds:** el único `<iframe>` del repositorio vive en `src/components/GamesSection.jsx` y el único juego registrado (`src/data/games.js`) apunta a `/jugar-dionaea.html` (`'self'`). No hay embeds de YouTube, Maps ni terceros activos.
- **Corrección:** se reemplazaron los wildcards `https:` en `public/_headers` y `server/src/app.js` por:
  - `frame-src 'self'`
  - `img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.googleusercontent.com https://*.fbcdn.net https://platform-lookaside.fbsbx.com https://graph.facebook.com`
- **Prueba en navegador:** verificado en Chrome headless sobre el build local (`npm.cmd run build` + `npm.cmd run preview`) inyectando la política de `public/_headers` en las 15 rutas públicas y de juego (`/`, `/catalogo.html`, `/vivero.html`, `/cuidados.html`, `/juegos.html`, `/jugar-dionaea.html`, `/contacto.html`, `/venus-atrapamoscas.html`, `/drosera.html`, `/sarracenia.html`, `/nepenthes.html`, `/pinguicula.html`, `/privacidad.html`, `/terminos.html`, `/devoluciones.html`): **0 violaciones de CSP**.

### 1.2 Panel admin y API (`netlify/functions/api.mjs` y `server/src/**`)
- **Protección de rutas admin:**
  - Todas las rutas bajo `/api/admin/*` (excepto `GET /api/admin/auth/session`, `POST /api/admin/auth/login` y `POST /api/admin/auth/logout`) exigen sesión válida (`resolveNetlifyAdminUser` en Netlify; `createRequireAdmin` en `server/src/middleware/require-admin.js`), origen mismo sitio y cabecera `X-Admin-Request: 1` en mutaciones.
- **Cookies de sesión:**
  - `ct_admin_session`, `ct_user_session`, `ct_oauth_state` y `ct_visit_v1` se emiten con `HttpOnly`, `SameSite=Lax` y `Secure` cuando la solicitud es HTTPS o `NODE_ENV=production` (`server/src/auth/admin-session.js`, `server/src/utils/visit-analytics.js`, `server/src/auth/create-auth.js`).
- **Validación y manejo de errores:**
  - Entradas validadas con Zod (`server/src/schemas/admin-schemas.js`, `assistant-schemas.js`, `game-runtime-schemas.js`); precios de `/api/orders` recalculados en servidor (`resolveOrderItems`) y `media` validada por firma mágica (`validateAndDecodeImageBase64`).
  - Errores `5xx` devuelven mensajes genéricos sin stack traces ni detalles internos (`errorResponse(500, 'INTERNAL_ERROR', ...)` en `api.mjs`; `statusCode < 500 ? error.message : 'Ocurrió un error interno.'` en `app.js`).
- **Correcciones aplicadas en `netlify/functions/api.mjs`:**
  1. **Límites de tamaño en JSON (`parseJsonBody`):** antes no existía límite en la función de Netlify. Se agregaron topes explícitos (`16 KB` por defecto, `128 KB` para `settings` y config de juegos, `3 MB` para subida de imágenes y asistente multimodal) devolviendo `413 PAYLOAD_TOO_LARGE`.
  2. **Rate limit y cuota Gemini persistente por IP (`assistant-daily-quota`):** `checkAssistantLimit` (`8 req / 10 min`) vive en memoria y se reinicia ante cold starts en serverless. Se agregó un tope diario persistente en Netlify Blobs por IP hasheada con SHA-256 (`perIpLimit = 25/día` cuando el límite global `> 20`, respetando límites bajos configurados por `GEMINI_DAILY_LIMIT`) con reembolso en errores `>= 500`, evitando que una sola IP agote la cuota global diaria.
  3. **Throttle de login admin (`admin-login-throttle`):** se sumó control por IP (`ip:<ip>`, máx. `20` intentos fallidos / 15 min) además del bloqueo por `ip:email` (`loginMax`, por defecto `10`), y poda acotada a `500` entradas para evitar crecimiento ilimitado del blob.
  4. **Validación de parámetros de ruta en admin:** validación estricta de `slug`/`id` en `DELETE` de productos, galería, juegos y pedidos (`/api/admin/*`).

### 1.3 Secretos e historial Git
- `.gitignore` excluye `.env` y `.env.*` (manteniendo `!.env.example`).
- `git log --all --full-history -- .env` y `git ls-files .env` devolvieron salida vacía: `.env` nunca fue trackeado ni commiteado al historial.
- `.env.example` verificado: contiene solo claves vacías o valores de desarrollo local no sensibles (`PORT`, `MONGODB_DATABASE`, `CORS_ORIGINS` locales, `GEMINI_MODEL`, `GEMINI_DAILY_LIMIT`).

### 1.4 Higiene gratuita de repositorio y CI
- Creado [`.github/dependabot.yml`](../.github/dependabot.yml) con actualizaciones semanales para `npm` y `github-actions`.
- Actualizado [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) agregando `npm audit --omit=dev` en el flujo de CI sin costo adicional.
- Creado [`SECURITY.md`](../SECURITY.md) en español rioplatense con alcance y canal de reporte (`[[PENDIENTE: email de seguridad]]` y reporte privado de GitHub).

### 1.5 Textos legales (`privacidad.html`, `terminos.html`, `devoluciones.html`)
- Actualizadas las tres páginas para reflejar explícitamente el modelo real del negocio: **la web no vende ni cobra en línea; solo arma la consulta, y precio vigente, stock y entrega se confirman por WhatsApp**.
- Actualizada en `privacidad.html` la descripción del contador de visitas (menciona `sessionStorage`, cookie técnica `ct_visit_v1` de 30 min y hash diario temporal sin IP en claro) y la mención al asistente botánico con Gemini.
- Marcados todos los datos faltantes del negocio con `[[PENDIENTE: ...]]` sin inventar información.

---

## 2. Datos y tareas pendientes (`[[PENDIENTE: ...]]`)

Antes de anunciar lanzamiento formal o completar la documentación legal/seguridad, el titular del negocio debe reemplazar los siguientes marcadores:

1. **En `privacidad.html`, `terminos.html` y `devoluciones.html`:**
   - `[[PENDIENTE: nombre completo o razón social del titular]]`
   - `[[PENDIENTE: número de CUIT]]`
   - `[[PENDIENTE: domicilio legal en Tucumán]]`
2. **En `privacidad.html`:**
   - `[[PENDIENTE: plazo de conservación de datos]]`
3. **En `terminos.html`:**
   - `[[PENDIENTE: medios de pago aceptados, ej. efectivo / transferencia]]`
   - `[[PENDIENTE: zona o dirección de retiro]]`
   - `[[PENDIENTE: días y horarios]]`
   - `[[PENDIENTE: zonas y localidades cubiertas]]`
   - `[[PENDIENTE: tarifas y plazo de entrega]]`
4. **En `devoluciones.html`:**
   - `[[PENDIENTE: zona de retiro y horarios]]`
   - `[[PENDIENTE: plazo en horas tras la entrega]]`
5. **En `SECURITY.md`:**
   - `[[PENDIENTE: email de seguridad]]`
6. **Futuros embeds externos de juegos:** si desde `/admin.html` se configurara en el futuro un `embedUrl` / `adminEmbedUrl` externo (por fuera de `'self'`), habrá que agregar su origen exacto a `frame-src` en `public/_headers` y `server/src/app.js`.

---

## 3. Resultados de verificación

- `npm.cmd test`: **PASS** (`103/103` en `server/test/**/*.test.js` + `69/69` en `src/games/dionaea-strike/game/*.test.ts`).
- `npm.cmd run build`: **PASS** (`vite build` + `prerender-seo.mjs`, `33` JSON-LD validados en `15` páginas públicas).
- `npm.cmd run verify:seo`: **PASS** (`995` comprobaciones aprobadas, `0` errores).
- `npm.cmd audit --omit=dev`: **PASS** (`found 0 vulnerabilities`).
- **CSP en build local (`npm.cmd run preview` + Chrome headless):** **PASS** (`0` violaciones de CSP en las `15` rutas públicas y de juego).
- `npm.cmd run verify:responsive`: **FAIL parcial (exit 1)** — `14/14` páginas públicas × `7` viewports **PASS**, `5/5` flujos interactivos (`360px` y `1280px`) **PASS**, `admin:overview`/`admin:account`/`admin:settings` **PASS**; falla únicamente `admin:products` en los `7` viewports por el 404 preexistente de `/images/catalog/venus-small.png` en `src/components/admin/AdminProductsTab.jsx:20` (fuera de la matriz de propiedad de `security`, ya asignado a `@fixer`).
