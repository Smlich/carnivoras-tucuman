---
name: vivero-album-agent
description: >-
  Use this skill whenever the user wants to upload, prepare, optimize, or
  verify real photographs for the nursery album ("Álbum del vivero" /
  vivero.html / GallerySection) in Carnívoras Tucumán using traditional
  non-AI photo adjustments, web performance best practices, and SEO/accessibility
  validation.
---

# Agente del Álbum del Vivero — Carnívoras Tucumán

Procedimiento operativo estándar para incorporar fotografías reales al álbum del vivero (`vivero.html` y sección `#galeria`), aplicando únicamente edición fotográfica tradicional sin inteligencia artificial y verificando integridad, rendimiento, accesibilidad y SEO.

## Reglas no negociables

1. **Solo fotografías reales — Cero IA generativa**:
   - **PROHIBIDO** usar herramientas de generación, edición o reconstrucción por IA (ni `image-generator`, ni inpainting, ni relleno generativo, ni upscaling sintético).
   - Preservar siempre la planta real, sus proporciones, texturas, fondo original y la firma/autoría visible en la foto (por ejemplo `"Faty Pasteris"`), sin recortar ni borrar marcas de agua del vivero.
2. **Edición fotográfica tradicional únicamente**:
   - Procesar cada foto con `scripts/process-gallery-photo.mjs`, que aplica exclusivamente ajustes determinísticos de cuarto oscuro digital con `sharp`:
     - Corrección de orientación EXIF (`.rotate()`) y eliminación de metadatos privados (GPS/EXIF).
     - Redimensionamiento seguro sin agrandar (`withoutEnlargement: true`, borde máximo `1600px`).
     - Ajustes sutiles opcionales acotados: brillo (`0.90–1.15`), saturación (`0.90–1.15`), contraste lineal (`0.92–1.15`) y enfoque suave (`0–1.2`).
3. **Buenas prácticas web, SEO y accesibilidad (`es-AR`)**:
   - Guardar el original procesado en `public/images/gallery/<slug>.jpeg` usando un slug descriptivo en kebab-case ASCII minúsculas (`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`).
   - Declarar `width` y `height` exactos en `src/data/gallery.js` (igual a la imagen procesada) para evitar *Cumulative Layout Shift* (CLS = 0).
   - Generar todas las variantes responsivas (`-480w.jpg`, `-360w.webp`, `-480w.webp`, `-680w.webp`, `-960w.webp`) con `npm.cmd run images:optimize:gallery`.
   - Redactar `label`, `title`, `description` y `alt` en español argentino natural (`es-AR`). El `label` debe incluir el género (`Venus atrapamoscas`, `Drosera`, `Nepenthes`, `Sarracenia`, `Pinguicula`) para que `GallerySection.jsx` asigne correctamente `data-genus`. El `alt` debe tener al menos 20 caracteres, describir la planta real y nunca incluir nombres de archivo.
4. **Sincronización con MongoDB en producción**:
   - `src/data/gallery.js` actualiza el build estático, el prerenderizado SSR (`dist/vivero.html`) y el fallback local. Si la base de datos de producción ya tiene marcado `seeded:gallery`, recordar al usuario sincronizar o cargar los nuevos ítems desde el panel `/admin.html` para que `/api/site-data` también los sirva en vivo.

## Archivos clave

- Datos del álbum (fuente de verdad del frontend/SSR): [gallery.js](../../../src/data/gallery.js)
- Componente de galería y visor `<dialog>`: [GallerySection.jsx](../../../src/components/GallerySection.jsx)
- Página pública del álbum: [vivero.html](../../../vivero.html)
- Procesamiento fotográfico tradicional (sin IA): [process-gallery-photo.mjs](../../../scripts/process-gallery-photo.mjs)
- Generador de variantes responsivas WebP/JPEG: [optimize-gallery-images.mjs](../../../scripts/optimize-gallery-images.mjs)
- Validador automático del álbum: [verify-gallery.mjs](../../../scripts/verify-gallery.mjs)

## Flujo operativo estándar

1. **Inspeccionar la foto original** (visualmente para identificar especie, detalles y firma visible, y verificar que sea una foto real del vivero).
2. **Procesar sin IA** (en Windows PowerShell usar `npm.cmd`):
   ```powershell
   npm.cmd run images:process:gallery -- --input "<ruta-de-la-foto>" --slug "<slug-kebab-case>"
   ```
   Si la foto ya viene con exposición y nitidez óptimas, se puede pasar `--no-enhance`.
3. **Registrar en `src/data/gallery.js`** usando exactamente el `width` y `height` impresos por el script.
4. **Generar variantes responsivas**:
   ```powershell
   npm.cmd run images:optimize:gallery
   ```
5. **Ejecutar la batería completa de verificación** (obligatoria antes de responder):
   ```powershell
   npm.cmd test
   npm.cmd run build
   npm.cmd run verify:gallery
   npm.cmd run verify:seo
   ```
6. Confirmar que las 4 ejecuciones terminan con código `0` y `0` fallos antes de dar la tarea por finalizada.
