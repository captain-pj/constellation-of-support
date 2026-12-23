// labels.js — The words a screen reader says for a supporter, e.g.
// "Jane Doe, Galaxy: Andromeda Galaxy". Used for each object's button label
// and for the tooltip dialog, so the two always match.
import { tierFor } from '../tiers/index.js';

export function supporterLabel(supporter) {
  const name = supporter.backer?.name || 'Anonymous';
  const tier = tierFor(supporter).displayName;
  // The real object a nebula, galaxy or comet is paired with (data/catalogs.js)
  const catalogName = supporter.catalog?.name;
  return catalogName ? `${name}, ${tier}: ${catalogName}` : `${name}, ${tier}`;
}
