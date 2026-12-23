// catalogImage.js — Shared look for tiers that show a real astronomical photo
// from a catalog (nebula_database.json, galaxy_database.json): a round photo
// with a soft colored glow behind it on hover / when pinned.
// The structure is styled by the .catalog-* classes in styles/main.css.
//
//   renderCatalogImage(element, {
//     size,         diameter in px
//     color,        supporter color, used for the glow
//     imageUrl,     the photo (if missing or it fails to load, the fallback letter shows)
//     alt,          what the photo shows, e.g. "Andromeda Galaxy"
//     fallback,     a letter shown if the photo fails to load ("G", "N")
//     softEdge,     fade the photo out toward its edge (nebulae) instead of a crisp circle
//   })
import { attachGlow } from '../utils/glow.js';

export function renderCatalogImage(element, { size, color, imageUrl, alt, fallback, softEdge = false }) {
  element.replaceChildren();

  // Glow behind the photo (grows on hover / pin; see utils/glow.js)
  const glow = document.createElement('div');
  glow.className = 'glow-layer';

  // Round frame that crops the photo
  const frame = document.createElement('div');
  frame.className = softEdge ? 'catalog-frame soft-edge' : 'catalog-frame';
  frame.style.width = `${size}px`;
  frame.style.height = `${size}px`;

  const img = document.createElement('img');
  img.className = 'catalog-img';
  if (imageUrl) img.src = imageUrl;
  img.alt = alt; // set as a property, so no escaping is needed
  img.draggable = false;

  // If the photo can't load, show a letter instead of a broken-image icon
  const letter = document.createElement('span');
  letter.className = 'catalog-fallback';
  letter.textContent = fallback;
  letter.style.fontSize = `${size * 0.4}px`;
  letter.setAttribute('aria-hidden', 'true');
  img.addEventListener('error', () => {
    img.hidden = true;
    letter.hidden = false;
  });
  letter.hidden = Boolean(imageUrl);
  if (!imageUrl) img.hidden = true;

  frame.append(img, letter);
  element.append(glow, frame);

  // Glow layer exactly the photo's size, so the halo starts right at its edge
  attachGlow(element, glow, color, { size, scale: 1 });
}
