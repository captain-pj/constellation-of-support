// Galaxy tier: a real galaxy photo from galaxy_database.json, cropped to a circle.
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { renderCatalogImage } from './catalogImage.js';

const FALLBACK_IMAGE = 'https://images-assets.nasa.gov/image/PIA12348/PIA12348~small.jpg';

export const galaxyTier = {
  name: 'galaxy',
  displayName: 'Galaxy',
  getColor: (supporter) => supporter?.color || '#3498db',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE,
  render: (element, supporter) => {
    const entry = supporter.galaxyData;
    renderCatalogImage(element, {
      size: galaxyTier.getSize(),
      color: galaxyTier.getColor(supporter),
      imageUrl: entry?.thumbnail_filename
        ? `./assets/images/thumbnails/galaxies/${entry.thumbnail_filename}`
        : FALLBACK_IMAGE,
      alt: entry?.name || 'Galaxy',
      fallback: 'G'
    });
  }
};
