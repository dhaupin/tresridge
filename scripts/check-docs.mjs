#!/usr/bin/env node
/**
 * scripts/check-docs.mjs - the published-numbers gate.
 *
 * The refusal matrix keeps the REFUSALS honest. Nothing kept the NUMBERS honest, and
 * so they drifted: the README advertised "61 declaration edges (49 inferred / 12
 * needing declaration)" and the spec "344 edges / 14 residue" while the reference tree
 * actually measured 57 inferred / 16 residue. Families and records were exact, which
 * is exactly how a stale number survives a review - most of the sentence is right.
 *
 * Two things are gated here:
 *
 *   1. THE FIXTURE. `conformance/fixture/` is a committed corpus, so the numbers this
 *      repo publishes can be reproduced by anyone, forever, with one command. Every
 *      figure in the generated block is MEASURED from it on each run.
 *
 *   2. THE PROSE. The block between the BEGIN/END markers in README.md is generated
 *      from that measurement. `--write` regenerates it; the default refuses drift.
 *
 *   3. THE LINKS. README.md is the npm package page, but npm ships only `files` from
 *      package.json - so a relative link to anything outside that set renders as a 404
 *      to every visitor of the registry page, while working perfectly in the checkout.
 *      Three did (`labs/`, `labs/prd-tresridge.md`, `conformance/fixture/`). This cannot
 *      be caught by reading the README, only by comparing it against `files`.
 *
 * The reference deployment (a host's own tree) is deliberately NOT gated: this repo
 * cannot see it, and pinning a number it cannot check is how the drift started. Those
 * figures live in `labs/` as a dated snapshot instead.
 *
 * --write: regenerate the generated blocks. Default: check only (exit 1 on drift).
 */

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTree } from '../src/tres.mjs';
import { graph } from '../src/graph.mjs';
import { lint, validateDeclaration } from '../src/lint.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WRITE = process.argv.includes('--write');
const FIXTURE = join(ROOT, 'conformance', 'fixture');

/** Measure the committed fixture. Every published figure comes from here. */
function measure() {
  const { tree, declaration, residue } = graph(FIXTURE);
  const declPath = join(FIXTURE, 'relations.json');
  const decl = JSON.parse(readFileSync(declPath, 'utf8'));
  const declErrors = validateDeclaration(decl);
  const result = lint(tree, decl);
  return {
    families: tree.families.length,
    records: tree.records.length,
    edgesInferred: declaration.edges.length,
    residueFields: residue.undeclared.length,
    residueOccurrences: residue.undeclared.reduce((n, u) => n + u.count, 0),
    edgesDeclared: decl.edges.length,
    edgesResolved: result.edges,
    violations: result.violations.length,
    warnings: result.warnings.length,
    declErrors: declErrors.length,
  };
}

const m = measure();

/** The generated block, as published. */
const block = [
  '<!-- BEGIN GENERATED: fixture measurement -->',
  '',
  '| the committed fixture | |',
  '|---|---|',
  `| families | ${m.families} |`,
  `| records | ${m.records} |`,
  `| edges inferred | ${m.edgesInferred} |`,
  `| residue fields | ${m.residueFields} |`,
  `| edges declared | ${m.edgesDeclared} |`,
  `| edges resolved | ${m.edgesResolved} |`,
  `| violations | ${m.violations} |`,
  `| warnings | ${m.warnings} |`,
  '',
  '<!-- END GENERATED: fixture measurement -->',
].join('\n');

// The fixture declaration must itself be clean: a published number measured over a
// dirty tree would be honest about the wrong thing.
const problems = [];
if (m.declErrors) problems.push(`the fixture declaration does not validate (${m.declErrors} shape error(s))`);
if (m.violations) problems.push(`the fixture tree does not lint clean (${m.violations} violation(s))`);
if (m.warnings) problems.push(`the fixture tree does not lint clean (${m.warnings} warning(s))`);

/** Swap a generated block into a file, between its named markers. */
function replaceBetween(text, name, next) {
  const start = `<!-- BEGIN GENERATED: ${name} -->`;
  const end = `<!-- END GENERATED: ${name} -->`;
  if (!text.includes(start) || !text.includes(end)) return null;
  return text.replace(new RegExp(`${start}[\\s\\S]*?${end}`), next);
}

