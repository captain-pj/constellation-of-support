// catalogs.js — The real astronomical objects that supporters are paired with.
//
// Each catalog is a JSON list of entries with the same fields:
//   name         "Crab Nebula"
//   description  a sentence or two about it
//   url          where to read more (NASA / ESA page)
//   image        path to its photo (nebulae and galaxies)
// Comet entries also have road_trip_stop and map_url (a stop on Ash's road trip).
//
// Supporters are paired by the number in their id: nebula-1 gets the first
// nebula, nebula-2 the second, and so on, wrapping around if there are more
// supporters than entries. So the pairing never changes between visits.
import { log, error } from '../utils/logger.js';

const CATALOG_FILES = {
  nebula: './nebula_database.json',
  galaxy: './galaxy_database.json',
  comet: './comet_database.json'
};

const catalogs = {};

// Load every catalog in parallel. A catalog that fails to load is left empty:
// its supporters still appear, just without a paired object.
export async function loadCatalogs() {
  await Promise.all(Object.entries(CATALOG_FILES).map(async ([tier, file]) => {
    try {
      const response = await fetch(file);
      catalogs[tier] = await response.json();
      log(`✅ Loaded ${catalogs[tier].length} ${tier} catalog entries`);
    } catch (err) {
      error(`❌ Failed to load ${tier} catalog:`, err);
      catalogs[tier] = [];
    }
  }));
}

// The catalog entry paired with this supporter, or null if its tier has none
export function catalogEntryFor(supporter) {
  const list = catalogs[supporter.backer?.tier];
  if (!list?.length) return null;
  const number = parseInt(supporter.id.split('-')[1], 10) || 1;
  return list[(number - 1) % list.length];
}
