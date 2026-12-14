import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const projectRoot = process.cwd();
const sourceDirectory = path.join(projectRoot, 'public', 'images', 'catalog');
const outputDirectory = path.join(sourceDirectory, 'optimized');
const supportedExtensions = new Set(['.png', '.jpg', '.jpeg']);
const webpWidths = [320, 480, 720, 960];
const jpegWidths = [480, 960];
const minCatalogWidth = 320;
const maxTargetWidth = Math.max(...webpWidths, ...jpegWidths);

await mkdir(outputDirectory, { recursive: true });

const files = (await readdir(sourceDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort();

let originalTotal = 0;
let allVariantsTotal = 0;
let largestVariantsTotal = 0;

for (const file of files) {
  const sourcePath = path.join(sourceDirectory, file);
  const sourceBytes = (await stat(sourcePath)).size;
  const baseName = path.parse(file).name;
  const extension = path.extname(file).toLowerCase();
  const isLogo = baseName.startsWith('logo-');
  const isJpeg = ['.jpg', '.jpeg'].includes(extension) && !isLogo;

  const metadata = await sharp(sourcePath).metadata();
  if (!isLogo && metadata.width < minCatalogWidth) {
    throw new Error(`${file} mide ${metadata.width}px de ancho; el catálogo necesita originales de al menos ${minCatalogWidth}px.`);
  }
  if (!isLogo && metadata.width < maxTargetWidth) {
    console.warn(`[aviso] ${file} mide ${metadata.width}px de ancho (< ${maxTargetWidth}px); las variantes mayores conservarán su tamaño original sin reescalar.`);
  }

  let largestOutputBytes = 0;

  if (isLogo) {
    for (const [suffix, width] of [['-64w', 64], ['', 128]]) {
      const outputPath = path.join(outputDirectory, `${baseName}${suffix}.webp`);
      await sharp(sourcePath)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 82, effort: 6, smartSubsample: true })
        .toFile(outputPath);

      const outputBytes = (await stat(outputPath)).size;
      allVariantsTotal += outputBytes;
      largestOutputBytes = Math.max(largestOutputBytes, outputBytes);
    }
  } else {
    for (const width of webpWidths) {
      const outputPath = path.join(outputDirectory, `${baseName}-${width}w.webp`);
      await sharp(sourcePath)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: width <= 480 ? 44 : 68, effort: 6, smartSubsample: true })
        .toFile(outputPath);

      const outputBytes = (await stat(outputPath)).size;
      allVariantsTotal += outputBytes;
      largestOutputBytes = Math.max(largestOutputBytes, outputBytes);
    }

    for (const width of jpegWidths) {
      const outputPath = path.join(outputDirectory, `${baseName}-${width}w.jpg`);
      await sharp(sourcePath)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: isJpeg ? 76 : 82, mozjpeg: true })
        .toFile(outputPath);

      if (isJpeg && (await stat(outputPath)).size > sourceBytes) {
        await copyFile(sourcePath, outputPath);
      }

      const outputBytes = (await stat(outputPath)).size;
      allVariantsTotal += outputBytes;
      largestOutputBytes = Math.max(largestOutputBytes, outputBytes);
    }
  }

  if (file === 'logo-light.png') {
    await sharp(sourcePath).resize({ width: 64, height: 64 }).png({ compressionLevel: 9 }).toFile(path.join(outputDirectory, 'favicon-64.png'));
    await sharp(sourcePath).resize({ width: 180, height: 180 }).png({ compressionLevel: 9 }).toFile(path.join(outputDirectory, 'apple-touch-icon.png'));
  }

  originalTotal += sourceBytes;
  largestVariantsTotal += largestOutputBytes;
  console.log(`${file.padEnd(31)} ${formatBytes(sourceBytes).padStart(9)} → ${formatBytes(largestOutputBytes).padStart(9)} (largest variant)`);
}

const savedBytes = originalTotal - largestVariantsTotal;
const savedPercent = originalTotal === 0 ? 0 : (savedBytes / originalTotal) * 100;
console.log(`\nOriginals: ${formatBytes(originalTotal)} | Largest variants: ${formatBytes(largestVariantsTotal)} | Savings per delivered image: ${formatBytes(savedBytes)} (${savedPercent.toFixed(1)}%)`);
console.log(`All generated files on disk: ${formatBytes(allVariantsTotal)}`);

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}
