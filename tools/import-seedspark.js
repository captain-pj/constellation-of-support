#!/usr/bin/env node
/**
 * tools/import-seedspark.js
 *
 * Converts a Seed & Spark audience-list CSV export into supporters.json entries,
 * then gently redistributes all positions so the constellation isn't too clustered.
 *
 * USAGE
 *   node tools/import-seedspark.js <audience-list.csv>
 *
 * RULES (agreed with Courtney 2026-06-25)
 *   - Only TYPE=SUPPORTER rows are imported (FOLLOWERs are skipped)
 *   - Tier is extracted from the INCENTIVE column (e.g. "$50 - Galaxy" → galaxy)
 *   - "None Selected" incentive → star
 *   - ANONYMOUS=YES → name becomes "Anonymous"
 *   - Existing supporters (by name match) are preserved as-is
 *   - Existing placeholders are filled FIFO per tier
 *   - After merging, all positions are gently redistributed to reduce clustering
 *
 * KNOWN ALIASES (hardcoded skip list — these people already exist via Tally)
 *   "Fawaz Al-Matrouk" → galaxy-3
 *   "Anthony Hand"     → comet-1 (Anthony)
 *   "Wenona"           → galaxy-1 (Winona)
 *   "David Modica"     → ufo-1 (Anonymous)
 *   "Anna Eichenauer"  → galaxy-2 (Queer German Girl)
 *
 * SPECIAL CASES
 *   "Tor Rayne"   → merged into one supernova (donated twice)
 *   "Sonyl Nagale" → ufo (was "Above Top Secret")
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const {
  placeSupporter,
  maxIdsByTier,
  colorFromName,
  buildBackerFields,
  VALID_TIERS,
} = require('./import-supporters.js');

// ── Canvas bounds ────────────────────────────────────────────────────────────

const CANVAS_WIDTH   = 5000;
const DESERT_START_Y = 1800;
const MARGIN         = 200;
const MIN_SPACING    = 200;

// ── Seed & Spark aliases: CSV names that match existing Tally supporters ─────

const SKIP_ALIASES = new Set([
  'fawaz al-matrouk',
  'anthony hand',
  'wenona',
  'david modica',
  'anna eichenauer',
]);

// ── CSV parsing (reused from import-supporters.js pattern) ───────────────────

function parseRow(line) {
  const fields = [];
  let field = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { field += '"'; i++; }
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

// ── Tier extraction from INCENTIVE column ────────────────────────────────────

function tierFromIncentive(incentive) {
  if (!incentive || incentive.trim() === '' || incentive === 'None Selected') {
    return 'star';
  }
  const lower = incentive.toLowerCase();
  if (lower.includes('above top secret')) return 'ufo';
  for (const tier of VALID_TIERS) {
    if (lower.includes(tier)) return tier;
  }
  return 'star';
}

// ── Force-directed redistribution ────────────────────────────────────────────
// Gently pushes supporters apart while anchoring them near their original spot.

/**
 * Re-place all supporters that aren't pinned (original Tally supporters).
 * Uses collision-avoidant random placement within tier zones, then a
 * force-directed smoothing pass to clean up any remaining tight spots.
 */
