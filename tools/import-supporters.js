#!/usr/bin/env node
/**
 * tools/import-supporters.js
 *
 * Converts a Google Sheets CSV export into supporters.json entries.
 *
 * ── GOOGLE FORM SETUP ────────────────────────────────────────────────────────
 * Your form should collect these fields (exact question text doesn't matter —
 * the script matches column headers flexibly — but these names are recommended):
 *
 *   "Name"           Display name shown in the constellation
 *   "Tier"           Tier code: star | nebula | galaxy | comet | nova | supernova | ufo
 *   "Social Handle"  @username, full URL, or handle
 *   "Platform"       instagram | x | youtube | tiktok | bluesky | facebook | etc.
 *   "Wish"           (optional) Custom message — shown for comet tier
 *   "Map URL"        (optional) Google Maps link — shown for comet tier
 *
 * Set "Tier" as a dropdown so donors can't enter freeform text.
 * Google Forms automatically links responses to a Google Sheet.
 *
 * ── WORKFLOW ─────────────────────────────────────────────────────────────────
 *   1. Open the linked Google Sheet for your Form responses
 *   2. File → Download → Comma Separated Values (.csv)
 *   3. Run this script:
 *        node tools/import-supporters.js ~/Downloads/Form\ Responses\ 1.csv
 *   4. Review supporters.json, then:
 *        git add supporters.json && git commit -m "Add new supporters" && git push
 *      Netlify will auto-deploy within ~30 seconds.
 *
 * ── FLAGS ─────────────────────────────────────────────────────────────────────
 *   (none)       Append mode — adds new entries, skips duplicates (safe default)
 *   --replace    Replace ALL existing supporters with the CSV data.
 *                Use this when going live to swap test data for real supporters.
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/import-supporters.js ~/Downloads/responses.csv
 *   node tools/import-supporters.js ~/Downloads/responses.csv --replace
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// ── Canvas configuration (mirrors scripts/config/constants.js) ───────────────

const CANVAS_WIDTH    = 5000;
const CANVAS_HEIGHT   = 2000;
const DESERT_START_Y  = 1800; // Y at which desert begins; supporters must stay above this

// Sky placement zones per tier.
// Higher-tier supporters are placed higher in the sky.
const TIER_ZONES = {
  star:      { xMin: 200, xMax: 4800, yMin: 100, yMax: 1600 },
  nebula:    { xMin: 200, xMax: 4800, yMin: 100, yMax: 1500 },
  galaxy:    { xMin: 200, xMax: 4800, yMin: 100, yMax: 1400 },
  comet:     { xMin: 400, xMax: 4600, yMin: 100, yMax: 1500 },
  nova:      { xMin: 300, xMax: 4700, yMin:  80, yMax:  900 },
  supernova: { xMin: 300, xMax: 4700, yMin:  60, yMax:  700 },
  ufo:       { xMin: 400, xMax: 4600, yMin:  50, yMax:  500 },
};

const VALID_TIERS = ['star', 'nebula', 'galaxy', 'comet', 'nova', 'supernova', 'ufo'];

// Color palette for premium tiers (nova / supernova / ufo).
// Assigned deterministically from the supporter's name so it's stable across imports.
const PALETTE = [
  '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffd93d',
  '#6bcb77', '#ff9f1c', '#e71d36', '#9b5de5', '#f15bb5',
  '#00bbf9', '#fee440', '#f3722c', '#90be6d', '#577590',
];

// Minimum pixel spacing between any two supporter positions
const MIN_SPACING = 150;

// ── Helpers ───────────────────────────────────────────────────────────────────

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(31, h) + str.charCodeAt(i) | 0;
  }
  return Math.abs(h);
}

/** Return a deterministic color from PALETTE based on the supporter's name. */
function colorFromName(name) {
  return PALETTE[hashString(name) % PALETTE.length];
}

/**
 * Generate a canvas (x, y) position for a supporter, avoiding positions that
 * are too close to existing ones. Falls back to a random valid position if
 * spacing cannot be satisfied after many attempts (e.g., very crowded canvas).
 */
function placeSupporter(tier, existingPositions) {
  const zone   = TIER_ZONES[tier] || TIER_ZONES.star;
  const xRange = zone.xMax - zone.xMin;
  const yRange = zone.yMax - zone.yMin;

  for (let attempt = 0; attempt < 300; attempt++) {
    const x = zone.xMin + Math.random() * xRange;
    const y = zone.yMin + Math.random() * yRange;

    const tooClose = existingPositions.some(p => {
      const dx = p.x - x, dy = p.y - y;
      return Math.sqrt(dx * dx + dy * dy) < MIN_SPACING;
    });

    if (!tooClose) return { x, y };
  }

  // Canvas is very crowded — place anyway (app will still render it fine)
  console.warn(`  Warning: could not find well-spaced position for a "${tier}" supporter after 300 attempts.`);
  return {
    x: zone.xMin + Math.random() * xRange,
    y: zone.yMin + Math.random() * yRange,
  };
}

