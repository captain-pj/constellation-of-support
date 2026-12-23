// Comet tier: a colored comet drifting across the sky (movement/cometMovement.js),
// paired with a stop on Ash's road trip from comet_database.json.
import { getColorName } from '../config/constants.js';
import { attachGlow } from '../utils/glow.js';
import { escapeHtml, safeUrl } from '../utils/sanitize.js';
import { cometMovement } from '../movement/cometMovement.js';

export const cometTier = {
  name: 'comet',
  displayName: 'Comet',
  level: 4,
  size: 54,
  catalog: './comet_database.json',
  titlePrefix: 'Comet', // tooltip heading reads "Comet Jane Doe"
  movement: cometMovement,

  render(element, supporter) {
    // One comet picture per supporter color: comet_skyblue.png, comet_gold.png, ...
    const src = `./assets/images/thumbnails/comets/comet_${getColorName(supporter.color)}.png`;

    // The round frame crops the picture and also carries the glow (see .comet-* in main.css)
    element.innerHTML = `
      <div class="comet-frame">
        <img src="${src}" alt="Comet" class="comet-image" draggable="false" />
      </div>
    `;

    // If the picture is missing, hide the broken-image icon
    const image = element.querySelector('.comet-image');
    image.addEventListener('error', () => { image.hidden = true; });

    // Halo only (no color fill over the picture); the frame stays full size when unlit
    attachGlow(element, element.querySelector('.comet-frame'), supporter.color, {
      size: cometTier.size,
      fill: false,
      restAtSize: true
    });
  },

  // Where this comet's supporter meets Ash on the road trip
  tooltip(supporter) {
    // A supporter's own map link (from the import) wins over the catalog's
    const mapUrl = safeUrl(supporter.backer?.map_url ?? supporter.catalog?.map_url);
    const stopName = escapeHtml(supporter.catalog?.road_trip_stop || 'a stop on the road');
    return `
      <br><br>
      <p>Comets are travelers on a road trip through the cosmos. Here's where ${escapeHtml(supporter.backer?.name)} will meet Ash on her journey:</p>
      ${mapUrl
        ? `<a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="comet-link">Where Ash is now: ${stopName} →</a>`
        : `<p class="comet-link">Where Ash is now: ${stopName}</p>`}
    `;
  }
};
