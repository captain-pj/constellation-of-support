// Nova tier: a white dwarf in a binary system (scene/NovaSystems.js).
// This element is the white-dwarf core and the click target; the companion
// star, gas stream and flares are drawn on the canvas around it.
import { escapeHtml } from '../utils/sanitize.js';
import { registerNova, flareNova } from '../scene/NovaSystems.js';

export const novaTier = {
  name: 'nova',
  displayName: 'Nova',
  level: 5,
  size: 90, // generous click area; the visible core is small

  render(element, supporter) {
    element.style.setProperty('--nova-color', supporter.color);

    // Glow: brighten the core (the flare is the main feedback)
    element.activateGlow = () => element.classList.add('nova-glow');
    element.deactivateGlow = () => element.classList.remove('nova-glow');

    registerNova(element, supporter, supporter.x, parseFloat(element.dataset.adjustedY));
  },

  // Clicking it sets off a flare
  onPin: (element) => flareNova(element),

  // The supporter's words of encouragement
  tooltip(supporter) {
    if (!supporter.backer?.transmission) return '';
    return `
    <br><br>
    <p class="object-description">A message from ${escapeHtml(supporter.backer?.name)}:</p><br>
    <p class="object-description"><em>${escapeHtml(supporter.backer.transmission)}</em></p>
    `;
  }
};
