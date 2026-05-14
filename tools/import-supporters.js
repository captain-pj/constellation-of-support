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
 *   (none)         Append mode — adds new entries, skips duplicates (safe default)
 *   --replace      Replace ALL existing supporters with the CSV data.
 *                  Use this when going live to swap test data for real supporters.
 *   --tier <tier>  Force the tier for every row in the CSV. Required when the
 *                  CSV has no "Tier" column (e.g. per-tier Tally exports).
 *                  One of: star, nebula, galaxy, comet, nova, supernova, ufo.
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/import-supporters.js ~/Downloads/responses.csv
 *   node tools/import-supporters.js ~/Downloads/responses.csv --replace
 *   node tools/import-supporters.js ~/Downloads/star-export.csv --tier star
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// ── Canvas configuration (mirrors scripts/config/constants.js) ───────────────

const CANVAS_WIDTH    = 5000;
const CANVAS_HEIGHT   = 2000;
const DESERT_START_Y  = 1800; // Y at which desert begins; supporters must stay above this

// Sky placement zones per tier (used once the constellation grows past
// CENTER_PLACEMENT_THRESHOLD supporters). Higher-tier supporters land higher.
const TIER_ZONES = {
  star:      { xMin: 200, xMax: 4800, yMin: 100, yMax: 1600 },
  nebula:    { xMin: 200, xMax: 4800, yMin: 100, yMax: 1500 },
  galaxy:    { xMin: 200, xMax: 4800, yMin: 100, yMax: 1400 },
  comet:     { xMin: 400, xMax: 4600, yMin: 100, yMax: 1500 },
  nova:      { xMin: 300, xMax: 4700, yMin:  80, yMax:  900 },
  supernova: { xMin: 300, xMax: 4700, yMin:  60, yMax:  700 },
  ufo:       { xMin: 400, xMax: 4600, yMin:  50, yMax:  500 },
};

// "Cluster-near-center until N" placement.
// The visible viewport on page load is roughly centered at (2500, 1450).
// Supporters placed there are immediately visible without scrolling. Once the
// constellation has CENTER_PLACEMENT_THRESHOLD supporters, the central area is
// considered "full enough" to start using tier zones across the wider canvas.
const CENTER_X                     = 2500;
const CENTER_Y                     = 1450;
const CENTER_PLACEMENT_THRESHOLD   = 20;
const SPIRAL_STEP                  = 100;  // px per sqrt(index) — controls density
const SPIRAL_Y_SQUISH              = 0.65; // < 1 keeps the spiral inside the
                                            // visible sky (wider than tall)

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
 * Normalize a social handle so it starts with "@".
 * Leaves URLs alone (so someone who pasted a full profile URL doesn't get
 * an "@https://..." monstrosity), and returns "" for empty input.
 */
function normalizeHandle(handle) {
  if (!handle) return '';
  const trimmed = handle.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed; // looks like a URL — leave alone
  if (trimmed.startsWith('@')) return trimmed;
  return '@' + trimmed;
}

/**
 * Normalize a URL so it starts with "https://".
 * Returns "" for empty input.
 */
function normalizeUrl(url) {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return 'https://' + trimmed;
}

/**
 * Normalize a platform string from a Tally dropdown to the canonical lowercase
 * key that the site's tooltip code switches on (see scripts/ui/Tooltip.js).
 * Tally returns things like "Twitter(X)" or "X (Twitter)" — collapse them all to "x".
 */
function normalizePlatform(platform) {
  if (!platform) return '';
  const lower = platform.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!lower) return '';
  // X / Twitter variants
  if (/^(twitter\s*\(x\)|x\s*\(twitter\)|twitter|x)$/.test(lower)) return 'x';
  return lower;
}

/**
 * Place the next supporter using a phyllotactic (sunflower) spiral around the
 * viewport-center point. Index is the count of supporters already placed.
 * A small angular and radial jitter is added so the pattern doesn't read as
 * a perfect mathematical spiral — it should feel like a real constellation
 * growing outward from a central seed.
 */
