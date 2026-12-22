// nova.js — Nova tier: a white dwarf in a binary system (see scene/NovaSystems.js).
// This element is the white-dwarf core and the click target; the companion star,
// gas stream and flares are drawn on the canvas around it.
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { registerNova } from '../scene/NovaSystems.js';

export const novaTier = {
  name: 'nova',
  displayName: 'Nova',
  getColor: (supporter) => supporter?.color || '#ffffff',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 3, // 90px hit area; the visible core is small
  render: (element, supporter) => {
    const size = novaTier.getSize();
    const color = novaTier.getColor(supporter);

    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.borderRadius = '50%';
    element.style.setProperty('--nova-color', color);

    // Hover/pin: brighten the core (the flare itself is the main feedback)
    element.activateGlow = () => element.classList.add('nova-glow');
    element.deactivateGlow = () => element.classList.remove('nova-glow');

    registerNova(element, supporter, supporter.x, parseFloat(element.dataset.adjustedY));
  }
};
