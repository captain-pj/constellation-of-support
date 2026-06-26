#!/usr/bin/env node
/**
 * tools/reserve-batch.js
 *
 * Reserves multiple "Anonymous" placeholder supporters across tiers in a single
 * run. Useful when you have a known batch of backers (e.g. 5 stars + 2 nebulae
 * + 1 galaxy) who haven't all filled out the form yet — reserve their spots in
 * the constellation now, and the import script will fill them in (FIFO) as
 * each Tally response arrives.
 *
 * ── USAGE ────────────────────────────────────────────────────────────────────
 *   node tools/reserve-batch.js [--<tier> <count>] ...
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/reserve-batch.js --star 5 --nebula 2 --galaxy 1 --nova 1 --ufo 1
 *   node tools/reserve-batch.js --comet 3
 *
 * ── NOTES ────────────────────────────────────────────────────────────────────
 *   • Each placeholder is created with name "Anonymous" and marked with
 *     `_placeholder: true` so the import script can detect and fill it later.
 *   • Placeholders are positioned using the same spiral logic as the import
 *     script, so the constellation continues to fill outward from the center.
 *   • To fill placeholders with real backer data, just run the normal import:
 *       node tools/import-supporters.js path/to/star.csv --tier star
 *     The script will auto-fill the oldest matching placeholder(s) first
 *     (FIFO by id number), and append any remaining rows as new entries.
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

  // Parse --<tier> <count> pairs
  const counts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const tier = a.slice(2).toLowerCase();
      if (!VALID_TIERS.includes(tier)) {
        console.error(`Error: unknown tier "${tier}". Valid: ${VALID_TIERS.join(', ')}`);
        process.exit(1);
      }
      const n = parseInt(argv[i + 1], 10);
      if (!Number.isFinite(n) || n < 1) {
        console.error(`Error: --${tier} expects a positive integer count (got "${argv[i + 1]}")`);
        process.exit(1);
      }
      counts[tier] = (counts[tier] || 0) + n;
      i++; // skip the count value
    }
  }

  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  if (total === 0) {
    console.log([
      '',
      'USAGE',
      '  node tools/reserve-batch.js [--<tier> <count>] ...',
      '',
      'EXAMPLES',
      '  node tools/reserve-batch.js --star 5 --nebula 2 --galaxy 1 --nova 1 --ufo 1',
      '  node tools/reserve-batch.js --comet 3',
      '',
      'TIERS',
      '  ' + VALID_TIERS.join(', '),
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

  const idMax     = maxIdsByTier(existing);
  const positions = existing.map(s => ({ x: s.x, y: s.y }));
  const newEntries = [];

  // Reserve in a deterministic order so the spiral assigns predictably
  // (premium tiers first so they tend to cluster nearer the center early on).
  const orderedTiers = ['ufo', 'supernova', 'nova', 'galaxy', 'nebula', 'comet', 'star'];

  for (const tier of orderedTiers) {
    const count = counts[tier] || 0;
    for (let n = 0; n < count; n++) {
      idMax[tier] = (idMax[tier] || 0) + 1;
      const id  = `${tier}-${idMax[tier]}`;
      const pos = placeSupporter(tier, positions);
      positions.push(pos);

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
        _placeholder: true,
      };

      if (['nova', 'supernova', 'ufo'].includes(tier)) {
        entry.color = colorFromName('Anonymous');
      }

      newEntries.push(entry);
    }
  }

  // Backup + write
  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
  }
  const combined = [...existing, ...newEntries];
  fs.writeFileSync(supportersPath, JSON.stringify(combined, null, 2) + '\n');

  // Summary
  const tallyStr = orderedTiers
    .filter(t => counts[t])
    .map(t => `${t} ×${counts[t]}`)
    .join(', ');

  console.log([
    '',
    '─────────────────────────────────────────────',
    `  Reserved ${total} placeholder(s): ${tallyStr}`,
    `  New ids: ${newEntries.map(e => e.id).join(', ')}`,
    `  Total supporters in constellation: ${combined.length}`,
    '─────────────────────────────────────────────',
    '',
    'When backer forms arrive, just run the normal import per tier:',
    '  node tools/import-supporters.js path/to/star.csv --tier star',
    'Each row will fill the oldest matching placeholder, FIFO, and overflow',
    'rows will be appended as new supporters.',
    '',
  ].join('\n'));
}

main();