function placeInCenterSpiral(index, existingPositions) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~137.5°

  for (let attempt = 0; attempt < 20; attempt++) {
    const angleJitter  = (Math.random() - 0.5) * 0.35; // ±~10°
    const radiusJitter = (Math.random() - 0.5) * 40;
    const angle  = index * goldenAngle + angleJitter;
    const radius = SPIRAL_STEP * Math.sqrt(index + 1) + radiusJitter;

    const x = CENTER_X + Math.cos(angle) * radius;
    const y = CENTER_Y + Math.sin(angle) * radius * SPIRAL_Y_SQUISH;

    // Keep within sky (above desert) and within canvas bounds
    if (y < 100 || y > DESERT_START_Y - 60) continue;
    if (x < 200 || x > CANVAS_WIDTH - 200) continue;

    const tooClose = existingPositions.some(p =>
      Math.hypot(p.x - x, p.y - y) < MIN_SPACING
    );
    if (!tooClose) return { x, y };
  }

  // Fallback: spiral position with no jitter, ignoring spacing
  const angle  = index * goldenAngle;
  const radius = SPIRAL_STEP * Math.sqrt(index + 1);
  return {
    x: CENTER_X + Math.cos(angle) * radius,
    y: CENTER_Y + Math.sin(angle) * radius * SPIRAL_Y_SQUISH,
  };
}

/**
 * Generate a canvas (x, y) position for a supporter.
 *   • If the constellation has fewer than CENTER_PLACEMENT_THRESHOLD supporters,
 *     place near the viewport center using a sunflower spiral so the earliest
 *     backers are immediately visible on page load.
 *   • Otherwise fall back to the per-tier zones across the wider canvas.
 *
 * The min-spacing rule still applies in both modes; in tier-zone mode we retry
 * up to 300 times before giving up.
 */
