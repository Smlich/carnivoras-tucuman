# QA Report — Producción (`https://carnivorastucuman.com.ar`)

**Fecha de auditoría:** 2026-12-15 (UTC)  
**Entorno auditado:** Producción real (`https://carnivorastucuman.com.ar`), respaldada por inspección de solo lectura del repositorio local.  
**Herramientas utilizadas:**
- Google Chrome headless (`C:\Program Files\Google\Chrome\Application\chrome.exe`) controlado vía Chrome DevTools Protocol (CDP) en **390×844 px (3x, móvil)**, **768×1024 px (2x, tablet)** y **1280×800 px (1x, escritorio)**. *(Nota: el subagente `browser` no estaba disponible entre las herramientas del worker, por lo que se utilizó Chrome real vía CDP y verificación visual directa sobre capturas completas).*
- Lighthouse CLI (`npx.cmd -y lighthouse`, emulación móvil por defecto) sobre `/` y `/catalogo.html`.

---

## 1. Resumen Ejecutivo

El sitio productivo carga rápido (Lighthouse **99 Performance / 100 Accessibility / 100 Best Practices / 100 SEO** tanto en Home como en Catálogo), sin errores de consola JS, sin fallos de API/red en flujo normal, sin violaciones de Content Security Policy (CSP) y sin imágenes rotas (`57/57` URLs únicas responden HTTP `200`). El flujo de consulta por WhatsApp arma correctamente los ítems, cantidades, precios de referencia, total estimado, nombre del cliente, método de entrega, notas y caracteres especiales/emojis tanto con 1 planta como con varias plantas en móvil y escritorio.

Sin embargo, se detectaron **bugs concretos en UI móvil, copy y despliegue** que conviene corregir antes de la siguiente iteración:
- **0 Bloqueantes** en el flujo principal de consulta por WhatsApp (el usuario puede explorar, filtrar, ampliar fotos, armar el pedido y abrir `https://wa.me/5493816168898?text=...` sin errores).
- **4 Molestos** (recorte horizontal de subtotales y scroll anidado en `CartDrawer` a 390 px con 3+ plantas; nota de catálogo con texto literal roto `(tiempo sin aumentar nuestros precios.).`; solapamiento de `.floating-whatsapp` sobre tarjetas y botones en 390 px; texto truncado por `line-clamp: 2` en el banner de catálogo móvil).
- **7 Detalles** (copy residual que menciona `"Compra sin registro"` / `"post-compra"` / `"Compra simple"`, redirecciones 301 internas en el menú desplegado en producción, `label-content-name-mismatch` en 4 enlaces según Lighthouse, placeholder `admin@carnivorastucuman.com` sin `.ar`, falta de metadatos OG/descripción en `jugar-dionaea.html` y `og:image` compartida en `cuidados.html`, caché corto en assets estáticos según Lighthouse).

---

## 2. Estado del Flujo Cliente y WhatsApp

### Flujo completo recorrido
`Home (/)` → `Catálogo (/catalogo.html)` → `Filtros` (`Todo el catálogo (12)`, `Combos y promos (3)`, `Venus atrapamoscas (2)`, `Otras especies (4)`, `Cultivares (3)`, buscador `"Sawtooth"` → `1` resultado) → `Visor de fotos (CatalogLightbox)` (apertura, imagen cargada, navegación `→` a siguiente ejemplar, cierre) → `Carrito (CartDrawer)` → `Botón/URL de WhatsApp`.

### Validación de sesión y campos obligatorios
- Si el usuario intenta hacer clic en **Enviar consulta por WhatsApp** sin ingresar nombre (`< 2` caracteres), `CartDrawer` (`src/components/CartDrawer.jsx:189-194`) bloquea el envío, enfoca el input y muestra el mensaje de alerta: `Ingresá tu nombre para enviar el pedido por WhatsApp.`.
- Si hay sesión iniciada (`useAuth()`), `CartDrawer.jsx:77-82` precarga automáticamente `user.name` en el campo de nombre y refleja proveedor y correo en el mensaje. Sin sesión activa (caso verificado en producción), incluye `• Cuenta de Google: No registrado (sin cuenta de Google)`.

