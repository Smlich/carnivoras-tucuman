# Carnívoras Tucumán

Catálogo web multipágina para **Carnívoras Tucumán**, un microemprendimiento de plantas carnívoras en San Miguel de Tucumán, Argentina — y, a la vez, proyecto de muestra full-stack de su desarrollador.

> **Modelo real del negocio:** la web **no vende ni cobra en línea**. El cliente explora especies disponibles, revisa cuidados, arma su selección en el carrito y envía una **consulta estructurada por WhatsApp** (`https://wa.me/...`). El dueño confirma disponibilidad, precio vigente y modalidad de entrega personalmente por chat.

- **Sitio en producción:** [https://carnivorastucuman.com.ar](https://carnivorastucuman.com.ar)
- **Caso de estudio técnico:** [`docs/PORTFOLIO_CASE_STUDY.md`](docs/PORTFOLIO_CASE_STUDY.md)
- **Auditoría QA y seguridad:** [`docs/QA_REPORT.md`](docs/QA_REPORT.md) · [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md)

---

## Qué resuelve la web

1. **Catálogo consultable al instante (`/catalogo.html`)**: búsqueda normalizada sin tildes, filtros por especie/categoría (`Combos`, `Venus atrapamoscas`, `Otras especies`, `Cultivares`), bloque claro **Cómo comprar** en 3 pasos y visor ampliado (`CatalogLightbox`) con fotos reales del vivero.
2. **Consulta lista para WhatsApp (`CartDrawer` + `src/utils/whatsapp.js`)**: arma un mensaje prolijo con saludo rioplatense, cada planta con cantidad y precio de referencia, total estimado, nombre del cliente (precargado si inició sesión con Google), modalidad de entrega, nota opcional y la aclaración `"Precio y stock a confirmar por WhatsApp."`, respetando un límite seguro de URL (`<= 1800` caracteres) sin romper emojis.
3. **Guía botánica y especies indexables**: `/cuidados.html` y fichas por género (`/venus-atrapamoscas.html`, `/drosera.html`, `/sarracenia.html`, `/nepenthes.html`, `/pinguicula.html`) con prerenderizado estático y datos estructurados JSON-LD.
4. **Vivero, contacto, juegos y panel admin**: álbum de 24 fotos reales (`/vivero.html`), contacto directo (`/contacto.html`), minijuego **Dionaea Strike** (`/juegos.html`, `/jugar-dionaea.html`), asistente botánico opcional con Gemini API y panel `/admin.html` (`noindex`) para gestionar catálogo, textos y consultas.

---

## Stack técnico

- **Frontend:** Vite 8 + React 19 (multipágina), Tailwind CSS 4 + CSS modular responsive, `<picture>` con variantes optimizadas por Sharp (`WebP`/JPEG).
- **SEO & Prerender:** `scripts/prerender-seo.mjs` genera HTML inicial, Open Graph/Twitter cards, `sitemap.xml`, `robots.txt`, `llms.txt`, `merchant-feed.xml` y valida bloques JSON-LD.
- **Backend dual compatible:**
  - **Producción (Netlify):** `netlify/functions/api.mjs` (`/api/*`) sobre **Netlify Blobs**, con Google OAuth (PKCE), sesiones firmadas, panel admin y cuota de Gemini.
  - **Local / MERN opcional:** servidor **Express 5** (`server/src`) + **MongoDB Atlas** (Mongoose) + Better Auth + Helmet + Zod (`npm start`).
- **Calidad y CI:** Node test runner + `tsx --test` (`180` tests: `111` de API/utilidades + `69` de *Dionaea Strike*), verificación SEO (`verify:seo`), auditoría responsive con Chrome headless (`verify:responsive`), Dependabot y `npm audit --omit=dev` en GitHub Actions.

---

## Decisiones de seguridad y privacidad

- **CSP estricta (`public/_headers` y `server/src/app.js`):** sin wildcards `https:` en `img-src` ni `frame-src` (solo `'self'` y orígenes explícitos de avatares OAuth).
- **Protección de API y panel admin:** rutas `/api/admin/*` protegidas con sesión `HttpOnly; SameSite=Lax` (`Secure` en HTTPS/prod) y cabecera `X-Admin-Request`; validación con Zod; límites de tamaño de body (`413`); respuestas `5xx` sin detalles internos.
- **Anti-abuso sin costo:** throttle de login admin por `ip` e `ip:email` y cuota diaria de Gemini persistente por IP hasheada con SHA-256 en Netlify Blobs.
- **Secretos aislados:** `.env` ignorado por Git y ausente del historial; política de reporte en [`SECURITY.md`](SECURITY.md).

---

## Cómo correrlo localmente

Requisitos: **Node.js 22.12+, 24.x o 26.x** y **npm**. *(En Windows PowerShell, usar `npm.cmd` si la ejecución de `npm.ps1` está restringida).*

```bash
# 1. Instalar dependencias bloqueadas
npm.cmd ci

# 2. (Opcional) Copiar variables de ejemplo si vas a usar MongoDB, OAuth o Gemini
#    Sin .env funciona igual con datos demo locales para frontend y tests.
cp .env.example .env

# 3. Levantar frontend + API Express local (http://localhost:5173)
npm.cmd run dev:all
#    O solo frontend:
npm.cmd run dev
```

### Comandos de verificación

```bash
npm.cmd test                # 111 tests API/WhatsApp/utils + 69 tests Dionaea Strike
npm.cmd run build           # Vite build + prerender SEO (dist/)
npm.cmd run verify:seo      # 995 comprobaciones SEO / Schema / Open Graph
npm.cmd run verify:responsive # Chrome headless en 14 páginas x 7 viewports + 4 vistas admin + 5 flujos
npm.cmd audit --omit=dev    # Auditoría de dependencias productivas (0 vulnerabilidades)
```

---

## Antes y después del pulido (resumen)

| Aspecto | Antes (producción inicial) | Después (rama `integration/pulido`) |
|---|---|---|
| **WhatsApp & CartDrawer móvil (390 px)** | Subtotales recortados a la derecha y doble scroll vertical con 3+ plantas; `"Compra sin registro"` | Sin doble scroll ni subtotales recortados; límite seguro `<= 1800` chars sin romper emojis; `"Consulta sin registro"` y nota visible de confirmación por WhatsApp |
| **Catálogo** | Nota literal rota `(tiempo sin aumentar nuestros precios.).`; lead cortado con `line-clamp: 2`; `Ampliar ↗` sobre texto de fotos | Nota formateada con duración real; subtítulo completo; botón `Ampliar ↗` bajo la foto; bloque **Cómo comprar** (3 pasos) en Home y Catálogo |
| **Botón flotante WhatsApp y `404`** | Botón tapaba tarjetas/CTAs en 390 px; sin indicador de scroll en pills | Botón compacto con holgura sin solapar controles; fade visual de scroll horizontal; `public/404.html` alineado a la paleta oficial |
| **CSP y API** | `img-src https:` y `frame-src https:` permisivos; sin tope de payload en Netlify | Orígenes acotados (`0` violaciones CSP); límites de body, throttle de login por IP y cuota Gemini persistente por IP; `0` vulnerabilidades en `audit` |
| **Lighthouse móvil** | Home `99/100/100/100` · Catálogo `99/100/100/100` (`label-content-name-mismatch` = 0) | Home `100/100/100/100` · Catálogo `96/100/100/100` (`label-content-name-mismatch` = 1) |

Más capturas comparativas en [`docs/screenshots/`](docs/screenshots) y el caso completo en [`docs/PORTFOLIO_CASE_STUDY.md`](docs/PORTFOLIO_CASE_STUDY.md).

---

## Estructura principal

```text
├── index.html, catalogo.html, vivero.html, cuidados.html, juegos.html, ...
├── src/
│   ├── components/         # Hero, ProductCatalog, CartDrawer, HowToBuySection, admin/
│   ├── utils/whatsapp.js   # Armado y truncado seguro del mensaje y URL de WhatsApp
│   ├── data/               # Catálogo base, galería, especies SEO y textos por defecto
│   └── games/dionaea-strike/
├── netlify/functions/api.mjs # API productiva serverless sobre Netlify Blobs
├── server/                 # Servidor Express + MongoDB + tests unitarios/integración
├── scripts/                # prerender-seo.mjs, verify-gsc-seo.mjs, verify-responsive-qa.mjs
├── public/_headers         # Cabeceras de seguridad, CSP y caché
└── docs/                   # QA_REPORT.md, SECURITY_REVIEW.md, PORTFOLIO_CASE_STUDY.md y guías
```

---

## Revisión antes del merge final

Las condiciones legales, retiro, envíos por Uber, medios de pago y correo de seguridad ya quedaron actualizados en [`privacidad.html`](privacidad.html), [`terminos.html`](terminos.html), [`devoluciones.html`](devoluciones.html) y [`SECURITY.md`](SECURITY.md). Antes de pasar a `main`, solo resta confirmar desde `/admin.html` que los precios y el stock publicados coincidan con el stock actual del vivero.
