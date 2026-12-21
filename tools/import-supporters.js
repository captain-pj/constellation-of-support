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
 *   (none)         Default: fill any matching placeholders first (FIFO), then
 *                  append remaining rows as new entries. Skips name+tier dups.
 *   --replace      Replace ALL existing supporters with the CSV data.
 *                  Use this when going live to swap test data for real supporters.
 *   --tier <tier>  Force the tier for every row in the CSV. Required when the
 *                  CSV has no "Tier" column (e.g. per-tier Tally exports).
 *                  One of: star, nebula, galaxy, comet, nova, supernova, ufo.
 *   --update <id>  Swap the backer fields of a specific existing entry with the
 *                  first row of the CSV. Preserves id, x, y.
 *   --no-fill      Skip placeholder auto-fill — append all rows as new entries.
 *                  Use this if you want to preserve every placeholder for later
 *                  manual --update assignment.
 *
 * ── PLACEHOLDER AUTO-FILL ────────────────────────────────────────────────────
 *   If tools/reserve-batch.js (or reserve-supporter.js) created placeholder
 *   entries (marked with `_placeholder: true`), the import script defaults to
 *   filling the oldest matching placeholder of each tier with the next CSV row.
 *   This lets you reserve spots ahead of time and have them populate as forms
 *   arrive, without typing --update <id> per backer.
 *
 * ── EXAMPLES ─────────────────────────────────────────────────────────────────
 *   node tools/import-supporters.js ~/Downloads/responses.csv
 *   node tools/import-supporters.js ~/Downloads/responses.csv --replace
 *   node tools/import-supporters.js ~/Downloads/star-export.csv --tier star
 *   node tools/import-supporters.js ~/Downloads/sara.csv --tier galaxy --update galaxy-3
 *   node tools/import-supporters.js ~/Downloads/star.csv --tier star --no-fill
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
// yMin >= 170 keeps objects below the navbar so they're clickable/hoverable.
const NAVBAR_Y = 170;
const TIER_ZONES = {
  star:      { xMin: 200, xMax: 4800, yMin: 250, yMax: 1600 },
  nebula:    { xMin: 200, xMax: 4800, yMin: 220, yMax: 1500 },
  galaxy:    { xMin: 200, xMax: 4800, yMin: 200, yMax: 1400 },
  comet:     { xMin: 400, xMax: 4600, yMin: 250, yMax: 1500 },
  nova:      { xMin: 300, xMax: 4700, yMin: NAVBAR_Y, yMax:  900 },
  supernova: { xMin: 300, xMax: 4700, yMin: NAVBAR_Y, yMax:  700 },
  ufo:       { xMin: 400, xMax: 4600, yMin: NAVBAR_Y, yMax:  500 },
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
 * Build the `backer` object for a supporter from a parsed CSV row.
 * Shared between the append and --update paths so both produce identical shapes.
 */
function buildBackerFields(row) {
  const backer = {
    name:           row.name,
    tier:           row.tier,
    socialhandle:   normalizeHandle(row.handle),
    socialplatform: row.platform || '',
  };
  if (row.wish)         backer.wish         = row.wish;
  if (row.mapUrl)       backer.map_url      = normalizeUrl(row.mapUrl);
  if (row.linkUrl)      backer.link_url     = normalizeUrl(row.linkUrl);
  // photo_url is intentionally NOT written: supporters.json is public, and Tally
  // upload links carry private access tokens. Photos stay in the Tally export.
  if (row.videoName)    backer.video_name   = row.videoName.trim();
  if (row.transmission) backer.transmission = row.transmission;
  if (row.artUrl) {
    if (/tally\.so\/private/.test(row.artUrl)) {
      // Private Tally links expose an access token. Download the art into
      // assets/ and point art_url there instead of publishing the link.
      console.warn(`⚠️  ${row.name}: art_url is a private Tally link; skipped. Self-host it in assets/.`);
    } else {
      backer.art_url = row.artUrl; // supernova art upload
    }
  }
  return backer;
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
    if (y < NAVBAR_Y || y > DESERT_START_Y - 60) continue;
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
  const noFill     = argv.includes('--no-fill');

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

  // Parse --update <id> flag
  let updateId = null;
  const updateFlagIdx = argv.indexOf('--update');
  if (updateFlagIdx !== -1) {
    updateId = argv[updateFlagIdx + 1] || '';
    if (!updateId || updateId.startsWith('-')) {
      console.error('Error: --update requires a supporter ID (e.g. --update galaxy-3)');
      process.exit(1);
    }
  }

  if (updateId && replaceAll) {
    console.error('Error: --update cannot be combined with --replace.');
    process.exit(1);
  }

  // Find the CSV path, skipping values that immediately follow flags that take values
  const csvPath = argv.find((a, i) => {
    if (a.startsWith('-')) return false;
    const prev = argv[i - 1];
    if (prev === '--tier' || prev === '--update') return false;
    return true;
  });

  if (!csvPath) {
    console.log([
      '',
      'USAGE',
      '  node tools/import-supporters.js <export.csv> [--tier <tier>] [--replace]',
      '  node tools/import-supporters.js <export.csv> --tier <tier> --update <id>',
      '',
      'OPTIONS',
      '  --tier <t>     Force the tier for every row in the CSV. Required when',
      '                 the CSV has no "Tier" column (Tally per-tier exports).',
      '                 One of: star, nebula, galaxy, comet, nova, supernova, ufo.',
      '  --replace      Replace ALL existing supporters with the CSV data.',
      '                 Default (no flag): append new supporters, skip duplicates.',
      '  --update <id>  Swap the backer fields of an existing entry (e.g. a',
      '                 reserved placeholder) with the first row of the CSV.',
      '                 Preserves id, x, y. Cannot be combined with --replace.',
      '',
      'EXAMPLES',
      '  node tools/import-supporters.js ~/Downloads/responses.csv',
      '  node tools/import-supporters.js ~/Downloads/responses.csv --replace',
      '  node tools/import-supporters.js ~/Downloads/star-export.csv --tier star',
      '  node tools/import-supporters.js ~/Downloads/sara.csv --tier galaxy --update galaxy-3',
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

  // ── --update path: swap a single existing entry in place ───────────────────

  if (updateId) {
    const target = existing.find(s => s.id === updateId);
    if (!target) {
      console.error(`Error: no existing supporter with id "${updateId}" in supporters.json.`);
      console.error(`       Available ids: ${existing.map(s => s.id).join(', ')}`);
      process.exit(1);
    }

    if (csvRows.length > 1) {
      console.warn(`  Warning: CSV has ${csvRows.length} rows; only the first will be used for --update.`);
    }
    const row = csvRows[0];

    if (target.backer?.tier && row.tier && target.backer.tier !== row.tier) {
      console.error(
        `Error: tier mismatch — placeholder "${updateId}" is tier "${target.backer.tier}" ` +
        `but the CSV row's tier is "${row.tier}". Re-check the form / --tier flag.`
      );
      process.exit(1);
    }

    const oldName = target.backer?.name || '(unknown)';
    target.backer = buildBackerFields(row);

    // Refresh tier-specific color, in case the placeholder was a premium tier
    // (color is derived from the supporter's display name).
    if (['nova', 'supernova', 'ufo'].includes(row.tier)) {
      target.color = colorFromName(row.name);
    } else {
      delete target.color;
    }

    // The placeholder's _label field is no longer needed once real data lands.
    delete target._label;

    // Backup + write
    if (fs.existsSync(supportersPath)) {
      fs.copyFileSync(supportersPath, supportersPath + '.backup');
      console.log(`\nBackup saved → supporters.json.backup`);
    }
    fs.writeFileSync(supportersPath, JSON.stringify(existing, null, 2) + '\n');

    console.log([
      '',
      '─────────────────────────────────────────────',
      `  Updated ${updateId} in place.`,
      `  Was : "${oldName}"`,
      `  Now : "${row.name}"`,
      `  Position preserved: (${Math.round(target.x)}, ${Math.round(target.y)})`,
      '─────────────────────────────────────────────',
      '',
    ].join('\n'));
    return;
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

  // ── Fill placeholders first (FIFO), then assign IDs + positions for the rest

  // Build a map of available placeholders per tier, ordered by id number (FIFO).
  // Only entries with _placeholder: true are considered fillable.
  const placeholdersByTier = {};
  if (!noFill) {
    for (const s of existing) {
      if (s._placeholder !== true) continue;
      const t = s.backer?.tier;
      if (!t) continue;
      if (!placeholdersByTier[t]) placeholdersByTier[t] = [];
      placeholdersByTier[t].push(s);
    }
    for (const t of Object.keys(placeholdersByTier)) {
      placeholdersByTier[t].sort((a, b) => {
        const an = parseInt((a.id || '').split('-').pop(), 10) || 0;
        const bn = parseInt((b.id || '').split('-').pop(), 10) || 0;
        return an - bn;
      });
    }
  }

  const idMax       = maxIdsByTier(existing);
  const positions   = existing.map(s => ({ x: s.x, y: s.y }));
  const newEntries  = [];
  const filledIds   = []; // for the summary line

  for (const r of toAdd) {
    // Try to fill the oldest matching placeholder of this tier
    const pool = placeholdersByTier[r.tier];
    if (pool && pool.length > 0) {
      const target = pool.shift(); // FIFO — oldest first
      const oldLabel = target._label || '';
      target.backer  = buildBackerFields(r);
      if (['nova', 'supernova', 'ufo'].includes(r.tier)) {
        target.color = colorFromName(r.name);
      } else {
        delete target.color;
      }
      delete target._placeholder;
      delete target._label;
      filledIds.push(target.id);
      console.log(`  ↺ ${target.id.padEnd(16)} "${r.name}"${oldLabel ? ` (was reserved for "${oldLabel}")` : ' (was placeholder)'}`);
      continue;
    }

    // No matching placeholder — append as a new entry
    idMax[r.tier] = (idMax[r.tier] || 0) + 1;
    const id  = `${r.tier}-${idMax[r.tier]}`;
    const pos = placeSupporter(r.tier, positions);
    positions.push(pos);

    const entry = {
      id,
      x: pos.x,
      y: pos.y,
      backer: buildBackerFields(r),
    };

    if (['nova', 'supernova', 'ufo'].includes(r.tier)) {
      entry.color = colorFromName(r.name);
    }

    console.log(`  + ${id.padEnd(16)} "${r.name}"`);
    newEntries.push(entry);
  }

  // ── Write supporters.json ─────────────────────────────────────────────────

  const combined = replaceAll ? newEntries : [...existing, ...newEntries];

  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
    console.log(`\nBackup saved → supporters.json.backup`);
  }

  fs.writeFileSync(supportersPath, JSON.stringify(combined, null, 2) + '\n');

  // ── Summary ───────────────────────────────────────────────────────────────

  const addTally  = {};
  newEntries.forEach(e => { addTally[e.backer.tier] = (addTally[e.backer.tier] || 0) + 1; });
  const addStr    = VALID_TIERS.filter(t => addTally[t]).map(t => `${t} ×${addTally[t]}`).join(', ') || '—';
  const fillStr   = filledIds.length ? filledIds.join(', ') : '—';

  // Count remaining placeholders so the user knows the inventory
  const remainingByTier = {};
  combined.forEach(s => {
    if (s._placeholder === true) {
      const t = s.backer?.tier || '?';
      remainingByTier[t] = (remainingByTier[t] || 0) + 1;
    }
  });
  const remainingStr = Object.keys(remainingByTier).length
    ? VALID_TIERS.filter(t => remainingByTier[t]).map(t => `${t} ×${remainingByTier[t]}`).join(', ')
    : 'none';

  console.log([
    '',
    '─────────────────────────────────────────────',
    `  Before              : ${existing.length} supporter(s)`,
    `  Placeholders filled : ${filledIds.length}  (${fillStr})`,
    `  New entries added   : ${newEntries.length}  (${addStr})`,
    `  Total now           : ${combined.length} supporter(s)`,
    `  Placeholders remain : ${remainingStr}`,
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

// Only run main() when invoked directly via `node tools/import-supporters.js`.
// When require()'d from another script (e.g. reserve-supporter.js), expose
// helpers so we don't duplicate placement/build logic across tools.
if (require.main === module) {
  main();
} else {
  module.exports = {
    placeSupporter,
    maxIdsByTier,
    colorFromName,
    normalizeHandle,
    normalizeUrl,
    normalizePlatform,
    buildBackerFields,
    VALID_TIERS,
    CENTER_X,
    CENTER_Y,
    CENTER_PLACEMENT_THRESHOLD,
  };
}
