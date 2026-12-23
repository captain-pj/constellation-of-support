// glow.js — The colored glow a supporter gets while hovered or pinned.
//
//   attachGlow(element, layer, color, { size, scale, fill, restAtSize })
//
// Gives the element activateGlow() / deactivateGlow(); supporters.js calls
// them on hover, pin and unpin. The glow is drawn on `layer`, a child element
// sitting behind (or around) the visible object:
//   size        the object's diameter in px
//   scale       how big the layer grows when lit, relative to size (1 = same size)
//   fill        true: a soft disc of color plus a halo; false: only the halo
//   restAtSize  keep the layer at full size when unlit (for a layer that also
//               frames the object, like the comet's); otherwise it shrinks to nothing
//
// A box-shadow halo only paints outside its own element, so a layer bigger
// than the object leaves an unlit band between the two. Catalog photos use
// scale 1 to avoid that dark ring.
//
// Tiers with a different kind of glow (nova core, supernova sprite, UFO
// drop-shadow) set activateGlow / deactivateGlow themselves.

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

export function attachGlow(element, layer, color, { size, scale = 1.2, fill = true, restAtSize = false }) {
  const c = rgb(color);
  const litSize = `${size * scale}px`;
  const restSize = restAtSize ? `${size}px` : '1px';

  element.activateGlow = () => {
    layer.style.width = litSize;
    layer.style.height = litSize;
    layer.style.background = fill ? `radial-gradient(circle, rgba(${c}, 0.3) 0%, transparent 70%)` : 'transparent';
    layer.style.boxShadow = `0 0 30px rgba(${c}, 0.6)`;
  };

  element.deactivateGlow = () => {
    layer.style.width = restSize;
    layer.style.height = restSize;
    layer.style.background = 'transparent';
    layer.style.boxShadow = 'none';
  };

  element.deactivateGlow();
}
