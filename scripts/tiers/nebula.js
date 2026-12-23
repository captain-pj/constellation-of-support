// Nebula tier: a real nebula photo from nebula_database.json, fading out at the edge.
import { renderCatalogImage } from './catalogImage.js';
import { catalogTooltip } from './catalogTooltip.js';

export const nebulaTier = {
  name: 'nebula',
  displayName: 'Nebula',
  level: 2,
  size: 30,
  catalog: './nebula_database.json',

  render(element, supporter) {
    renderCatalogImage(element, {
      size: nebulaTier.size,
      color: supporter.color,
      imageUrl: supporter.catalog?.image,
      alt: supporter.catalog?.name || 'Nebula',
      fallback: 'N',
      softEdge: true
    });
  },

  tooltip: (supporter) => catalogTooltip(supporter, 'nebula')
};
