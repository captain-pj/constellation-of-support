// Nebula tier: a real nebula photo from nebula_database.json, fading out at the edge.
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { renderCatalogImage } from './catalogImage.js';

export const nebulaTier = {
  name: 'nebula',
  displayName: 'Nebula',
  getColor: (supporter) => supporter?.color || '#4a90e2',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE,
  render: (element, supporter) => {
    const entry = supporter.nebulaData;
    renderCatalogImage(element, {
      size: nebulaTier.getSize(),
      color: nebulaTier.getColor(supporter),
      imageUrl: entry?.thumbnail_filename,
      alt: entry?.name || 'Nebula',
      fallback: 'N',
      softEdge: true
    });
  }
};
