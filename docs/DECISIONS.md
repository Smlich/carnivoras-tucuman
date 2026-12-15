# Decisiones técnicas

## ADR-001 — Empezar con una tienda frontend

**Decisión:** la primera entrega usa React y Vite, con datos locales y pedidos por WhatsApp.

**Motivo:** mostrar una experiencia de compra útil pronto y aprender la interfaz antes de sumar servidor y base de datos.

**Consecuencia:** el carrito solo vive en el navegador y WhatsApp no confirma stock. El catálogo se migrará a una API en la etapa MERN.

## ADR-002 — Fotos fieles al catálogo

**Decisión:** usar exclusivamente las fotos reales compartidas por el negocio para representar las plantas.

**Motivo:** que el cliente vea material auténtico y reducir diferencias entre la publicación y la planta recibida.

**Consecuencia:** las publicaciones originales pueden incluir textos, logo y precios dentro de la imagen. Las imágenes se muestran como fueron entregadas; se puede preparar una futura sesión fotográfica de producto con fotos reales limpias.

## ADR-003 — No publicar precios ni disponibilidad como definitivos

**Decisión:** el sitio informa que se confirma stock por WhatsApp.

**Motivo:** el material recibido no indica cuándo se actualizó cada precio y la disponibilidad puede cambiar.

**Consecuencia:** antes del lanzamiento comercial, el negocio confirma catálogo, vigencia, zonas de entrega y precio final.

## ADR-004 — Acceso Google/Facebook se implementa en el backend

**Decisión:** usar Better Auth en el backend Express para el flujo OAuth de Google y Facebook; no simular registros en el frontend.

**Motivo:** el servidor valida la identidad, mantiene los secretos privados y controla la sesión. Una biblioteca especializada evita escribir manualmente los detalles delicados del protocolo.

**Consecuencia:** las cuentas y sesiones se almacenan en MongoDB mediante el adaptador oficial de Better Auth. Los botones se ocultan hasta que MongoDB, el secreto de sesión y al menos un proveedor estén configurados.

## ADR-005 — El catálogo se lee desde Express y MongoDB

**Decisión:** React consulta una API de solo lectura; Express consulta MongoDB cuando hay una conexión activa.

**Motivo:** separar interfaz y datos ahora facilita aprender API REST y añadir persistencia sin exponer la base al navegador.

**Consecuencia:** en desarrollo sin MongoDB, Express sirve el catálogo de demostración y el endpoint de salud lo identifica. En producción, la API requiere MongoDB. No hay rutas para editar productos ni guardar pedidos hasta implementar autorización y reglas de venta.

## ADR-006 — Compartir Atlas entre productos y autenticación

**Decisión:** usar una sola base MongoDB para productos Mongoose y las colecciones de autenticación de Better Auth, con `MONGODB_DATABASE` explícito.

**Motivo:** conservar MERN, evitar una segunda base y mantener las cuentas, identidades OAuth y sesiones en el servidor.

**Consecuencia:** Better Auth usa el driver nativo de MongoDB a través del mismo cliente conectado por Mongoose. Los tokens OAuth se cifran antes de guardarse; el inicio de sesión nunca habilita permisos administrativos por sí solo.

## ADR-007 — Tipografía expresiva con lectura clara

**Decisión:** usar Bangers y Permanent Marker para titulares y acentos breves, y Space Grotesk para lectura e interfaz. La paleta mantiene verde profundo y papel cálido como base, con lima, coral y orquídea para acentos.

**Motivo:** darle a la tienda una personalidad joven inspirada en anime y grafiti sin quitar claridad al catálogo ni confianza a la marca.

**Consecuencia:** los estilos se comparten con la guía de cuidados y quedan documentados en [el sistema visual](DESIGN_SYSTEM.md). Las fotos de producto siguen siendo imágenes reales del negocio; las fotos de la galería inspiran los detalles decorativos y el hero.

## ADR-008 — Sellos SVG de origen y autoría

**Decisión:** añadir al pie de la tienda y la guía tres SVG propios, simétricos y del mismo tamaño: “Hecho en Argentina”, “Codeado en Argentina” y “SMlich Soluciones IT”.

**Motivo:** dar crédito al origen del vivero y del desarrollo, además de presentar el alias de programación sin confundirlo con la marca comercial principal.

**Consecuencia:** los sellos son secundarios y comparten una grilla centrada; sus leyendas visibles describen cada marca. El icono SM usa un monograma vectorial propio en una paleta cian y violeta. La referencia de fantasía inspira el color, sin reutilizar personajes ni logotipos de franquicias.

## ADR-009 — Mantener gratuita la etapa de aprendizaje

**Decisión:** durante el prototipo se usan solo funciones y planes sin costo. No se activa facturación, se agrega una tarjeta, se inicia una prueba con conversión a pago ni se contrata un servicio.

**Motivo:** el negocio todavía no destina presupuesto al hosting final y el objetivo es aprender y publicar la vista de prueba sin asumir cargos.

**Consecuencia:** Netlify conserva el catálogo estático de revisión y Atlas usa su clúster gratuito; la API y Better Auth se ejecutan en desarrollo mientras no haya hosting full stack. Si se alcanza un límite o un proveedor exige pago, se pausa esa opción y se evalúa una alternativa gratuita. Hostinger queda para una etapa futura con presupuesto.