/** Swap the fixture-measurement block into a file. */
function replaceBlock(text, next) {
  return replaceBetween(text, 'fixture measurement', next);
}

const targets = ['README.md'];
for (const rel of targets) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) { problems.push(`${rel} is missing`); continue; }
  const text = readFileSync(path, 'utf8');
  const next = replaceBlock(text, block);
  if (next === null) {
    problems.push(`${rel} has no BEGIN/END GENERATED: fixture measurement block`);
    continue;
  }
  if (next === text) continue;
  if (WRITE) { writeFileSync(path, next); console.log(`  ${rel}: generated block rewritten`); }
  else problems.push(`${rel} publishes numbers that disagree with the fixture (run \`node scripts/check-docs.mjs --write\`)`);
}

// docs/refusals.md publishes the codes too. The spec's own table is generated from
// spec/refusals.json, and a hand-kept second copy is the drift this repo already
// paid for once, so this page is generated from the same file.
{
  const rel = 'docs/refusals.md';
  const path = join(ROOT, rel);
  if (!existsSync(path)) problems.push(`${rel} is missing`);
  else {
    const vocab = JSON.parse(readFileSync(join(ROOT, 'spec', 'refusals.json'), 'utf8'));
    const rows = vocab.codes.map((c) => `| \`${c.code}\` | ${c.severity} | ${c.section} | ${c.detail} |`);
    const next = [
      '<!-- BEGIN GENERATED: refusal vocabulary -->',
      '',
      `| Code | Severity | Spec | Fires when |`,
      '|---|---|---|---|',
      ...rows,
      '',
      '<!-- END GENERATED: refusal vocabulary -->',
    ].join('\n');
    const text = readFileSync(path, 'utf8');
    const swapped = replaceBetween(text, 'refusal vocabulary', next);
    if (swapped === null) problems.push(`${rel} has no BEGIN/END GENERATED: refusal vocabulary block`);
    else if (swapped === text) { /* current */ }
    else if (WRITE) { writeFileSync(path, swapped); console.log(`  ${rel}: refusal vocabulary rewritten`); }
    else problems.push(`${rel} publishes a vocabulary that disagrees with spec/refusals.json (run \`node scripts/check-docs.mjs --write\`)`);

    // The frontmatter counts the codes in words, and a word is a copy: the table
    // regenerates from the registry, the sentence does not. Sixteen codes under a
    // description that says "Fifteen" is the same drift the table had.
    const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const desc = /^description:\s*"([^"]*)"/m.exec(readFileSync(path, 'utf8'));
    const said = desc && WORDS.find((w) => new RegExp(`\\b${w}\\b`, 'i').test(desc[1]));
    const want = WORDS[vocab.codes.length] ?? String(vocab.codes.length);
    if (!said) problems.push(`${rel} frontmatter description counts no number of codes; it must say "${want}"`);
    else if (said.toLowerCase() !== want) problems.push(`${rel} frontmatter description says "${said}" and spec/refusals.json carries ${vocab.codes.length}`);
  }
}