// ── CSV parsing ───────────────────────────────────────────────────────────────

/** Parse one CSV line, respecting quoted fields and escaped double-quotes (""). */
function parseRow(line) {
  const fields = [];
  let field = '';
  let inQ = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { field += '"'; i++; } // escaped quote
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      fields.push(field); field = '';
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}

/**
 * Parse a full CSV string and return an array of supporter row objects.
 * Column matching is fuzzy — it looks for substrings in the header text so it
 * works with both the import template and raw Google Form exports (which prepend
 * a "Timestamp" column and use the full question text as headers).
 */
function parseCSV(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) throw new Error('CSV file appears empty or has only a header row.');

  const headers = parseRow(lines[0]).map(h => h.trim().toLowerCase());

  /**
   * Find the first column index whose header contains any of the given substrings.
   * Returns -1 if no match found.
   */
  const findCol = (...substrings) => {
    for (const s of substrings) {
      const idx = headers.findIndex(h => h.includes(s));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const nameCol     = findCol('name', 'display');
  const tierCol     = findCol('tier', 'level');
  const handleCol   = findCol('handle', 'username', 'social media handle', 'social handle', 'link', 'url');
  const platformCol = findCol('platform', 'network', 'social media');
  const wishCol     = findCol('wish', 'message', 'note');
  const mapCol      = findCol('map', 'location');

  if (nameCol === -1) {
    console.error('Headers found:', headers.join(', '));
    throw new Error(
      'No "Name" column found.\n' +
      'Make sure your Google Form has a question whose title contains the word "Name".'
    );
  }
  if (tierCol === -1) {
    console.error('Headers found:', headers.join(', '));
    throw new Error(
      'No "Tier" column found.\n' +
      'Make sure your Google Form has a question whose title contains the word "Tier".'
    );
  }

  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue; // skip blank lines

    const cols = parseRow(raw);
    const col  = (idx) => (idx !== -1 ? (cols[idx] || '').trim() : '');

    const name     = col(nameCol);
    const tierRaw  = col(tierCol).toLowerCase().replace(/\s+/g, ''); // strip spaces
    const handle   = col(handleCol);
    const platform = col(platformCol).toLowerCase().trim();
    const wish     = col(wishCol);
    const mapUrl   = col(mapCol);

    if (!name) {
      console.warn(`  Row ${i + 1}: skipped — empty name.`);
      continue;
    }

    // Accept common shorthand (e.g. "ufo" or "UFO" or "Ufo")
    const tier = tierRaw.replace(/[^a-z]/g, '');

    if (!VALID_TIERS.includes(tier)) {
      console.warn(`  Row ${i + 1}: skipped "${name}" — unrecognised tier "${tierRaw}".`);
      console.warn(`             Valid tiers: ${VALID_TIERS.join(', ')}`);
      continue;
    }

    rows.push({ name, tier, handle, platform, wish, mapUrl });
  }

  return rows;
}

// ── ID management ─────────────────────────────────────────────────────────────

