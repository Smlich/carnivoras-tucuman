import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '../styles.css';
import ContactoPage from './ContactoPage';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <ContactoPage />
  </StrictMode>
);

if (rootEl.firstElementChild) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
