import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const projectRoot = process.cwd();
const sourceDirectory = path.join(projectRoot, 'public', 'images', 'gallery');
const outputDirectory = path.join(sourceDirectory, 'optimized');
const guideSourceDirectory = path.join(projectRoot, 'public', 'images', 'guide');
const guideOutputDirectory = path.join(guideSourceDirectory, 'optimized');
const jpegWidth = 480;
const webpWidths = [360, 480, 680, 960];
const guideWebpWidths = [360, 480, 680, 880];

await mkdir(outputDirectory, { recursive: true });
await mkdir(guideOutputDirectory, { recursive: true });

const files = (await readdir(sourceDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.jpe?g$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort();

if (files.length === 0) throw new Error('No se encontraron fotos JPEG en public/images/gallery.');

let generatedBytes = 0;

for (const file of files) {
  const inputPath = path.join(sourceDirectory, file);
  const metadata = await sharp(inputPath).metadata();
  if (!metadata.width || !metadata.height) throw new Error(`No se pudieron leer las dimensiones de ${file}.`);

  const basename = path.parse(file).name;
  const jpegOutputPath = path.join(outputDirectory, `${basename}-${jpegWidth}w.jpg`);
  await sharp(inputPath)
    .rotate()
    .resize({ width: jpegWidth, withoutEnlargement: true })
    .jpeg({ quality: 76, mozjpeg: true })
    .toFile(jpegOutputPath);

  const jpegBytes = (await stat(jpegOutputPath)).size;
  generatedBytes += jpegBytes;

  let webp480Bytes = 0;
  for (const width of webpWidths) {
    const webpOutputPath = path.join(outputDirectory, `${basename}-${width}w.webp`);
    await sharp(inputPath)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width <= 680 ? 48 : 72, effort: 6, smartSubsample: true })
      .toFile(webpOutputPath);

    const webpBytes = (await stat(webpOutputPath)).size;
    generatedBytes += webpBytes;
    if (width === 480) webp480Bytes = webpBytes;
  }

  console.log(`${file} → ${formatBytes(jpegBytes)} (480w.jpg) | ${formatBytes(webp480Bytes)} (480w.webp)`);
}

const guideFiles = (await readdir(guideSourceDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.jpe?g$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort();

for (const file of guideFiles) {
  const inputPath = path.join(guideSourceDirectory, file);
  const metadata = await sharp(inputPath).metadata();
  if (!metadata.width || !metadata.height) throw new Error(`No se pudieron leer las dimensiones de ${file}.`);

  const basename = path.parse(file).name;
  let webp480Bytes = 0;
  for (const width of guideWebpWidths) {
    const webpOutputPath = path.join(guideOutputDirectory, `${basename}-${width}w.webp`);
    await sharp(inputPath)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width <= 680 ? 48 : 68, effort: 6, smartSubsample: true })
      .toFile(webpOutputPath);

    const webpBytes = (await stat(webpOutputPath)).size;
    generatedBytes += webpBytes;
    if (width === 480) webp480Bytes = webpBytes;
  }

  console.log(`guide/${file} → ${formatBytes(webp480Bytes)} (480w.webp)`);
}

console.log(`\nFotos optimizadas: ${files.length} galería + ${guideFiles.length} guía | Peso total generado: ${formatBytes(generatedBytes)}`);

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}