/** Return a map of {tier → highest sequential number used} from existing data. */
function maxIdsByTier(existing) {
  const max = Object.fromEntries(VALID_TIERS.map(t => [t, 0]));
  for (const s of existing) {
    if (!s.id) continue;
    const parts = s.id.split('-');
    const num   = parseInt(parts[parts.length - 1], 10);
    const tier  = parts.slice(0, -1).join('-');
    if (!isNaN(num) && max[tier] !== undefined) {
      max[tier] = Math.max(max[tier], num);
    }
  }
  return max;
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main() {
  const argv       = process.argv.slice(2);
  const replaceAll = argv.includes('--replace');
  const csvPath    = argv.find(a => !a.startsWith('-'));

  if (!csvPath) {
    console.log([
      '',
      'USAGE',
      '  node tools/import-supporters.js <export.csv> [--replace]',
      '',
      'OPTIONS',
      '  --replace   Replace ALL existing supporters with the CSV data.',
      '              Default (no flag): append new supporters, skip duplicates.',
      '',
      'EXAMPLES',
      '  node tools/import-supporters.js ~/Downloads/responses.csv',
      '  node tools/import-supporters.js ~/Downloads/responses.csv --replace',
      '',
    ].join('\n'));
    process.exit(1);
  }

  if (!fs.existsSync(csvPath)) {
    console.error(`Error: file not found — ${csvPath}`);
    process.exit(1);
  }

  const supportersPath = path.resolve(__dirname, '..', 'supporters.json');

  // ── Load existing supporters ──────────────────────────────────────────────

  let existing = [];
  if (!replaceAll && fs.existsSync(supportersPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(supportersPath, 'utf8'));
      console.log(`Loaded ${existing.length} existing supporter(s) from supporters.json.`);
    } catch (e) {
      console.warn('Warning: supporters.json could not be parsed — starting fresh.');
      existing = [];
    }
  } else if (replaceAll) {
    console.log('--replace flag set: all existing supporters will be replaced.');
  }

  // ── Parse CSV ─────────────────────────────────────────────────────────────

  let csvRows;
  try {
    csvRows = parseCSV(fs.readFileSync(csvPath, 'utf8'));
  } catch (e) {
    console.error(`CSV error: ${e.message}`);
    process.exit(1);
  }

  console.log(`CSV contains ${csvRows.length} valid row(s).`);

  if (csvRows.length === 0) {
    console.log('Nothing to import.');
    process.exit(0);
  }

  // ── Deduplicate ───────────────────────────────────────────────────────────
  // A supporter is considered a duplicate if both name (case-insensitive) and
  // tier already exist in supporters.json. This prevents re-adding someone on
  // every CSV export as new form responses accumulate.

  const existingKeys = new Set(
    existing.map(s => `${(s.backer?.name || '').toLowerCase()}||${s.backer?.tier}`)
  );

  const toAdd = csvRows.filter(r => {
    const key = `${r.name.toLowerCase()}||${r.tier}`;
    if (existingKeys.has(key)) {
      console.log(`  Skipping duplicate: "${r.name}" (${r.tier})`);
      return false;
    }
    return true;
  });

  if (toAdd.length === 0) {
    console.log('\nAll CSV entries already exist in supporters.json — nothing to add.');
    process.exit(0);
  }

  console.log(`\nImporting ${toAdd.length} new supporter(s)…`);

  // ── Assign IDs and positions ──────────────────────────────────────────────

  const idMax     = maxIdsByTier(existing);
  const positions = existing.map(s => ({ x: s.x, y: s.y }));

  const newEntries = toAdd.map(r => {
    idMax[r.tier] = (idMax[r.tier] || 0) + 1;
    const id  = `${r.tier}-${idMax[r.tier]}`;
    const pos = placeSupporter(r.tier, positions);
    positions.push(pos); // keep future placements from colliding with this one

    const entry = {
      id,
      x: pos.x,
      y: pos.y,
      backer: {
        name:           r.name,
        tier:           r.tier,
        socialhandle:   r.handle   || '',
        socialplatform: r.platform || '',
      },
    };

    // Assign a distinct color for premium tiers
    if (['nova', 'supernova', 'ufo'].includes(r.tier)) {
      entry.color = colorFromName(r.name);
    }

    if (r.wish)   entry.backer.wish    = r.wish;
    if (r.mapUrl) entry.backer.map_url = r.mapUrl;

    console.log(`  + ${id.padEnd(16)} "${r.name}"`);
    return entry;
  });

  // ── Write supporters.json ─────────────────────────────────────────────────

  const combined = replaceAll ? newEntries : [...existing, ...newEntries];

  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
    console.log(`\nBackup saved → supporters.json.backup`);
  }

  fs.writeFileSync(supportersPath, JSON.stringify(combined, null, 2) + '\n');

  // ── Summary ───────────────────────────────────────────────────────────────

  const tally = {};
  newEntries.forEach(e => { tally[e.backer.tier] = (tally[e.backer.tier] || 0) + 1; });
  const tallyStr = VALID_TIERS.filter(t => tally[t]).map(t => `${t} ×${tally[t]}`).join(', ');

  console.log([
    '',
    '─────────────────────────────────────────────',
    `  Before : ${existing.length} supporter(s)`,
    `  Added  : ${newEntries.length} supporter(s)  (${tallyStr})`,
    `  Total  : ${combined.length} supporter(s)`,
    '─────────────────────────────────────────────',
    '',
    'Next steps:',
    '  1. Preview locally — open http://localhost:3000 and check the constellation.',
    '  2. Delete supporters.json.backup once you are happy.',
    '  3. git add supporters.json',
    '     git commit -m "Add supporters from Seed & Spark batch"',
    '     git push',
    '     → Netlify will deploy automatically within ~30 seconds.',
    '',
  ].join('\n'));
}

main();
