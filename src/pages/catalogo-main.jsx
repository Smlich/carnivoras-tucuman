import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '../styles.css';
import CatalogoPage from './CatalogoPage';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <CatalogoPage />
  </StrictMode>
);

if (rootEl.firstElementChild) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