## ADR-010 — Contador agregado sin datos personales

**Decisión:** persistir un único contador de sesiones en Netlify Blobs mediante una Netlify Function. La interfaz incrementa una vez por pestaña y sesión con `sessionStorage`; los clientes no reciben ni guardan identificadores personales.

**Motivo:** mostrar una cifra compartida en la vista pública sin añadir un proveedor de analítica ni depender de MongoDB Atlas para el prototipo estático.

**Consecuencia:** el total representa sesiones aproximadas, no personas únicas, y puede recibir tráfico automatizado. Las escrituras usan lectura fuerte y ETags condicionales para conservar incrementos concurrentes. El contador depende de la cuota disponible del equipo Netlify; si no está disponible, la interfaz muestra un estado neutral. Vite local no ejecuta esta función.

## ADR-011 — Rediseño editorial-comercial del pie de página y firma digital SMlich

**Decisión:** unificar el pie de página (`#pie-pagina.site-footer`) bajo un contrato compartido de DOM, hidratación y estilos *mobile-first* entre las vistas React (`SiteFooter.jsx`, `StoreLayout.jsx`, `SpeciesLandingPage.jsx`) y las páginas HTML estáticas (`cuidados.html`, `devoluciones.html`, `privacidad.html`, `terminos.html`), renovando de forma 100 % vectorial los tres sellos de `public/images/brand/`, sincronizando `public/404.html` y modelando la firma digital SMlich como configuración validada del sitio.

**Motivo:** elevar la claridad comercial y la conversión directa en el pie sin fragmentar el mantenimiento entre React y HTML estático, eliminar la dependencia de fuentes del sistema/externas en los emblemas SVG (que provocaba *fallback* a Arial en el monograma `SM`), suprimir acentos naranja o púrpura sobre fondo oscuro que chocaban con [el sistema visual](DESIGN_SYSTEM.md) y permitir administrar la atribución profesional de SMlich Soluciones IT sin despliegues de código.

**Consecuencia:**
- **Arquitectura unificada (React + estáticas):** todas las rutas comparten la misma estructura `.site-footer` en `src/styles.css` con reserva inferior segura (`padding-bottom` adaptable) para evitar solapamientos con `.floating-whatsapp` y `.floating-cart-bar` de `320 px` a `1440 px`. En las páginas estáticas, `public/mobile-nav.js?v=2` hidrata los textos, enlaces, firma y estado de `[data-visit-counter]` vía atributos `data-footer-*` y `data-store-*`. `public/404.html` se mantiene autocontenida (`noindex, nofollow`, sin Google Fonts ni scripts externos) incorporando `/images/catalog/optimized/logo-dark.webp` y la firma discreta con `/images/brand/smlich-soluciones.svg?v=2`.
- **Jerarquía de conversión:** el pie ordena la lectura en cuatro niveles: (1) banda superior de respaldo comercial (`.site-footer__trust`: cultivo propio `26.8° S`, sin cobro web, retiro sin cargo / envíos por WhatsApp y precios congelados desde 2024 o asesoramiento post-compra según `priceFreezeEnabled`); (2) grilla principal de marca con CTA directo a WhatsApp e Instagram/Facebook opcional (`.site-footer__cta-box`) junto a tres columnas de navegación (*Vivero y tienda*, *Especies en Tucumán* y *Compra segura y legal*) con `aria-current="page"` contextual; (3) franja de origen y autoría (`.site-footer__craft`); y (4) base legal con contador agregado y botón accesible *Subir* (`[data-scroll-top]`).
- **Renovación vectorial sin fuentes externas de los 3 sellos:** `hecho-en-argentina.svg`, `codeado-en-argentina.svg` y `smlich-soluciones.svg` (`viewBox="0 0 64 64"`, cargados con `?v=2`) se componen únicamente de primitivas y `<path>` vectoriales (prohibido `<text>`), con `<clipPath>` e IDs únicos. Los dos medallones argentinos armonizan con `--bog-abyss`, `--brass`, `--lime`, `--water` y `--dew`, mientras que el isotipo SMlich reemplaza la implementación visual previa de [ADR-008](#adr-008--sellos-svg-de-origen-y-autoría) por un escudo octagonal biselado oscuro (`#07141C` → `#0E2531`), borde metálico cian glacial/agua (`#56E0CC` → `#7DD3FC` → `#E0F2FE`) y monograma geométrico `SM` entrelazado con nodo diamante y micro línea de precisión inferior, nítido entre `36 px` y `128 px`.
- **Modelo configurable de firma digital SMlich:** `defaultSiteSettings.footer` (`src/data/site-defaults.js`) y `footerSettingsSchema` (`server/src/schemas/admin-schemas.js`) incorporan `ctaTitle`, `ctaLabel`, `developerName`, `developerRole` y `developerUrl` (validado con `https://` o ruta relativa segura, rechazando esquemas como `javascript:`), editables desde `AdminSettingsTab` y `AdminLiveCustomizer`. Cuando `developerUrl` está vacío, `.site-footer__signature` se renderiza como `<figure>` estático; cuando contiene una URL válida, pasa a renderizarse como enlace seguro `<a>` (`target="_blank" rel="noopener noreferrer"`) tanto en React como en la hidratación estática.