function redistribute(supporters, pinnedIds) {
  const pinned = new Set(pinnedIds || []);
  const MIN_DIST = MIN_SPACING;

  // Tier placement zones — higher tiers get placed higher in the sky.
  // yMin=170 keeps objects below the navbar so they're clickable/hoverable.
  const NAVBAR_Y = 170;
  const ZONES = {
    star:      { xMin: 400, xMax: 4600, yMin: 250, yMax: 1600 },
    nebula:    { xMin: 400, xMax: 4600, yMin: 220, yMax: 1500 },
    galaxy:    { xMin: 400, xMax: 4600, yMin: 200, yMax: 1400 },
    comet:     { xMin: 500, xMax: 4500, yMin: 250, yMax: 1500 },
    nova:      { xMin: 400, xMax: 4600, yMin: NAVBAR_Y, yMax: 1000 },
    supernova: { xMin: 500, xMax: 4500, yMin: NAVBAR_Y, yMax:  800 },
    ufo:       { xMin: 500, xMax: 4500, yMin: NAVBAR_Y, yMax:  600 },
  };

  // Collect pinned positions first — these are immovable
  const placed = [];
  for (const s of supporters) {
    if (pinned.has(s.id)) {
      placed.push({ x: s.x, y: s.y });
    }
  }

  // Re-place all non-pinned supporters with collision avoidance
  for (const s of supporters) {
    if (pinned.has(s.id)) continue;

    const tier = s.backer?.tier || 'star';
    const zone = ZONES[tier] || ZONES.star;
    const xRange = zone.xMax - zone.xMin;
    const yRange = zone.yMax - zone.yMin;

    let bestX = s.x, bestY = s.y, bestMinDist = 0;

    for (let attempt = 0; attempt < 500; attempt++) {
      const x = zone.xMin + Math.random() * xRange;
      const y = zone.yMin + Math.random() * yRange;

      let closestDist = Infinity;
      for (const p of placed) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < closestDist) closestDist = d;
      }

      if (closestDist >= MIN_DIST) {
        bestX = x;
        bestY = y;
        bestMinDist = closestDist;
        break;
      }

      // Track best attempt in case none clears MIN_DIST
      if (closestDist > bestMinDist) {
        bestX = x;
        bestY = y;
        bestMinDist = closestDist;
      }
    }

    s.x = bestX;
    s.y = bestY;
    placed.push({ x: bestX, y: bestY });
  }

  // Light force-directed smoothing pass
  const n = supporters.length;
  const vx = new Float64Array(n);
  const vy = new Float64Array(n);

  for (let iter = 0; iter < 100; iter++) {
    for (let i = 0; i < n; i++) {
      if (pinned.has(supporters[i].id)) continue;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dx = supporters[i].x - supporters[j].x;
        const dy = supporters[i].y - supporters[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MIN_DIST && dist > 0.1) {
          const force = 50 * (MIN_DIST - dist) / dist;
          vx[i] += dx / dist * force;
          vy[i] += dy / dist * force;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (pinned.has(supporters[i].id)) continue;
      supporters[i].x += vx[i] * 0.5;
      supporters[i].y += vy[i] * 0.5;
      vx[i] = 0; vy[i] = 0;
      supporters[i].x = Math.max(MARGIN, Math.min(CANVAS_WIDTH - MARGIN, supporters[i].x));
      supporters[i].y = Math.max(NAVBAR_Y, Math.min(DESERT_START_Y - 60, supporters[i].y));
    }
  }

  // Round positions
  for (const s of supporters) {
    s.x = Math.round(s.x);
    s.y = Math.round(s.y);
  }

  // Report remaining close pairs
  let closePairs = 0;
  let minDist = Infinity;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(supporters[i].x - supporters[j].x, supporters[i].y - supporters[j].y);
      if (d < MIN_DIST) closePairs++;
      if (d < minDist) minDist = d;
    }
  }
  console.log(`  Minimum distance: ${Math.round(minDist)}px`);
  if (closePairs > 0) {
    console.warn(`  Note: ${closePairs} pair(s) still closer than ${MIN_DIST}px after redistribution.`);
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────

function main() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    console.log('USAGE: node tools/import-seedspark.js <audience-list.csv>');
    process.exit(1);
  }

  if (!fs.existsSync(csvPath)) {
    console.error(`Error: file not found — ${csvPath}`);
    process.exit(1);
  }

  const supportersPath = path.resolve(__dirname, '..', 'supporters.json');

  // Load existing supporters
  let existing = [];
  if (fs.existsSync(supportersPath)) {
    existing = JSON.parse(fs.readFileSync(supportersPath, 'utf8'));
    console.log(`Loaded ${existing.length} existing supporter(s).`);
  }

  // Promote placeholders that already have real backer data (e.g. filled via Tally
  // but still marked _placeholder). These should not be treated as fillable slots.
  for (const s of existing) {
    if (s._placeholder && s.backer && s.backer.name && s.backer.name !== 'Anonymous') {
      console.log(`  Promoting placeholder ${s.id} → "${s.backer.name}" (has real Tally data)`);
      delete s._placeholder;
      delete s._label;
    }
  }

  // Build a set of existing names for dedup (includes promoted entries)
  const existingNames = new Set();
  for (const s of existing) {
    if (s.backer && s.backer.name) {
      existingNames.add(s.backer.name.toLowerCase());
    }
  }

  // Parse CSV
  const text = fs.readFileSync(csvPath, 'utf8');
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const headers = parseRow(lines[0]).map(h => h.trim().toUpperCase());

  const col = (name) => headers.indexOf(name);
  const nameIdx      = col('NAME');
  const typeIdx      = col('TYPE');
  const incentiveIdx = col('INCENTIVE');
  const anonymousIdx = col('ANONYMOUS');

  if (nameIdx === -1 || typeIdx === -1 || incentiveIdx === -1) {
    console.error('Error: CSV missing required columns (NAME, TYPE, INCENTIVE).');
    process.exit(1);
  }

  // Parse rows into candidate supporters
  const candidates = [];
  const torRayneRows = [];
  const seenNames = new Set();

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;

    const cols = parseRow(raw);
    const get = (idx) => idx !== -1 ? (cols[idx] || '').trim() : '';

    const type = get(typeIdx).toUpperCase();
    if (type !== 'SUPPORTER') continue;

    let name = get(nameIdx);
    const incentive = get(incentiveIdx);
    const anonymous = get(anonymousIdx).toUpperCase() === 'YES';

    // Skip known aliases (already in constellation via Tally)
    if (SKIP_ALIASES.has(name.toLowerCase())) {
      console.log(`  Skip (alias): "${name}"`);
      continue;
    }

    // Special case: Tor Rayne — collect rows, merge later
    if (name.toLowerCase() === 'tor rayne') {
      torRayneRows.push({ name, incentive, anonymous });
      continue;
    }

    let tier = tierFromIncentive(incentive);

    // Special case: Sonyl Nagale → single ufo (multiple pledges)
    if (name.toLowerCase() === 'sonyl nagale') {
      if (existingNames.has('sonyl nagale')) {
        console.log(`  Skip (exists): "${name}"`);
        continue;
      }
      tier = 'ufo';
    }

    // Handle anonymous
    if (anonymous) {
      name = 'Anonymous';
    }

    // Skip if name already exists or was already seen in this CSV
    const nameKey = name.toLowerCase();
    if (nameKey !== 'anonymous' && (existingNames.has(nameKey) || seenNames.has(nameKey))) {
      console.log(`  Skip (exists): "${name}"`);
      continue;
    }
    if (nameKey !== 'anonymous') seenNames.add(nameKey);

    candidates.push({ name, tier });
  }

  // Merge Tor Rayne → supernova (only if not already in constellation)
  if (torRayneRows.length > 0) {
    if (existingNames.has('tor rayne')) {
      console.log(`  Skip (exists): "Tor Rayne" (${torRayneRows.length} pledges, already supernova)`);
    } else {
      console.log(`  Tor Rayne: ${torRayneRows.length} pledges → merging as supernova`);
      candidates.push({ name: 'Tor Rayne', tier: 'supernova' });
    }
  }

  console.log(`\n${candidates.length} new supporter(s) to import.\n`);

  if (candidates.length === 0) {
    console.log('Nothing to import.');
    process.exit(0);
  }

  // ── Fill placeholders first (FIFO per tier), then append new entries ────────

  // Group available placeholders by tier
  const placeholdersByTier = {};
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

  const idMax = maxIdsByTier(existing);
  const positions = existing.map(s => ({ x: s.x, y: s.y }));
  const newEntries = [];
  const filledIds = [];

  for (const c of candidates) {
    const backer = {
      name:           c.name,
      tier:           c.tier,
      socialhandle:   '',
      socialplatform: '',
    };

    // Try to fill a placeholder
    const pool = placeholdersByTier[c.tier];
    if (pool && pool.length > 0) {
      const target = pool.shift();
      target.backer = backer;
      delete target._placeholder;
      delete target._label;
      if (['nova', 'supernova', 'ufo'].includes(c.tier)) {
        target.color = colorFromName(c.name);
      } else {
        delete target.color;
      }
      filledIds.push(target.id);
      console.log(`  ↺ ${target.id.padEnd(16)} "${c.name}" (filled placeholder)`);
      continue;
    }

    // Append as new entry
    idMax[c.tier] = (idMax[c.tier] || 0) + 1;
    const id = `${c.tier}-${idMax[c.tier]}`;
    const pos = placeSupporter(c.tier, positions);
    positions.push(pos);

    const entry = { id, x: pos.x, y: pos.y, backer };
    if (['nova', 'supernova', 'ufo'].includes(c.tier)) {
      entry.color = colorFromName(c.name);
    }

    console.log(`  + ${id.padEnd(16)} "${c.name}"`);
    newEntries.push(entry);
  }

  // ── Combine and redistribute ───────────────────────────────────────────────

  const combined = [...existing, ...newEntries];

  // Pin all existing supporters so only new ones get placed
  const pinnedIds = existing.map(s => s.id);

  console.log(`\nRedistributing ${combined.length} supporter(s) (${pinnedIds.length} pinned)...`);
  redistribute(combined, pinnedIds);
  console.log('  Done.');

  // ── Write ──────────────────────────────────────────────────────────────────

  if (fs.existsSync(supportersPath)) {
    fs.copyFileSync(supportersPath, supportersPath + '.backup');
    console.log(`\nBackup saved → supporters.json.backup`);
  }

  fs.writeFileSync(supportersPath, JSON.stringify(combined, null, 2) + '\n');

  // ── Summary ────────────────────────────────────────────────────────────────

  const tierCounts = {};
  combined.forEach(s => {
    const t = s.backer?.tier || '?';
    tierCounts[t] = (tierCounts[t] || 0) + 1;
  });

  const remainingPlaceholders = combined.filter(s => s._placeholder).length;

  console.log([
    '',
    '─────────────────────────────────────────────',
    `  Placeholders filled : ${filledIds.length}  (${filledIds.join(', ') || '—'})`,
    `  New entries added   : ${newEntries.length}`,
    `  Total supporters    : ${combined.length}`,
    `  Remaining placeholders: ${remainingPlaceholders}`,
    '',
    '  By tier:',
    ...VALID_TIERS.filter(t => tierCounts[t]).map(t => `    ${t.padEnd(12)} ${tierCounts[t]}`),
    '─────────────────────────────────────────────',
    '',
    'Next steps:',
    '  1. Preview locally to check the constellation.',
    '  2. git add supporters.json',
    '     git commit -m "Import Seed & Spark supporters"',
    '     git push',
    '     → Netlify deploys within ~30 seconds.',
    '',
  ].join('\n'));
}

main();
