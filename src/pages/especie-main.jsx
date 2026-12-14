import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '../styles.css';
import SpeciesLandingPage from './SpeciesLandingPage';

const slug = typeof document !== 'undefined' ? document.documentElement.dataset.species : '';
const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <SpeciesLandingPage slug={slug} />
  </StrictMode>
);

if (rootEl.firstElementChild) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