### Caso A: 1 planta (verificado en 1280 px y 390 px)
- **Selección probada:** `Combo inicial · 3 carnívoras × 1` ($ 13.000), cliente `Facundo Pérez & Cía`, entrega `Retiro en San Miguel de Tucumán`, nota `Paso a retirar hoy 18hs — gracias!`.
- **URL exacta generada (`1280 px` y `390 px` idénticas):**
  ```text
  https://wa.me/5493816168898?text=Hola%2C%20soy%20Facundo%20P%C3%A9rez%20%26%20C%C3%ADa%20y%20quiero%20consultar%20este%20pedido%20en%20Carn%C3%ADvoras%20Tucum%C3%A1n%3A%0A%0A%E2%80%A2%20Combo%20inicial%20%C2%B7%203%20carn%C3%ADvoras%20%C3%97%201%20%E2%80%94%20%24%C2%A013.000%0A%0ATotal%20de%20referencia%3A%20%24%C2%A013.000%0A%0ADatos%20del%20cliente%3A%0A%E2%80%A2%20Nombre%3A%20Facundo%20P%C3%A9rez%20%26%20C%C3%ADa%0A%E2%80%A2%20Cuenta%20de%20Google%3A%20No%20registrado%20(sin%20cuenta%20de%20Google)%0A%E2%80%A2%20Entrega%3A%20Retiro%20en%20San%20Miguel%20de%20Tucum%C3%A1n%0A%E2%80%A2%20Nota%3A%20Paso%20a%20retirar%20hoy%2018hs%20%E2%80%94%20gracias!%0A%0A%C2%BFPodr%C3%ADan%20confirmar%20disponibilidad%2C%20precio%20vigente%20y%20entrega%3F%20Gracias.
  ```
- **Texto decodificado completo:**
  ```text
  Hola, soy Facundo Pérez & Cía y quiero consultar este pedido en Carnívoras Tucumán:

  • Combo inicial · 3 carnívoras × 1 — $ 13.000

  Total de referencia: $ 13.000

  Datos del cliente:
  • Nombre: Facundo Pérez & Cía
  • Cuenta de Google: No registrado (sin cuenta de Google)
  • Entrega: Retiro en San Miguel de Tucumán
  • Nota: Paso a retirar hoy 18hs — gracias!

  ¿Podrían confirmar disponibilidad, precio vigente y entrega? Gracias.
  ```

### Caso B: Varias plantas y cantidades > 1 (verificado en 1280 px y 390 px)
- **Selección probada:** `Combo inicial · 3 carnívoras × 2` ($ 26.000) + `Combo · 3 carnívoras medianas × 1` ($ 16.000) + `Sarracenia pequeña × 1` ($ 4.000), entrega `Envío en Tucumán (a coordinar)`, nota con emoji `Barrio Norte · horario tarde 🌱`.
- **URL exacta generada (`1280 px` y `390 px` idénticas):**
  ```text
  https://wa.me/5493816168898?text=Hola%2C%20soy%20Facundo%20P%C3%A9rez%20%26%20C%C3%ADa%20y%20quiero%20consultar%20este%20pedido%20en%20Carn%C3%ADvoras%20Tucum%C3%A1n%3A%0A%0A%E2%80%A2%20Combo%20inicial%20%C2%B7%203%20carn%C3%ADvoras%20%C3%97%202%20%E2%80%94%20%24%C2%A026.000%0A%E2%80%A2%20Combo%20%C2%B7%203%20carn%C3%ADvoras%20medianas%20%C3%97%201%20%E2%80%94%20%24%C2%A016.000%0A%E2%80%A2%20Sarracenia%20peque%C3%B1a%20%C3%97%201%20%E2%80%94%20%24%C2%A04.000%0A%0ATotal%20de%20referencia%3A%20%24%C2%A046.000%0A%0ADatos%20del%20cliente%3A%0A%E2%80%A2%20Nombre%3A%20Facundo%20P%C3%A9rez%20%26%20C%C3%ADa%0A%E2%80%A2%20Cuenta%20de%20Google%3A%20No%20registrado%20(sin%20cuenta%20de%20Google)%0A%E2%80%A2%20Entrega%3A%20Env%C3%ADo%20en%20Tucum%C3%A1n%20(a%20coordinar)%0A%E2%80%A2%20Nota%3A%20Barrio%20Norte%20%C2%B7%20horario%20tarde%20%F0%9F%8C%B1%0A%0A%C2%BFPodr%C3%ADan%20confirmar%20disponibilidad%2C%20precio%20vigente%20y%20entrega%3F%20Gracias.
  ```
