// tiers/index.js — The registry of supporter tiers, lowest to highest.
//
// Every tier is a plain object with the same shape:
//
//   name          'galaxy': the tier in supporters.json and the CSS class
//   displayName   'Galaxy': what people see and hear
//   level         1–7, its place in the Seed&Spark donation levels
//   size          diameter in px; the element is sized to it, so what you
//                 see, what you can click and the focus ring all match
//   render(element, supporter)
//                 builds the look inside the element (and its glow: either
//                 via utils/glow.js, or by setting activateGlow / deactivateGlow)
//
// and, only where a tier needs them:
//
//   catalog       JSON file of real objects to pair supporters with (data/catalogs.js)
//   titlePrefix   word before the supporter's name in the tooltip heading
//   tooltip(supporter)              extra tooltip HTML for this tier (escape everything!)
//   movement      { initialize(supporter, element, y), update(elements, pinnedSupporter) }
//   onPin(element, supporter)       extra effect when it's clicked open (nova flare, supernova)
//   onUnpin(element)                undo that effect when it's closed
//   onActivate(element, supporter, { keyboard, pin })
//                 replaces the usual click → pin entirely (the UFO's abduction);
//                 call pin() to pin it and open its tooltip afterwards
//
// supporters.js does everything else for every tier the same way: keyboard
// access, labels, sizing, hover, pinning, tooltips and the frame-by-frame movement.
// To add a tier: write its file, add it below, and give it styles in main.css.
import { starTier } from './star.js';
import { nebulaTier } from './nebula.js';
import { galaxyTier } from './galaxy.js';
import { cometTier } from './comet.js';
import { novaTier } from './nova.js';
import { supernovaTier } from './supernova.js';
import { ufoTier } from './ufo.js';

export const TIERS = [starTier, nebulaTier, galaxyTier, cometTier, novaTier, supernovaTier, ufoTier];

const byName = Object.fromEntries(TIERS.map((tier) => [tier.name, tier]));

// A supporter's tier (anything unknown is shown as a star)
export const tierFor = (supporter) =>
  byName[String(supporter?.backer?.tier || '').toLowerCase()] || starTier;
