// labels.js — The words a screen reader says for a supporter, e.g.
// "Jane Doe, Galaxy: Andromeda Galaxy". Used for each object's button label
// and for the tooltip dialog, so the two always match.
import { tierConfigs } from '../config/constants.js';

export function supporterLabel(supporter) {
  const name = supporter.backer?.name || 'Anonymous';
  const tier = tierConfigs[supporter.backer?.tier]?.displayName || 'Supporter';
  // The real object a nebula, galaxy or comet is paired with, from the catalogs
  const catalogName =
    supporter.galaxyData?.name || supporter.nebulaData?.name || supporter.cometData?.name;
  return catalogName ? `${name}, ${tier}: ${catalogName}` : `${name}, ${tier}`;
}
