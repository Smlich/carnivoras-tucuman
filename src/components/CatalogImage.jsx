function getResponsiveSourceSets(src) {
  const match = /^\/images\/catalog\/([^/]+)\.(png|jpe?g)$/i.exec(src ?? '');
  if (!match) return [];

  const [, basename, extension] = match;
  const directory = '/images/catalog/optimized';

  if (basename.startsWith('logo-')) {
    return [{
      type: 'image/webp',
      srcSet: `${directory}/${basename}-64w.webp 64w, ${directory}/${basename}.webp 128w`,
      defaultSizes: '48px',
    }];
  }

  const sources = [
    {
      type: 'image/webp',
      srcSet: [320, 480, 720, 960].map((width) => `${directory}/${basename}-${width}w.webp ${width}w`).join(', '),
    },
  ];

  if (extension.toLowerCase() !== 'png') {
    sources.push({
      type: 'image/jpeg',
      srcSet: [480, 960].map((width) => `${directory}/${basename}-${width}w.jpg ${width}w`).join(', '),
    });
  }

  return sources;
}

export default function CatalogImage({ src, alt, className, pictureClassName, sizes, ...imageProps }) {
  const sources = getResponsiveSourceSets(src);

  return (
    <picture className={pictureClassName}>
      {sources.map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes ?? source.defaultSizes} />
      ))}
      <img src={src} alt={alt} className={className} {...imageProps} />
    </picture>
  );
}