- **Texto decodificado completo:**
  ```text
  Hola, soy Facundo Pérez & Cía y quiero consultar este pedido en Carnívoras Tucumán:

  • Combo inicial · 3 carnívoras × 2 — $ 26.000
  • Combo · 3 carnívoras medianas × 1 — $ 16.000
  • Sarracenia pequeña × 1 — $ 4.000

  Total de referencia: $ 46.000

  Datos del cliente:
  • Nombre: Facundo Pérez & Cía
  • Cuenta de Google: No registrado (sin cuenta de Google)
  • Entrega: Envío en Tucumán (a coordinar)
  • Nota: Barrio Norte · horario tarde 🌱

  ¿Podrían confirmar disponibilidad, precio vigente y entrega? Gracias.
  ```
- **Evaluación del payload:** Saludo, nombre, ítems, cantidades, precios parciales, total de referencia, estado de cuenta, entrega, nota con emoji (`🌱` → `%F0%9F%8C%B1`), acentos (`é`, `í`, `ñ`), `&` (`%26`), signos (`·`, `×`, `—`, `•`, `¿`) y la nota final `¿Podrían confirmar disponibilidad, precio vigente y entrega? Gracias.` se codifican correctamente con `encodeURIComponent` (`src/utils/whatsapp.js:42-83`). *(Nota menor: `Intl.NumberFormat` inserta `\u00A0` entre `$` y el número, codificado como `%24%C2%A0`, válido en WhatsApp).*

---

## 3. Bugs Priorizados

### Bloqueante
*No se encontraron bugs bloqueantes que impidan navegar, filtrar, inspeccionar fotos o enviar la consulta por WhatsApp.*

### Molesto

1. **Subtotales del carrito recortados a la derecha y doble scroll vertical en 390 px con 3+ plantas**
   - **Página / Componente:** `CartDrawer` (`src/components/CartDrawer.jsx`, `src/styles.css:2911-2920`, `src/mobile-catalog.css:429-437`).
   - **Pasos para reproducir:**
     1. Abrir `/catalogo.html` en un viewport de **390 px**.
     2. Agregar 3 productos distintos al pedido (ej. `Combo inicial · 3 carnívoras` × 2, `Combo · 3 carnívoras medianas` × 1, `Sarracenia pequeña` × 1).
     3. Abrir **Mi pedido**.
   - **Evidencia observada:** En `qa-cart-multi-390.png`, `.cart-items` tiene `max-height: 32dvh` y `overflow-y: auto` dentro de `.cart-drawer` (que también tiene `overflow-y: auto`). Al aparecer la barra de desplazamiento vertical dentro de `.cart-items`, los precios `$ 26.000` y `$ 16.000` quedan recortados en su último dígito contra el borde derecho y el 3.º ítem queda partido verticalmente antes del bloque `COMPLETÁ TU PEDIDO`.

2. **Nota de precios en Catálogo muestra texto literal roto `(tiempo sin aumentar nuestros precios.).`**
   - **Página / Componente:** `/catalogo.html` — `ProductCatalog` (`src/components/ProductCatalog.jsx:205-208`) + `defaultSiteSettings.priceFreezeLabel` (`src/data/site-defaults.js:84`).
   - **Pasos para reproducir:**
     1. Entrar a `https://carnivorastucuman.com.ar/catalogo.html` en cualquier viewport.
     2. Leer la línea bajo la barra `"Mostrando 12 de 12 ejemplares"`.
   - **Evidencia observada:** Se renderiza literalmente `Precios de referencia en pesos argentinos. Tocá cualquier foto para ampliarla. (tiempo sin aumentar nuestros precios.).`, con doble punto `.).` y sin incluir la duración real (`2 años, 4 meses...`), porque `ProductCatalog.jsx:207` concatena `settings.priceFreezeLabel` (diseñado como subtítulo sobre el contador en `HeroSection.jsx:119`) entre paréntesis seguido de otro punto. Visible en `qa-catalogo-1280.png` y `qa-catalogo-390.png`.

