# SEO local y redes sociales

La meta es que las personas encuentren el vivero cuando buscan plantas carnívoras y cuidados en Tucumán, y que el contenido de redes las lleve a páginas útiles del sitio. Ningún canal puede garantizar por sí solo un lugar determinado en los resultados; Google describe sus sistemas de ranking como una combinación de señales y sistemas.

## Base ya incluida

- Título y descripción en español para cada una de las páginas públicas (`index.html`, `catalogo.html`, `vivero.html`, `cuidados.html`, `juegos.html`, `contacto.html`, `privacidad.html`, `terminos.html`, `devoluciones.html` y las 5 fichas por especie: `venus-atrapamoscas.html`, `drosera.html`, `sarracenia.html`, `nepenthes.html`, `pinguicula.html`) y `noindex, nofollow` en `admin.html`, `jugar-dionaea.html` y `404.html`.
- Dominio propio activo en `https://carnivorastucuman.com.ar` con HTTPS, HSTS (`Strict-Transport-Security`) y redirecciones `301` desde `www.carnivorastucuman.com.ar` y `carnivorastucuman.netlify.app`.
- URL canónica de cada página, metadatos Open Graph y tarjetas de X (`twitter:*`) con `og:image:alt` y `twitter:image:alt` para las fotografías reales.
- `robots.txt` permite el rastreo público, bloquea `/admin`, `/admin.html`, `/jugar-dionaea`, `/jugar-dionaea.html` y `/api/`, y apunta al `sitemap.xml` en `https://carnivorastucuman.com.ar/sitemap.xml` junto con `/llms.txt`.
- Datos estructurados JSON-LD validados en build: `GardenStore` en portada (con `hasMerchantReturnPolicy`), `CollectionPage`/`ItemList` en catálogo, `ContactPage` en contacto, `BreadcrumbList`, `CollectionPage`/`WebPage` y `FAQPage` en fichas de especies y `/cuidados.html`, y `WebPage`/`MerchantReturnPolicy` en `/devoluciones.html`.
- Páginas legales completas en `/privacidad.html`, `/terminos.html` y `/devoluciones.html` con datos de contacto vigentes.
- Secciones enlazables para catálogo y contacto, más la página propia `/cuidados.html`.
- La guía de cuidados tiene HTML semántico, título y descripción propios y metadatos Open Graph para compartir.
- Texto real del negocio y de sus especies, evitando contenido genérico.
- Fotos reales del catálogo, sin reemplazarlas por imágenes generadas.
- Página responsive y enlace de contacto directo.
- Enlaces a la cuenta oficial de Instagram (`@carnivoras_tucuman`) desde el contacto y el pie de página, más referencia `sameAs` en los datos estructurados de la tienda.
- Consejos iniciales de agua, luz, sustrato y reposo con enlaces a guías de la International Carnivorous Plant Society y del U.S. Botanic Garden. La guía advierte cuándo una recomendación solo aplica a una especie determinada.

## Seguimiento post-lanzamiento

- Enviar `https://carnivorastucuman.com.ar/sitemap.xml` en Google Search Console para acelerar la indexación.
- Mantener precio, disponibilidad, tamaño, envío y promociones sincronizados con el catálogo real desde `/admin.html`.
- Confirmar que `@carnivoras_tucuman` siga siendo la cuenta oficial y vincular Facebook si el negocio decide habilitarlo en el futuro.

## Contenido para redes

Cada publicación puede responder una pregunta concreta: cómo regar una especie, qué luz necesita, cómo se adapta a un ambiente nuevo, cómo se prepara un envío o qué diferencia hay entre dos cultivares. Vincula la publicación con la página específica del sitio cuando exista. Reutiliza fotos autorizadas y la misma información de precio y disponibilidad; evita promesas de stock o cuidados que no hayas confirmado.

Usa el [plan del primer mes](CONTENT_PLAN.md) para trabajar con una cadencia sostenible, medir consultas y conservar la fidelidad de las fotos/precios. No todas las piezas deben vender: alterna catálogo, educación y preguntas frecuentes.

Antes de crear una ficha de Google Business Profile, comprueba que el negocio sea elegible según las reglas oficiales; no todos los negocios solo en línea pueden crearla. El criterio principal incluye contacto presencial con clientes durante el horario indicado.

## Datos estructurados

- Cada `Product` y su `Offer` en `/catalogo.html` y en las fichas de especies incluyen `sku`, URL anclada (`#<id>`) coincidente con `id={product.id}` en `ProductCard`, `shippingDetails` (`OfferShippingDetails` con retiro coordinado sin cargo en San Miguel de Tucumán, `AR`, `0–2` días) y `hasMerchantReturnPolicy` (`MerchantReturnNotPermitted` enlazado a `/devoluciones.html` por tratarse de plantas vivas perecederas).
- No se incluyen `review` ni `aggregateRating` artificiales mientras no exista un flujo de reseñas verificadas reales visibles en la página, cumpliendo las políticas anti-spam de Google.
- La auditoría técnica automatizada de Search Console se ejecuta tras el build con `npm run verify:seo` (`scripts/verify-gsc-seo.mjs`).

## Fuentes oficiales

- [Google Search Central: sistemas de ranking](https://developers.google.com/search/docs/appearance/ranking-systems-guide)
- [Google Search Central: datos estructurados Product](https://developers.google.com/search/docs/appearance/structured-data/product)
- [Google Search Central: datos para fichas de comerciantes](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)
- [ICPS: guía de Dionaea muscipula](https://www.carnivorousplants.org/sites/default/files/files/TeacherResources/ICPS_IG_Dionaea_muscipula.pdf)
- [ICPS: guía de Drosera capensis](https://www.carnivorousplants.org/sites/default/files/files/TeacherResources/ICPS_IG_Drosera_capensis.pdf)
- [ICPS: guía de Sarracenia purpurea](https://carnivorousplants.org/sites/default/files/files/TeacherResources/ICPS_IG_Sarracenia_purpurea.pdf)
- [U.S. Botanic Garden: cultivar plantas carnívoras](https://www.usbg.gov/gardens-plants/cultivating-carnivorous-plants)
