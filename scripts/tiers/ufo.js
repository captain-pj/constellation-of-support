// UFO tier: a small saucer hovering over the desert (movement/ufoMovement.js).
// Clicking it doesn't open a tooltip right away: the big UFO swoops in and
// abducts the van (objects/CanvasUFO.js), the thank-you screen plays, and only
// then is the UFO pinned with its tooltip.
import { appContext } from '../config/appContext.js';
import { log } from '../utils/logger.js';
import { ufoMovement } from '../movement/ufoMovement.js';

export const ufoTier = {
  name: 'ufo',
  displayName: 'UFO',
  level: 7,
  size: 45,
  movement: ufoMovement,

  render(element, supporter) {
    element.innerHTML = `
      <img src="./assets/images/ufo/ufo-small.webp" class="ufo-image" alt="UFO" draggable="false" />
    `;

    // Glow: a drop-shadow follows the saucer's outline (a box-shadow would be a circle)
    const color = supporter.color;
    element.activateGlow = () => {
      element.style.filter = `drop-shadow(0 0 15px ${color}) drop-shadow(0 0 30px ${color})`;
    };
    element.deactivateGlow = () => {
      element.style.filter = `drop-shadow(0 0 8px ${color})`;
    };
    element.deactivateGlow(); // a faint glow even when idle
  },

  // Replaces the usual click → pin. `pin` pins it and opens its tooltip.
  async onActivate(element, supporter, { pin }) {
    const { canvasUFO, vanInstance, supporterTakeover } = appContext;
    if (!canvasUFO || !vanInstance) return;
    if (canvasUFO.isAbducting) {
      log('🛸 Abduction already in progress');
      return;
    }

    // Keep the UFO mysterious: no tooltip, and the small UFO vanishes as the big one arrives
    document.getElementById('tooltip').style.display = 'none';
    element.style.display = 'none';

    await canvasUFO.startAbduction(vanInstance);

    // Thank-you screen; when it fades, the UFO comes back pinned with its tooltip
    const name = supporter.backer?.name || 'Anonymous UFO';
    if (supporterTakeover && !supporterTakeover.isCurrentlyActive()) {
      supporterTakeover.show({
        name,
        color: supporter.color,
        transmission: supporter.backer?.transmission || '',
        onHide: () => {
          element.style.display = 'block';
          pin();
        }
      });
    }

    // Van returns after the takeover (5 s takeover + 1 s)
    setTimeout(() => canvasUFO.restoreVan(), 6000);

    // Safety net: bring the UFO back even if the takeover never called onHide
    setTimeout(() => {
      if (element.style.display === 'none') element.style.display = 'block';
    }, 8000);
  }
};
