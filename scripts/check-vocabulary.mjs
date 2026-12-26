#!/usr/bin/env node
/**
 * scripts/check-vocabulary.mjs - the drift gate.
 *
 * The spec, the registry, and the battery are ONE source. This gate refuses when
 * they disagree, in either direction:
 *
 *   - a code in the registry but not in spec/refusals.json  (undocumented refusal)
 *   - a code in the vocabulary but not in the registry      (a promise with no check)
 *   - a code the battery never exercises                    (an unproven refusal)
 *   - the SPEC section 7 table disagrees with the vocabulary
 *
 * This is what makes "define it, enforce it" mechanical: you cannot add a refusal
 * to the code without documenting it, cannot document one without implementing it,
 * and cannot ship one without a battery row that proves it fires.
 *
 * --write: regenerate the section 7 table inside spec/SPEC.md from the vocabulary.
 * Default: check only (exit 1 on drift).
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES, BASELINE_CODES } from '../src/rules.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WRITE = process.argv.includes('--write');

const vocab = JSON.parse(readFileSync(join(ROOT, 'spec', 'refusals.json'), 'utf8'));
const vocabCodes = vocab.codes.map((c) => c.code);
const registryCodes = [...RULES.map((r) => r.code), ...BASELINE_CODES];

// The battery: which codes does it actually exercise?
const batteryDir = join(ROOT, 'labs', 'refusal-battery');
const battery = readFileSync(join(ROOT, 'labs', 'refusal-matrix.tresridge.json'), 'utf8');
const matrix = JSON.parse(battery);
const exercised = new Set();
for (const row of matrix.rows) {
  for (const c of row.observed.violations || []) exercised.add(c);
  for (const c of row.observed.warnings || []) exercised.add(c);
  for (const c of row.observed.declErrors || []) exercised.add(c);
}

const problems = [];
const undocumented = registryCodes.filter((c) => !vocabCodes.includes(c));
const unimplemented = vocabCodes.filter((c) => !registryCodes.includes(c));
const unproven = vocabCodes.filter((c) => !exercised.has(c));

if (undocumented.length) problems.push(`in the registry but NOT in spec/refusals.json: ${undocumented.join(', ')}`);
if (unimplemented.length) problems.push(`in spec/refusals.json but NOT in the registry: ${unimplemented.join(', ')}`);
if (unproven.length) problems.push(`in the vocabulary but NEVER exercised by the battery: ${unproven.join(', ')}`);

// The `section` field is copied into two generated tables but was never checked
// against the document it points at, so a code edited to cite section 15 names a
// heading that does not exist while both tables regenerate and every gate passes.
const specHeadings = new Set([...readFileSync(join(ROOT, 'spec', 'SPEC.md'), 'utf8').matchAll(/^## (\d+)\./gm)].map((m) => m[1]));
if (specHeadings.size < 10) problems.push(`read ${specHeadings.size} SPEC heading(s) - the scan found almost nothing`);
const misaimed = vocab.codes.filter((c) => !specHeadings.has(String(c.section)));
if (misaimed.length) problems.push(`cites a SPEC section the document does not carry: ${misaimed.map((c) => `${c.code} -> ${c.section}`).join(', ')}`);

// A pack's vocabulary carries the same field, and nothing read it: the packs
// under this repo's contract root ship their own `refusals.json`, and a code
// pointed at `not-a-section` passed the whole battery. A pack code names either
// a numbered section of the spec or the literal `profile` (its law is a profile
// page, not the grammar).
const packVocabs = [];
for (const dir of ['public', 'local']) {
  let names = [];
  try { names = readdirSync(join(ROOT, 'packs', dir), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { continue; }
  for (const name of names) {
    const rel = `packs/${dir}/${name}/refusals.json`;
    const file = join(ROOT, 'packs', dir, name, 'refusals.json');
    // A pack with no vocabulary file declares nothing; a vocabulary file that is
    // there and will not parse declares nothing too, but by accident - and the
    // one-line catch that also covered it left the whole pack unjudged.
    let raw;
    try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; problems.push(`${rel}: cannot be read (${e.code ?? e.message}) - its codes go unjudged`); continue; }
    try { packVocabs.push([rel, JSON.parse(raw)]); }
    catch (e) { problems.push(`${rel}: is not JSON (${e.message}) - every code in it goes unjudged`); }
  }
}
if (!packVocabs.length) problems.push('read no pack vocabulary - the packs scan found almost nothing');
for (const [rel, packVocab] of packVocabs) {
  const codes = packVocab.codes || [];
  if (!codes.length) problems.push(`${rel}: declares no codes`);
  for (const c of codes) {
    if (c.section === 'profile') continue;
    if (!specHeadings.has(String(c.section))) problems.push(`${rel}: ${c.code} cites ${JSON.stringify(c.section)}, which is neither a SPEC heading nor \`profile\``);
  }
}

// The SPEC section 7 table must be the vocabulary, verbatim.
const specPath = join(ROOT, 'spec', 'SPEC.md');
const spec = readFileSync(specPath, 'utf8');
const table = renderTable(vocab.codes);
const hasTable = spec.includes(table);

if (!hasTable && !WRITE) problems.push(`the SPEC section 7 table disagrees with spec/refusals.json (run \`node scripts/check-vocabulary.mjs --write\`)`);

if (WRITE) {
  const next = replaceTable(spec, table);
  if (next !== spec) {
    writeFileSync(specPath, next);
    console.log('  SPEC section 7 table regenerated from spec/refusals.json');
  } else {
    console.log('  SPEC section 7 table already current');
  }
}

if (problems.length) {
  console.error('\n  VOCABULARY DRIFT:');
  for (const p of problems) console.error(`    - ${p}`);
  console.error('\n  The spec, the registry, and the battery are one source. Fix the drift, do not silence it.');
  process.exit(1);
}
console.log(`  vocabulary consistent: ${vocabCodes.length} codes, all documented, implemented, and exercised.`);

// ---------------------------------------------------------------------------

/** Render the section 7 table from the vocabulary. */
function renderTable(codes) {
  const rows = codes.map((c) => `| \`${c.code}\` | ${c.severity} | ${c.section} | ${c.detail} |`);
  return ['| Refusal | Severity | Spec | Fires when |', '|---|---|---|---|', ...rows].join('\n');
}

/** Swap the generated table into the spec, between the markers. */
function replaceTable(spec, table) {
  const start = '<!-- BEGIN GENERATED: section 7 refusals -->';
  const end = '<!-- END GENERATED: section 7 refusals -->';
  const block = `${start}\n${table}\n${end}`;
  if (spec.includes(start) && spec.includes(end)) {
    return spec.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  }
  return spec;
}
