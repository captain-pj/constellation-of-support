// Galaxy tier: a real galaxy photo from galaxy_database.json, cropped to a circle.
import { renderCatalogImage } from './catalogImage.js';
import { catalogTooltip } from './catalogTooltip.js';

const FALLBACK_IMAGE = 'https://images-assets.nasa.gov/image/PIA12348/PIA12348~small.jpg';

export const galaxyTier = {
  name: 'galaxy',
  displayName: 'Galaxy',
  level: 3,
  size: 30,
  catalog: './galaxy_database.json',

  render(element, supporter) {
    renderCatalogImage(element, {
      size: galaxyTier.size,
      color: supporter.color,
      imageUrl: supporter.catalog?.image || FALLBACK_IMAGE,
      alt: supporter.catalog?.name || 'Galaxy',
      fallback: 'G'
    });
  },

  tooltip: (supporter) => catalogTooltip(supporter, 'galaxy')
};