3. **Subtítulo del banner en Catálogo se corta en móvil con `line-clamp: 2`**
   - **Página / Componente:** `/catalogo.html` — `PageBanner` / `src/mobile-catalog.css:24-25` (y `273-274`).
   - **Pasos para reproducir:**
     1. Abrir `https://carnivorastucuman.com.ar/catalogo.html` en **390 px**.
     2. Observar el texto debajo del `<h1>` `"Plantas carnívoras en Tucumán."`.
   - **Evidencia observada:** En `qa-catalogo-390.png`, el párrafo queda truncado en `Filtrá por especie, ampliá cada foto en alta calidad y armá tu pedido por WhatsApp con precios congelados desde...` (ocultando `"2024."`).

4. **Botón flotante `¿Dudas? Escribinos ↗` se superpone con elementos interactivos y fotos en 390 px**
   - **Página / Componente:** `StoreLayout` / `.floating-whatsapp` (`src/styles.css`, presente en todas las páginas públicas).
   - **Pasos para reproducir:**
     1. Abrir `/`, `/catalogo.html` o `/juegos.html` en **390 px**.
     2. Observar la esquina inferior derecha de la pantalla.
   - **Evidencia observada:** En `qa-catalogo-390.png`, `.floating-whatsapp` tapa parcialmente el botón `Ampliar ↗` de la segunda tarjeta de producto; en `qa-juegos-390.png` tapa el pie de la tarjeta de `Dionaea Strike`; en `qa-home-390.png` se apoya sobre la foto principal del hero. Además, en `qa-catalogo-390.png`, la píldora `Ampliar ↗` dentro de las tarjetas se superpone al texto incrustado en las fotos de los combos.

### Detalle

5. **Copy residual de "compra" en lugar de "consulta"**
   - **Página / Componente:**
     - `CartDrawer.jsx:325`: muestra **`Compra sin registro`** dentro del bloque `ESTADO DE CUENTA` (`qa-cart-1plant-1280.png`, `qa-cart-multi-390.png`).
     - `site-defaults.js:152` (Home, tarjeta 3): **`Acompañamiento post-compra`** (`qa-home-1280.png` previo / trust strip).
     - `site-defaults.js:184` / `HomeHighlights.jsx:205` (Home): eyebrow **`COMPRA SIMPLE Y DIRECTA`**.
     - `site-defaults.js:265` / `ContactoPage.jsx:16` (`/contacto.html`): **`asesoramiento post-compra`**.
   - **Impacto:** Aunque la UI aclara `"Sin cobro en la web"` y `"Enviar consulta por WhatsApp"`, conviene unificar estos 4 textos a `"Consulta sin registro"`, `"Acompañamiento post-consulta"` / `"después de tu compra"` y `"Consulta simple y directa"` para evitar ambigüedad.

6. **Enlaces de navegación en producción usan rutas sin `.html` y generan 301 en cada clic**
   - **Página / Componente:** Header/Home/Catálogo en el despliegue actual de producción (`https://carnivorastucuman.com.ar`).
   - **Evidencia observada:** Los enlaces renderizados en producción apuntan a `/catalogo`, `/vivero`, `/cuidados`, `/juegos`, `/contacto`, `/venus-atrapamoscas`, `/drosera`, `/sarracenia`, `/nepenthes`, `/pinguicula`, `/privacidad`, `/terminos`, `/devoluciones`, todos devolviendo **HTTP 301 → `/*.html`** según `netlify.toml`. *(En el repositorio local `src/components/SiteHeader.jsx:9-22` ya figuran con `.html`, por lo que corresponde a una versión aún no desplegada en producción).*

7. **Píldoras de navegación rápida y filtros en 390 px quedan cortadas en el borde derecho sin indicador de scroll**
   - **Página / Componente:** `SiteHeader` (`.quick-nav` en `src/mobile-home-nav.css`) y `ProductCatalog` (`.filter-list` en `src/mobile-catalog.css`).
   - **Evidencia observada:** En `qa-home-390.png` y `qa-catalogo-390.png` se ve `"Con..."` (Contacto) y `"Venus..."` (Venus atrapamoscas) cortados a la mitad en el borde derecho del viewport de 390 px, sin degradado ni flecha que indique desplazamiento horizontal.

