import { defaultAdminGames } from '../../../src/data/site-defaults.js';
import { isDatabaseConnected } from '../config/database.js';
import { Game } from '../models/Game.js';
import { SiteMetric } from '../models/SiteMetric.js';

const syncedDefaultSlugs = new Set();

function gameMarkerKey(slug) {
  return `seeded:game:${slug}`;
}

/**
 * Sincroniza de forma idempotente cualquier juego incluido en `defaultAdminGames`
 * que todavía no haya sido sembrado en MongoDB (sin volver a crear los borrados desde Admin).
 */
export async function ensureDefaultGamesSyncedInDb() {
  if (!isDatabaseConnected()) return;

  for (const game of defaultAdminGames) {
    const slug = game.slug;
    if (!slug || syncedDefaultSlugs.has(slug)) continue;

    const markerKey = gameMarkerKey(slug);
    const alreadyMarked = await SiteMetric.exists({ key: markerKey });
    if (alreadyMarked) {
      syncedDefaultSlugs.add(slug);
      continue;
    }

    const exists = await Game.exists({ slug });
    if (!exists) {
      try {
        await Game.create(game);
      } catch (error) {
        if (error?.code !== 11000) throw error;
      }
    }

    await SiteMetric.updateOne(
      { key: markerKey },
      { $setOnInsert: { key: markerKey, count: 1 } },
      { upsert: true },
    );
    syncedDefaultSlugs.add(slug);
  }
}

/** Marca un juego por defecto como ya sembrado/eliminado para no re-crearlo tras un DELETE desde Admin. */
export async function markDefaultGameDeletedInDb(slug) {
  if (!isDatabaseConnected() || !slug) return;
  const markerKey = gameMarkerKey(slug);
  await SiteMetric.updateOne(
    { key: markerKey },
    { $setOnInsert: { key: markerKey, count: 1 } },
    { upsert: true },
  );
  syncedDefaultSlugs.add(slug);
}
