import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '../styles.css';
import { registerSitePageDefaults } from '../context/SiteContentContext';
import { galleryItems } from '../data/gallery.js';
import { mapDefaultGalleryItems } from '../data/site-defaults.js';
import ViveroPage from './ViveroPage';

registerSitePageDefaults({ gallery: mapDefaultGalleryItems(galleryItems) });

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <ViveroPage />
  </StrictMode>
);

if (rootEl.firstElementChild) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
