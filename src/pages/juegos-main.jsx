import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '../styles.css';
import { registerSitePageDefaults } from '../context/SiteContentContext';
import { games } from '../data/games.js';
import { mapDefaultAdminGames } from '../data/site-defaults.js';
import JuegosPage from './JuegosPage';

registerSitePageDefaults({
  gamesPreview: mapDefaultAdminGames(games).filter((game) => game.status !== 'admin-only'),
});

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <JuegosPage />
  </StrictMode>
);

if (rootEl.firstElementChild) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