// A docs table that names refusals is a second copy of the vocabulary. docs/recipes.md
// carries one ("The four refusals you meet first"), and an invented code there sent a
// reader looking for a refusal this tool cannot emit while every gate stayed green:
// the generated page in docs/refusals.md was checked, the hand-kept table beside it
// was not. Every table whose first column is "Refusal" or "Code" is checked against
// spec/refusals.json, and a heading above it that counts the rows in words must agree
// with the rows.
{
  const vocab = JSON.parse(readFileSync(join(ROOT, 'spec', 'refusals.json'), 'utf8'));
  const codes = new Set(vocab.codes.map((c) => c.code));
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  for (const name of readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).sort()) {
    const rel = `docs/${name}`;
    const lines = readFileSync(join(ROOT, rel), 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!/^\|\s*(Refusal|Code)\s*\|/.test(lines[i])) continue;
      const rows = [];
      for (let j = i + 2; j < lines.length && lines[j].startsWith('|'); j++) rows.push(lines[j]);
      const named = rows.map((r) => /^\|\s*`([a-z][a-z-]+)`/.exec(r)?.[1]).filter(Boolean);
      for (const code of named) {
        if (!codes.has(code)) problems.push(`${rel} names \`${code}\` in a refusal table, and spec/refusals.json does not carry it`);
      }
      for (let k = i - 1; k >= 0 && k >= i - 5; k--) {
        const m = /^#+\s+(.*refusal.*)$/i.exec(lines[k]);
        if (!m) continue;
        const said = WORDS.find((w) => new RegExp(`\\b${w}\\b`, 'i').test(m[1]));
        const want = WORDS[rows.length] ?? String(rows.length);
        if (said && said.toLowerCase() !== want) {
          problems.push(`${rel} heading says "${said}" and its table has ${rows.length} row(s): "${m[1].trim()}"`);
        }
        break;
      }
    }
  }
}

// A fenced JSON snippet in the docs is a shape claim about `--json` output, and
// nothing read them: docs/cli.md's refusal example could name `{"cod": ..., "hnts": []}`
// - keys this build never emits - and the whole battery stayed green, because the
// snippet was prose to every gate. A snippet that publishes the refusal object is
// compared with a refusal this build actually prints: same keys at the same depths,
// same `code`, and the exit code the run returned.
{
  const flat = (o, at = '', out = []) => {
    out.push(at || '.');
    if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) flat(o[k], at ? `${at}.${k}` : k, out);
    return out;
  };
  const real = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(ROOT, 'no-such-tree'), '--json'], { cwd: ROOT, encoding: 'utf8' });
  let actual = null;
  try { actual = JSON.parse(real.stdout); } catch (err) {
    problems.push(`a missing tree with --json printed no object to compare the docs against (${err.message})`);
  }
  let seen = 0;
  if (actual) {
    const want = flat(actual).sort().join(', ');
    for (const name of readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).sort()) {
      const rel = `docs/${name}`;
      for (const [, body] of readFileSync(join(ROOT, rel), 'utf8').matchAll(/```json\n(\{[^\n]*"ok":\s*false[^\n]*\})\n```/g)) {
        let said;
        try { said = JSON.parse(body); } catch { problems.push(`${rel} publishes a refusal example that is not JSON: ${body.slice(0, 80)}`); continue; }
        const got = flat(said).sort().join(', ');
        if (got !== want) problems.push(`${rel} publishes a refusal shape {${got}} and this build prints {${want}}`);
        if (said.exit !== real.status) problems.push(`${rel} publishes exit ${said.exit} for \`${said.error?.code}\` and this build returns ${real.status}`);
        if (said.error?.code !== actual.error?.code) problems.push(`${rel} publishes \`${said.error?.code}\` as the refusal a missing tree earns, and this build returns \`${actual.error?.code}\``);
        seen++;
      }
    }
    if (!seen) problems.push('no docs page publishes the refusal object a --json call prints, and docs/cli.md is where the contract lives');
  }
}

// README.md is the registry page. npm publishes only `files`, so a relative link to
// anything else is a 404 for every visitor while working in the checkout. Compared
// against `files` rather than a hand list, because a hand list is what drifts.
{
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const shipped = new Set(pkg.files || []);
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  for (const [, target] of readme.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    if (/^(https?:|#|mailto:)/.test(target)) continue;
    const top = target.split('#')[0].replace(/^\.\//, '').split('/')[0];
    if (top && !shipped.has(top)) {
      problems.push(`README.md links \`${target}\`, which \`files\` does not ship - a 404 on npmjs.com (use an absolute GitHub URL)`);
    }
  }
}


if (problems.length) {
  console.error('\n  DOCS DRIFT:');
  for (const p of problems) console.error(`    - ${p}`);
  console.error('\n  Published numbers are measured, never remembered; published links must ship.');
  process.exit(1);
}

console.log(`  docs consistent: fixture measures ${m.families} families, ${m.records} records, ${m.edgesInferred} edges inferred, ${m.residueFields} residue; published block matches.`);