8. **Lighthouse `label-content-name-mismatch` en 4 enlaces clave**
   - **Página / Componente:** `.brand`, `.footer-brand`, `.floating-whatsapp`, `.contact-card__instagram`.
   - **Evidencia observada:** Lighthouse reporta `score=0` en la auditoría informativa `label-content-name-mismatch` porque el `aria-label` (ej. `"Consultar por WhatsApp al vivero"`) no contiene el texto visible (`"¿Dudas? Escribinos"`), lo cual afecta a usuarios de control por voz.

9. **Faltan metadatos SEO/OG en `jugar-dionaea.html` y `og:image` repetida en `cuidados.html`**
   - **Página / Componente:** `jugar-dionaea.html` y `cuidados.html`.
   - **Evidencia observada:** `jugar-dionaea.html` carece de `meta[name="description"]`, `link[rel="canonical"]`, `og:*` y `twitter:card` (solo tiene `<title>`). En `cuidados.html`, `og:image` apunta a `https://carnivorastucuman.com.ar/images/og/og-vivero.jpg` en lugar de una imagen propia de cuidados. (`admin.html` y `404` tampoco tienen OG/canonical, aceptable por tratarse de vistas utilitarias/noindex).

10. **Placeholder de email en Login de Admin omite `.ar`**
    - **Página / Componente:** `AdminLogin` (`admin.html`, `src/components/admin/AdminLogin.jsx`).
    - **Evidencia observada:** En `qa-admin-1280.png`, el input de correo tiene placeholder `admin@carnivorastucuman.com` mientras el dominio oficial del sitio es `carnivorastucuman.com.ar`.

11. **Oportunidades menores de caché y entrega de recursos detectadas por Lighthouse**
    - **Evidencia observada:** `cache-insight` (~14 KiB en Home / ~26 KiB en Catálogo), `image-delivery-insight` (~25 KiB / ~52 KiB) y `unused-javascript` (~32 KiB en Home).

---

## 4. Métricas Lighthouse Base (Móvil)

Ejecutado directamente contra producción con `npx.cmd -y lighthouse` usando Chrome headless:

| Página | URL | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Home** | `https://carnivorastucuman.com.ar/` | **99** | **100** | **100** | **100** | 1.6 s | 1.6 s | 10 ms | 0 | 2.2 s |
| **Catálogo** | `https://carnivorastucuman.com.ar/catalogo.html` | **99** | **100** | **100** | **100** | 1.3 s | 1.9 s | 10 ms | 0 | 1.8 s |

**Auditorías por debajo de 0.9:**
- **Home:** `label-content-name-mismatch` (0), `network-dependency-tree-insight` (0), `max-potential-fid` (0.14 / 430 ms), `unused-javascript` (0.5 / ~32 KiB), `cache-insight` (0.5 / ~14 KiB), `image-delivery-insight` (0.5 / ~25 KiB), `render-blocking-insight` (0.5).
- **Catálogo:** `label-content-name-mismatch` (0), `network-dependency-tree-insight` (0), `max-potential-fid` (0.57 / 230 ms), `cache-insight` (0.5 / ~26 KiB), `image-delivery-insight` (0.5 / ~52 KiB), `render-blocking-insight` (0.5).

---

## 5. Checklist de Páginas Recorridas

*Criterio de verificación: consola JS, CSP (`securitypolicyviolation`), errores de red/API, responsive en 390 / 768 / 1280 px, carga HTTP `200` de imágenes (`57/57` únicas OK) y revisión de copy de consulta.*

