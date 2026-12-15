import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs(argv) {
  const args = {
    input: '',
    slug: '',
    maxEdge: 1600,
    brightness: 1.02,
    saturation: 1.04,
    contrast: 1.03,
    sharpen: 0.6,
    enhance: true,
    quality: 86,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--no-enhance') {
      args.enhance = false;
      continue;
    }
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[i + 1];
    if (value === undefined) {
      throw new Error(`Falta valor para el parámetro --${key}`);
    }
    i += 1;

    switch (key) {
      case 'input':
        args.input = value;
        break;
      case 'slug':
        args.slug = value;
        break;
      case 'max-edge':
        args.maxEdge = Number(value);
        break;
      case 'brightness':
        args.brightness = Number(value);
        break;
      case 'saturation':
        args.saturation = Number(value);
        break;
      case 'contrast':
        args.contrast = Number(value);
        break;
      case 'sharpen':
        args.sharpen = Number(value);
        break;
      case 'quality':
        args.quality = Number(value);
        break;
      default:
        throw new Error(`Parámetro desconocido: --${key}`);
    }
  }

  return args;
}

function assertInRange(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`El parámetro --${name} (${value}) debe estar entre ${min} y ${max} para preservar la fidelidad fotográfica.`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.input) {
    throw new Error('Uso: node scripts/process-gallery-photo.mjs --input <ruta> --slug <kebab-case>');
  }
  if (!SLUG_RE.test(args.slug)) {
    throw new Error(`Slug inválido "${args.slug}". Debe ser kebab-case ASCII en minúsculas (ej: drosera-adelae-vara-floral).`);
  }

  assertInRange('max-edge', args.maxEdge, 480, 2400);
  assertInRange('brightness', args.brightness, 0.9, 1.15);
  assertInRange('saturation', args.saturation, 0.9, 1.15);
  assertInRange('contrast', args.contrast, 0.92, 1.15);
  assertInRange('sharpen', args.sharpen, 0, 1.2);
  assertInRange('quality', args.quality, 70, 95);

  const projectRoot = process.cwd();
  const outputDir = path.join(projectRoot, 'public', 'images', 'gallery');
  await mkdir(outputDir, { recursive: true });

  const inputPath = path.resolve(args.input);
  const outputPath = path.join(outputDir, `${args.slug}.jpeg`);

  // Solo operaciones fotográficas determinísticas (cuarto oscuro tradicional, sin IA).
  // .rotate() aplica la orientación EXIF a los píxeles y descarta metadatos privados (GPS/EXIF) al exportar.
  let pipeline = sharp(inputPath).rotate().resize({
    width: args.maxEdge,
    height: args.maxEdge,
    fit: 'inside',
    withoutEnlargement: true,
  });

  if (args.enhance) {
    pipeline = pipeline.modulate({
      brightness: args.brightness,
      saturation: args.saturation,
    });

    if (args.contrast !== 1) {
      pipeline = pipeline.linear(args.contrast, -(128 * (args.contrast - 1)));
    }

    if (args.sharpen > 0) {
      pipeline = pipeline.sharpen({ sigma: args.sharpen });
    }
  }

  const info = await pipeline
    .jpeg({
      quality: args.quality,
      mozjpeg: true,
      progressive: true,
    })
    .toFile(outputPath);

  const fileSize = (await stat(outputPath)).size;
  const publicSrc = `/images/gallery/${args.slug}.jpeg`;

  console.log(`Procesada (edición tradicional sin IA): ${publicSrc}`);
  console.log(`Dimensiones exactas: width=${info.width}, height=${info.height} | Peso: ${(fileSize / 1024).toFixed(1)} KiB`);
}

main().catch((error) => {
  console.error(`Error procesando foto: ${error.message}`);
  process.exitCode = 1;
});
