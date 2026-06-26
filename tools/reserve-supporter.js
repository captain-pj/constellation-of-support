#!/usr/bin/env node
/**
 * tools/reserve-supporter.js
 *
 * Adds an "Anonymous" placeholder supporter to the constellation. Use this when
 * you know someone has backed at a given tier but they haven't filled out the
 * Tally form yet — they get a real spot in the sky right away, and once their
 * form arrives you can fill in their real data without their object moving.
 *
 * ── USAGE ────────────────────────────────────────────────────────────────────
 *   node tools/reserve-supporter.js --tier <tier> [--label <text>]
 *
 * ── OPTIONS ──────────────────────────────────────────────────────────────────
 *   --tier <t>     Required. One of: star, nebula, galaxy, comet, nova,
 *                  supernova, ufo.
 *   --label <txt>  Optional private note (stored on the entry as `_label`) so
 *                  you remember who this placeholder is reserved for. The site
 *                  ignores fields beginning with `_`.
 *
 * ── WHAT IT DOES ─────────────────────────────────────────────────────────────
 *   1. Loads supporters.json (creates [] if missing).
 *   2. Computes the next sequential id for the tier (e.g. galaxy-3).
 *   3. Places the supporter on the canvas using the same spiral logic as the
 *      import script — early placeholders cluster near the viewport center.
 *   4. Saves the entry with name="Anonymous" and your optional label.
 *
 * ── FILLING IT IN LATER ──────────────────────────────────────────────────────
 *   When the backer's Tally form arrives, run:
 *     node tools/import-supporters.js path/to/form.csv --tier galaxy --update galaxy-3
 *   The placeholder's id, x, and y are preserved; only the backer fields change.
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/reserve-supporter.js --tier galaxy --label "Sara"
 *   node tools/reserve-supporter.js --tier ufo
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const {
  placeSupporter,
  maxIdsByTier,
  colorFromName,
  VALID_TIERS,
} = require('./import-supporters.js');

function main() {
  const argv = process.argv.slice(2);

  // Parse --tier <value>
  const tierIdx = argv.indexOf('--tier');
  const tier    = tierIdx !== -1 ? (argv[tierIdx + 1] || '').toLowerCase() : '';

  // Parse --label <value>
  const labelIdx = argv.indexOf('--label');
  const label    = labelIdx !== -1 ? (argv[labelIdx + 1] || '') : '';

  if (!tier || !VALID_TIERS.includes(tier)) {
    console.log([
      '',
      'USAGE',
      '  node tools/reserve-supporter.js --tier <tier> [--label <text>]',
      '',
      'OPTIONS',
      '  --tier <t>     Required. One of: ' + VALID_TIERS.join(', '),
      '  --label <txt>  Optional private note so you remember who the',
      '                 placeholder is reserved for.',
      '',
      'EXAMPLES',
      '  node tools/reserve-supporter.js --tier galaxy --label "Sara"',
      '  node tools/reserve-supporter.js --tier ufo',
      '',
    ].join('\n'));
    process.exit(1);
  }

  const supportersPath = path.resolve(__dirname, '..', 'supporters.json');

  // Load existing supporters
  let existing = [];
  if (fs.existsSync(supportersPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(supportersPath, 'utf8'));
    } catch (e) {
      console.warn('Warning: supporters.json could not be parsed — starting fresh.');
      existing = [];
    }
  }

  // Compute next id for this tier
  const idMax = maxIdsByTier(existing);
  idMax[tier] = (idMax[tier] || 0) + 1;
  const id = `${tier}-${idMax[tier]}`;

  // Place using the shared spiral logic (early placeholders land near center)
  const positions = existing.map(s => ({ x: s.x, y: s.y }));
  const pos = placeSupporter(tier, positions);

  const entry = {
    id,
    x: pos.x,
    y: pos.y,
    backer: {
      name:           'Anonymous',
      tier:           tier,
      socialhandle:   '',
      socialplatform: '',
    },
  };

  // Premium tiers get a distinct color so the placeholder still pops
  if (['nova', 'supernova', 'ufo'].includes(tier)) {
    entry.color = colorFromName('Anonymous');
  }

  // _placeholder marks this entry as reservable — auto-fill on import looks
  // for these. Real "Anonymous" backers (who fill out the form choosing to
  // remain anonymous) won't have this flag.
  entry._placeholder = true;
  if (label) entry._label = label;

  // Backup + write
  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
  }
  existing.push(entry);
  fs.writeFileSync(supportersPath, JSON.stringify(existing, null, 2) + '\n');

  console.log([
    '',
    '─────────────────────────────────────────────',
    `  Reserved ${id} as Anonymous${label ? ` (label: "${label}")` : ''}`,
    `  Placed at (${Math.round(pos.x)}, ${Math.round(pos.y)})`,
    `  Total supporters in constellation: ${existing.length}`,
    '─────────────────────────────────────────────',
    '',
    'When their form arrives:',
    `  node tools/import-supporters.js path/to/form.csv --tier ${tier} --update ${id}`,
    '',
  ].join('\n'));
}

main();