function placeSupporter(tier, existingPositions) {
  const totalSoFar = existingPositions.length;

  if (totalSoFar < CENTER_PLACEMENT_THRESHOLD) {
    return placeInCenterSpiral(totalSoFar, existingPositions);
  }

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
function parseCSV(text, forcedTier) {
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

  const nameCol     = findCol('display name', 'name', 'display');
  const tierCol     = findCol('tier', 'level');
  const handleCol   = findCol('profile name', 'social handle', 'handle', 'username');
  const platformCol = findCol('platform', 'network');
  const mapCol      = findCol('map', 'location');
  const linkCol     = findCol('any other site', 'other site', 'website url', 'website', 'external link');
  // Supernova-specific upload (image/audio/video that lingers post-burst).
  // Matched BEFORE photoCol so it takes priority over generic "upload" matches.
  const artCol      = findCol('share with the galaxy', 'a short video', 'image, audio', 'a poem, an image');
  // Abduction-reel photo upload. Tally defaults to the literal label
  // "Untitled file upload field" when no question title is set, so match on
  // that specifically rather than the generic "upload" (which would also
  // match the supernova art column).
  let   photoCol    = findCol('untitled file upload', 'file upload field', 'headshot', 'photo for', 'abduction');
  const videoCol    = findCol('on your video', 'name on your video', 'video name', 'video credit');
  // Personal message / transmission. Used by UFO ("transmission"), nova
  // ("words of encouragement"), and any future tier that has a note from the
  // backer. All land in supporter.backer.transmission and the tooltip code
  // decides how to render it per-tier.
  const transCol    = findCol(
    'transmission',
    'message to be displayed',
    'speech bubble',
    'words of encouragement',
    'note to the sky'
  );
  let   wishCol     = findCol('wish', 'message', 'note');

  // De-dupe: prevent photoCol from accidentally claiming the supernova art column.
  if (photoCol !== -1 && photoCol === artCol) {
    photoCol = -1;
  }

  // De-dupe: substrings like "wish" appear inside the link question's wording
  // ("If you do not wish to link to social media...") and "message" appears in
  // the UFO/supernova questions. If wishCol collides with any more-specific
  // column, treat wish as not present.
  const claimed = [linkCol, platformCol, handleCol, photoCol, videoCol, transCol, artCol].filter(c => c !== -1);
  if (wishCol !== -1 && claimed.includes(wishCol)) {
    wishCol = -1;
  }

  if (nameCol === -1) {
    console.error('Headers found:', headers.join(', '));
    throw new Error(
      'No "Name" column found.\n' +
      'Make sure your form has a question whose title contains the word "Name" (or "Display name").'
    );
  }
  if (tierCol === -1 && !forcedTier) {
    console.error('Headers found:', headers.join(', '));
    throw new Error(
      'No "Tier" column found and no --tier flag was set.\n' +
      'Either include a Tier column in the CSV, or pass --tier <star|nebula|galaxy|comet|nova|supernova|ufo>.'
    );
  }

  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue; // skip blank lines

    const cols = parseRow(raw);
    const col  = (idx) => (idx !== -1 ? (cols[idx] || '').trim() : '');

    const name         = col(nameCol);
    const tierRaw      = forcedTier
      ? forcedTier
      : col(tierCol).toLowerCase().replace(/\s+/g, ''); // strip spaces
    const handle       = col(handleCol);
    const platform     = normalizePlatform(col(platformCol));
    const wish         = col(wishCol);
    const mapUrl       = col(mapCol);
    const linkUrl      = col(linkCol);
    const photoUrl     = col(photoCol);
    const videoName    = col(videoCol);
    const transmission = col(transCol);
    const artUrl       = col(artCol); // supernova: image/audio/video upload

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

    rows.push({ name, tier, handle, platform, wish, mapUrl, linkUrl, photoUrl, videoName, transmission, artUrl });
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

  // Parse --tier <value> flag
  let forcedTier = null;
  const tierFlagIdx = argv.indexOf('--tier');
  if (tierFlagIdx !== -1) {
    forcedTier = (argv[tierFlagIdx + 1] || '').toLowerCase();
    if (!VALID_TIERS.includes(forcedTier)) {
      console.error(`Error: --tier must be one of: ${VALID_TIERS.join(', ')}`);
      process.exit(1);
    }
  }

  // Find the CSV path, skipping values that immediately follow --tier
  const csvPath = argv.find((a, i) =>
    !a.startsWith('-') && argv[i - 1] !== '--tier'
  );

  if (!csvPath) {
    console.log([
      '',
      'USAGE',
      '  node tools/import-supporters.js <export.csv> [--tier <tier>] [--replace]',
      '',
      'OPTIONS',
      '  --tier <t>  Force the tier for every row in the CSV. Required when the',
      '              CSV has no "Tier" column (e.g. per-tier Tally exports).',
      '              One of: star, nebula, galaxy, comet, nova, supernova, ufo.',
      '  --replace   Replace ALL existing supporters with the CSV data.',
      '              Default (no flag): append new supporters, skip duplicates.',
      '',
      'EXAMPLES',
      '  node tools/import-supporters.js ~/Downloads/responses.csv',
      '  node tools/import-supporters.js ~/Downloads/responses.csv --replace',
      '  node tools/import-supporters.js ~/Downloads/star-export.csv --tier star',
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
    csvRows = parseCSV(fs.readFileSync(csvPath, 'utf8'), forcedTier);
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
        socialhandle:   normalizeHandle(r.handle),
        socialplatform: r.platform || '',
      },
    };

    // Assign a distinct color for premium tiers
    if (['nova', 'supernova', 'ufo'].includes(r.tier)) {
      entry.color = colorFromName(r.name);
    }

    if (r.wish)         entry.backer.wish         = r.wish;
    if (r.mapUrl)       entry.backer.map_url      = normalizeUrl(r.mapUrl);
    if (r.linkUrl)      entry.backer.link_url     = normalizeUrl(r.linkUrl);
    if (r.photoUrl)     entry.backer.photo_url    = r.photoUrl; // Tally-hosted URL, do not re-normalize
    if (r.videoName)    entry.backer.video_name   = r.videoName;
    if (r.transmission) entry.backer.transmission = r.transmission;
    if (r.artUrl)       entry.backer.art_url      = r.artUrl;   // supernova art upload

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
