// catalogImage.js — Shared look for tiers that show a real astronomical photo
// from a catalog (nebula_database.json, galaxy_database.json): a round photo
// with a soft colored glow behind it on hover / when pinned.
//
//   renderCatalogImage(element, {
//     size,         diameter in px
//     color,        supporter color, used for the glow
//     imageUrl,     the photo (if missing or it fails to load, the fallback letter shows)
//     alt,          what the photo shows, e.g. "Andromeda Galaxy"
//     fallback,     a letter shown if the photo fails to load ("G", "N")
//     softEdge,     fade the photo out toward its edge (nebulae) instead of a crisp circle
//   })
//
// The structure is styled by the .catalog-* classes in styles/main.css.
import { createGlowFunctions } from '../utils/glowUtils.js';

export function renderCatalogImage(element, { size, color, imageUrl, alt, fallback, softEdge = false }) {
  element.replaceChildren();

  // Glow behind the photo (grows on hover / pin; see glowUtils.js)
  const glow = document.createElement('div');
  glow.className = 'catalog-glow';

  // Round frame that crops the photo
  const frame = document.createElement('div');
  frame.className = softEdge ? 'catalog-frame soft-edge' : 'catalog-frame';
  frame.style.width = `${size}px`;
  frame.style.height = `${size}px`;
  frame.style.fontSize = `${size * 0.4}px`; // sizes the fallback letter

  const img = document.createElement('img');
  img.className = 'catalog-img';
  if (imageUrl) img.src = imageUrl;
  img.alt = alt; // set as a property, so no escaping is needed
  img.draggable = false;

  // If the photo can't load, show a letter instead of a broken-image icon
  const letter = document.createElement('span');
  letter.className = 'catalog-fallback';
  letter.textContent = fallback;
  letter.setAttribute('aria-hidden', 'true');
  img.addEventListener('error', () => {
    img.hidden = true;
    letter.hidden = false;
  });
  letter.hidden = Boolean(imageUrl);
  if (!imageUrl) img.hidden = true;

  frame.append(img, letter);
  element.append(glow, frame);

  // The glow element is exactly the photo's size. A box-shadow only paints
  // outside its element, so a glow element larger than the photo leaves an
  // unlit band between the photo's edge and the glow (the dark ring).
  createGlowFunctions(element, color, size, glow, { glowScale: 1 });
}
