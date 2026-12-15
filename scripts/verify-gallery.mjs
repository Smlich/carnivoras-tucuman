import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { galleryItems } from '../src/data/gallery.js';

const projectRoot = process.cwd();
const distDir = path.join(projectRoot, 'dist');
const SRC_RE = /^\/images\/gallery\/([a-z0-9]+(?:-[a-z0-9]+)*)\.jpe?g$/;
const BAD_ALT_RE = /\.(jpe?g|png|webp|avif)\b|\bIMG_\d+|\bDSC_\d+|\bPXL_\d+/i;

const MAX_ORIGINAL_BYTES = 850 * 1024;
const MAX_WEBP_480_BYTES = 150 * 1024;
const MAX_WEBP_960_BYTES = 350 * 1024;
const WEBP_WIDTHS = [360, 480, 680, 960];

const failures = [];
let checksPassed = 0;

function assert(condition, message) {
  if (condition) {
    checksPassed += 1;
    return true;
  }
  failures.push(message);
  return false;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function main() {
  assert(Array.isArray(galleryItems) && galleryItems.length > 0, 'galleryItems debe ser un array no vacío.');

  const distViveroPath = path.join(distDir, 'vivero.html');
  assert(existsSync(distViveroPath), 'Falta dist/vivero.html. Ejecutá "npm run build" antes de verificar.');
  const distViveroHtml = existsSync(distViveroPath) ? readFileSync(distViveroPath, 'utf8') : '';

  if (distViveroHtml) {
    assert(
      !/<img[^>]+src="\/images\/gallery\/[^"]+"[^>]*\balt=["']\s*["']/i.test(distViveroHtml),
      'dist/vivero.html contiene imágenes de la galería con alt vacío.',
    );
  }

  const seenSrc = new Set();

  for (let index = 0; index < galleryItems.length; index += 1) {
    const item = galleryItems[index];
    const label = `galleryItems[${index}] (${item?.src || 'sin src'})`;

    assert(typeof item?.src === 'string' && SRC_RE.test(item.src), `${label}: src inválido (debe cumplir /images/gallery/<slug-kebab-case>.jpeg|.jpg)`);
    if (item?.src) {
      assert(!seenSrc.has(item.src), `${label}: src duplicado (${item.src})`);
      seenSrc.add(item.src);
    }

    assert(typeof item?.label === 'string' && item.label.trim().length > 0, `${label}: falta label`);
    assert(typeof item?.title === 'string' && item.title.trim().length > 0, `${label}: falta title`);
    assert(typeof item?.description === 'string' && item.description.trim().length > 0, `${label}: falta description`);
    assert(typeof item?.alt === 'string' && item.alt.trim().length >= 20, `${label}: alt debe tener al menos 20 caracteres`);
    if (typeof item?.alt === 'string') {
      assert(!BAD_ALT_RE.test(item.alt), `${label}: alt parece contener un nombre de archivo (${item.alt})`);
    }

    const match = SRC_RE.exec(item?.src ?? '');
    if (!match) continue;
    const baseName = match[1];
    const relOriginal = item.src.replace(/^\/+/, '');
    const publicOriginalPath = path.join(projectRoot, 'public', relOriginal);
    const distOriginalPath = path.join(distDir, relOriginal);

    assert(existsSync(publicOriginalPath), `${label}: no existe ${publicOriginalPath}`);
    assert(existsSync(distOriginalPath), `${label}: no existe ${distOriginalPath}`);

    if (existsSync(publicOriginalPath)) {
      const sizeBytes = statSync(publicOriginalPath).size;
      assert(sizeBytes > 0 && sizeBytes <= MAX_ORIGINAL_BYTES, `${label}: peso ${sizeBytes} bytes excede límite ${MAX_ORIGINAL_BYTES}`);

      const meta = await sharp(publicOriginalPath).metadata();
      assert(
        Number.isInteger(item.width) && item.width > 0 && item.width === meta.width,
        `${label}: width (${item.width}) no coincide con la imagen real (${meta.width})`,
      );
      assert(
        Number.isInteger(item.height) && item.height > 0 && item.height === meta.height,
        `${label}: height (${item.height}) no coincide con la imagen real (${meta.height})`,
      );
    }

    // Variantes optimizadas en public/ y dist/
    const jpg480Rel = `images/gallery/optimized/${baseName}-480w.jpg`;
    for (const rootDir of [path.join(projectRoot, 'public'), distDir]) {
      const jpg480Path = path.join(rootDir, jpg480Rel);
      assert(existsSync(jpg480Path) && statSync(jpg480Path).size > 0, `${label}: falta o está vacía ${jpg480Path}`);

      for (const width of WEBP_WIDTHS) {
        const webpRel = `images/gallery/optimized/${baseName}-${width}w.webp`;
        const webpPath = path.join(rootDir, webpRel);
        const exists = existsSync(webpPath);
        assert(exists, `${label}: falta ${webpPath}`);
        if (exists) {
          const webpBytes = statSync(webpPath).size;
          assert(webpBytes > 0, `${label}: ${webpPath} está vacío`);
          if (width === 480) {
            assert(webpBytes <= MAX_WEBP_480_BYTES, `${label}: ${webpRel} pesa ${webpBytes} bytes (límite ${MAX_WEBP_480_BYTES})`);
          }
          if (width === 960) {
            assert(webpBytes <= MAX_WEBP_960_BYTES, `${label}: ${webpRel} pesa ${webpBytes} bytes (límite ${MAX_WEBP_960_BYTES})`);
          }
        }
      }
    }

    if (distViveroHtml) {
      assert(distViveroHtml.includes(item.src), `${label}: dist/vivero.html no contiene ${item.src}`);
      const cardPattern = new RegExp(
        `<picture[\\s\\S]*?type="image/webp"[\\s\\S]*?${escapeRegExp(baseName)}-960w\\.webp[\\s\\S]*?src="${escapeRegExp(item.src)}"[\\s\\S]*?loading="lazy"[\\s\\S]*?decoding="async"`,
      );
      assert(cardPattern.test(distViveroHtml), `${label}: dist/vivero.html no prerenderiza correctamente <picture>/WebP/lazy/async para ${item.src}`);
    }
  }

  console.log(`verify-gallery: ${galleryItems.length} fotos evaluadas | ${checksPassed} comprobaciones aprobadas | ${failures.length} fallos`);
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`FAIL: ${failure}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Error ejecutando verify-gallery: ${error.message}`);
  process.exitCode = 1;
});