| Página / Flujo | Consola / CSP | Red / API | Responsive 390 / 768 / 1280 | Enlaces / Imágenes | Copy "consulta" / Meta OG |
|---|---|---|---|---|---|
| `index.html` (`/`) | OK (0 errores, 0 CSP) | OK (`200`) | 0 overflow; en 390 px quick-nav recorta `"Con..."` | `57/57` imgs OK; links internos 301 → `.html` | Detalle: `"Acompañamiento post-compra"`, `"Compra simple y directa"`; OG completo |
| `catalogo.html` | OK (0 errores, 0 CSP) | OK (`200`) | 0 overflow; en 390 px `line-clamp:2` corta lead y `.floating-whatsapp` tapa `"Ampliar"` | Imgs OK; links 301 → `.html` | Molesto: `(tiempo sin aumentar nuestros precios.).`; OG completo |
| `cuidados.html` | OK | OK | OK en 390 / 768 / 1280 | Imgs OK | OK; reutiliza `og-vivero.jpg` |
| `vivero.html` | OK | OK | OK en 390 / 768 / 1280 | Imgs OK | OK; OG completo |
| `juegos.html` | OK | OK | 0 overflow; en 390 px `.floating-whatsapp` pisa borde inferior de card | Imgs OK | OK; OG completo |
| `jugar-dionaea.html` | OK | OK | OK en 390 / 768 / 1280 | OK | Falta `description`, `canonical` y `og:*` |
| `contacto.html` | OK | OK | OK en 390 / 768 / 1280 | OK (`+54 9 381 616 8898`, IG, WA) | Detalle: `"asesoramiento post-compra"`; OG completo |
| `privacidad.html` | OK | OK | OK en 390 / 768 / 1280 | OK | OK; OG completo |
| `terminos.html` | OK | OK | OK en 390 / 768 / 1280 | OK | OK; OG completo |
| `devoluciones.html` | OK | OK | OK en 390 / 768 / 1280 | OK | OK; OG completo |
| `venus-atrapamoscas.html` | OK | OK | OK en 390 / 768 / 1280 | OK (precios coinciden con API) | OK; OG completo |
| `drosera.html` | OK | OK | OK en 390 / 768 / 1280 | OK (precios coinciden con API) | OK; OG completo |
| `sarracenia.html` | OK | OK | OK en 390 / 768 / 1280 | OK (precios coinciden con API) | OK; OG completo |
| `nepenthes.html` | OK | OK | OK en 390 / 768 / 1280 | OK (sin stock activo, CTA WA estacional) | OK; OG completo |
| `pinguicula.html` | OK | OK | OK en 390 / 768 / 1280 | OK (sin stock activo, CTA WA estacional) | OK; OG completo |
| `/no-existe-qa-404` (`404.html`) | OK | HTTP `404` esperado | OK en 390 / 768 / 1280 | Botones a inicio/catálogo/cuidados/contacto OK | OK (vista 404 sin OG) |
| Login Google (`AccountMenu`) | OK | `/api/auth/status` `200`, `/api/auth/google/start` `302` a `accounts.google.com` | OK en 390 / 1280 | Botón `"Continuar con Google"` + correo disponibles | OK |
| `admin.html` | OK | `/api/admin/auth/session?meta=1` `200` | OK en 390 / 768 / 1280 | Acceso usuario/pass y Google autorizado visibles | Detalle: placeholder `.com` en vez de `.com.ar` |

---

## 6. Rutas de las Capturas "Antes"

Todas las capturas corresponden a ventana completa del viewport indicado, tomadas en `https://carnivorastucuman.com.ar`:

- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-home-1280.png` — Home en escritorio 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-home-768.png` — Home en tablet 768 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-home-390.png` — Home en móvil 390 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-catalogo-1280.png` — Catálogo en 1280 px con nota de precio rota
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-catalogo-390.png` — Catálogo en 390 px con lead cortado y solapamientos
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-lightbox-1280.png` — Visor CatalogLightbox en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-cart-1plant-1280.png` — Carrito con 1 planta en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-cart-1plant-390.png` — Carrito con 1 planta en 390 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-cart-multi-1280.png` — Carrito con varias plantas en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-cart-multi-390.png` — Carrito 390 px con subtotales recortados a la derecha
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-cuidados-390.png` — Guía de cuidados en móvil 390 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-juegos-390.png` — Juegos en móvil 390 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-especie-venus-1280.png` — Ficha de Venus atrapamoscas en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-404-1280.png` — Página 404 personalizada en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-account-menu-1280.png` — Menú de cuenta con Google y correo
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-admin-1280.png` — Login de administrador en 1280 px
- `C:\Users\Facundo\.gemini\antigravity\brain\cf6981eb-51cd-42ed-a85d-53738976b5e8\qa-admin-390.png` — Login de administrador en 390 px
