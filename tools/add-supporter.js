#!/usr/bin/env node
/**
 * tools/add-supporter.js
 *
 * The "I'll just type the name myself" tool. Adds a single supporter to the
 * constellation by name + tier — no Tally form, no CSV, no socials required.
 * Use this when a backer hasn't (and probably won't) fill out the form, and you
 * just want to give them their spot in the sky using the display name they
 * picked on Seed & Spark.
 *
 * ── USAGE ────────────────────────────────────────────────────────────────────
 *   node tools/add-supporter.js --tier <tier> --name "<display name>"
 *
 * ── OPTIONS ──────────────────────────────────────────────────────────────────
 *   --tier <t>     Required. One of: star, nebula, galaxy, comet, nova,
 *                  supernova, ufo.
 *   --name <txt>   Required. Display name as it should appear in the
 *                  constellation (e.g. the name they used on Seed & Spark).
 *                  Use "Anonymous" if they want to be anonymous — though for
 *                  that, reserve-supporter.js is usually a better fit.
 *
 * ── BEHAVIOR ─────────────────────────────────────────────────────────────────
 *   1. Looks for the oldest existing placeholder (`_placeholder: true`) for
 *      this tier. If one exists, it gets filled in — the placeholder's id, x,
 *      and y are preserved so the constellation doesn't visually reshuffle.
 *   2. Otherwise, appends a new entry, placed via the same spiral logic the
 *      import script uses (early supporters cluster near the viewport center).
 *   3. Skips creating duplicates: if a real (non-placeholder) entry with the
 *      same name + tier already exists, the script bails with a warning.
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/add-supporter.js --tier star --name "Jamie Smith"
 *   node tools/add-supporter.js --tier galaxy --name "Sara K."
 *   node tools/add-supporter.js --tier nova --name "Cosmic Lou"
 *
 * ── AFTER RUNNING ────────────────────────────────────────────────────────────
 *   git add supporters.json
 *   git commit -m "Add <name> (<tier>)"
 *   git push
 *   Netlify auto-deploys within ~30 seconds.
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

function getFlag(argv, name) {
  const i = argv.indexOf(name);
  if (i === -1) return '';
  return argv[i + 1] || '';
}

function printUsage() {
  console.log([
    '',
    'USAGE',
    '  node tools/add-supporter.js --tier <tier> --name "<display name>"',
    '',
    'OPTIONS',
    '  --tier <t>     Required. One of: ' + VALID_TIERS.join(', '),
    '  --name <txt>   Required. Display name (e.g. their Seed & Spark name).',
    '',
    'EXAMPLES',
    '  node tools/add-supporter.js --tier star --name "Jamie Smith"',
    '  node tools/add-supporter.js --tier galaxy --name "Sara K."',
    '',
  ].join('\n'));
}

function main() {
  const argv = process.argv.slice(2);
  const tier = getFlag(argv, '--tier').toLowerCase();
  const name = getFlag(argv, '--name').trim();

  if (!tier || !VALID_TIERS.includes(tier)) {
    console.error(`Error: --tier is required and must be one of: ${VALID_TIERS.join(', ')}`);
    printUsage();
    process.exit(1);
  }
  if (!name) {
    console.error('Error: --name is required.');
    printUsage();
    process.exit(1);
  }

  const supportersPath = path.resolve(__dirname, '..', 'supporters.json');

  let existing = [];
  if (fs.existsSync(supportersPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(supportersPath, 'utf8'));
    } catch (e) {
      console.warn('Warning: supporters.json could not be parsed — starting fresh.');
      existing = [];
    }
  }

  // Skip obvious duplicates (case-insensitive name + same tier, non-placeholder).
  const dup = existing.find(s =>
    !s._placeholder &&
    s.backer &&
    s.backer.tier === tier &&
    (s.backer.name || '').trim().toLowerCase() === name.toLowerCase()
  );
  if (dup) {
    console.warn(`Skipping — "${name}" is already in the constellation as ${dup.id}.`);
    process.exit(0);
  }

  // Try to fill the oldest matching placeholder first.
  const placeholdersForTier = existing
    .filter(s => s._placeholder && s.backer && s.backer.tier === tier)
    .sort((a, b) => {
      const an = parseInt((a.id || '').split('-')[1], 10) || 0;
      const bn = parseInt((b.id || '').split('-')[1], 10) || 0;
      return an - bn;
    });

  const backerFields = {
    name:           name,
    tier:           tier,
    socialhandle:   '',
    socialplatform: '',
  };

  let target;
  let mode; // 'filled' | 'new'

  if (placeholdersForTier.length > 0) {
    target = placeholdersForTier[0];
    target.backer = backerFields;
    delete target._placeholder;
    delete target._label;
    // Premium tiers get a custom color derived from the name (matches import-supporters).
    if (['nova', 'supernova', 'ufo'].includes(tier)) {
      target.color = colorFromName(name);
    } else {
      // If a placeholder had a color set (e.g. it was reserved as a premium tier),
      // refresh it so the color matches the new name.
      if (target.color) target.color = colorFromName(name);
    }
    mode = 'filled';
  } else {
    const idMax = maxIdsByTier(existing);
    idMax[tier] = (idMax[tier] || 0) + 1;
    const id = `${tier}-${idMax[tier]}`;

    const positions = existing.map(s => ({ x: s.x, y: s.y }));
    const pos = placeSupporter(tier, positions);

    target = {
      id,
      x: pos.x,
      y: pos.y,
      backer: backerFields,
    };
    if (['nova', 'supernova', 'ufo'].includes(tier)) {
      target.color = colorFromName(name);
    }
    existing.push(target);
    mode = 'new';
  }

  // Backup + write
  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
  }
  fs.writeFileSync(supportersPath, JSON.stringify(existing, null, 2) + '\n');

  console.log([
    '',
    '─────────────────────────────────────────────',
    mode === 'filled'
      ? `  Filled placeholder ${target.id} → ${name} (${tier})`
      : `  Added ${target.id} → ${name} (${tier})`,
    `  Position: (${Math.round(target.x)}, ${Math.round(target.y)})`,
    `  Total supporters: ${existing.length}`,
    '─────────────────────────────────────────────',
    '',
    'Next:',
    '  git add supporters.json && git commit -m "Add ' + name + ' (' + tier + ')" && git push',
    '',
  ].join('\n'));
}

main();
