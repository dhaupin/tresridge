#!/usr/bin/env node
/**
 * scripts/mutation-sweep.mjs - prove every refusal is COVERED, not just implemented.
 *
 * `check-vocabulary.mjs` proves each code has a rule and a battery row. That is a
 * claim about the registry, not about the tests: a code can fire in a fixture and
 * still have no test that would notice if the code stopped firing, because the
 * assertion reads something beside it (an exit code that another finding supplies,
 * a count, a verdict line). The repo's own doctrine is the method here - "mutation-
 * test every guard: revert the fix, watch the suite fail, restore it. A check that
 * cannot fail is not a check."
 *
 * So: copy the tree, silence ONE code, run the battery over the copy, and require
 * the battery to fail. A code the battery does not miss is a code nothing really
 * tests.
 *
 * The mutation lives in the copy only. Two emission points carry every code:
 *
 *   - `src/rules.mjs` findings and `src/lint.mjs`'s declaration-scope strings, for
 *     the fourteen tree and declaration codes;
 *   - `fail()` in `bin/cli.mjs`, for the root refusals the tree guard raises before
 *     any record is read.
 *
 * Anchors are asserted, never assumed: if a patched site stops carrying the text
 * this sweep rewrites, the sweep refuses (exit 2) instead of mutating nothing and
 * reporting a green board.
 *
 * Usage: node scripts/mutation-sweep.mjs [--only <code>] [--keep] [--json]
 *
 * Exit: 0 every code silenced by the battery, 1 a code went unnoticed, 2 the sweep
 * could not run (the copy does not reproduce the tree, or an anchor moved).
 */

import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const keep = argv.includes('--keep');
const asJson = argv.includes('--json');

const die = (message) => {
  console.error(`mutation-sweep: ${message}`);
  process.exit(2);
};

const vocabulary = JSON.parse(readFileSync(join(ROOT, 'spec', 'refusals.json'), 'utf8')).codes.map((c) => c.code);
if (only && !vocabulary.includes(only)) die(`${only} is not a code in spec/refusals.json (have: ${vocabulary.join(', ')})`);
const codes = only ? [only] : vocabulary;

// Generated and installed trees are not part of the measurement: a copy that
// carries them is slower to make and identical to lint.
// `.git` travels: `test/status.mjs` asks git whether the generated status file is
// ignored, and a copy without one fails that step before any mutation runs.
const SKIP = new Set(['node_modules', '_site', '.jekyll-cache', 'vendor', '.bundle', 'dist', 'pagefind']);
const copy = mkdtempSync(join(tmpdir(), 'tresridge-mutation-'));
const sweep = () => {
  try {
    cpSync(ROOT, copy, {
      recursive: true,
      filter: (src) => !SKIP.has(basename(src)) && !/\.tgz$/.test(src) && !/^pagefind/.test(basename(src)),
    });

    const patch = (file, from, to) => {
      const path = join(copy, file);
      const text = readFileSync(path, 'utf8');
      if (!text.includes(from)) die(`${file} no longer carries the anchor this sweep rewrites - a green board would mean nothing, so the sweep refuses: ${JSON.stringify(from.slice(0, 60))}`);
      writeFileSync(path, text.replace(from, to));
    };

    // The library path. Both forms are filtered: a tree finding carries `code`, and
    // a declaration-scope refusal is the string `${code}: ${detail}` (SPEC section 8
    // keeps the two vocabularies apart, so the sweep does too).
    patch('src/lint.mjs',
      'export function lint(tree, decl, opts = {}) {\n  return runRules(tree, decl, opts);\n}',
      'export function lint(tree, decl, opts = {}) {\n'
      + '  const out = runRules(tree, decl, opts);\n'
      + '  const silenced = process.env.MUTATE_SILENCE;\n'
      + '  if (!silenced) return out;\n'
      + '  const keepOne = (f) => f.code !== silenced;\n'
      + '  return { ...out, violations: out.violations.filter(keepOne), warnings: out.warnings.filter(keepOne) };\n'
      + '}');
    patch('src/lint.mjs',
      'for (const f of rule.run(ctx) || []) out.push(`${f.code}: ${f.detail}`);\n  }\n  return out;\n}',
      'for (const f of rule.run(ctx) || []) out.push(`${f.code}: ${f.detail}`);\n  }\n'
      + '  const silenced = process.env.MUTATE_SILENCE;\n'
      + '  return silenced ? out.filter((s) => !s.startsWith(`${silenced}: `)) : out;\n}');

    // The root refusals: the tree guard raises them before a record is read, so
    // they never reach the registry. Removing one leaves the caller to continue.
    patch('bin/cli.mjs',
      'function fail(code, detail, { exitCode = 2, hints = [] } = {}) {',
      'function fail(code, detail, { exitCode = 2, hints = [] } = {}) {\n  if (process.env.MUTATE_SILENCE === code) return;');

    const runBattery = (silenced) => {
      const out = spawnSync(process.execPath, ['test/battery.mjs'], {
        cwd: copy,
        encoding: 'utf8',
        env: silenced ? { ...process.env, MUTATE_SILENCE: silenced } : process.env,
      });
      return { status: out.status, text: `${out.stdout || ''}${out.stderr || ''}` };
    };

    // The control: an unmutated copy must be clean, or every red below is the copy's
    // fault and not a mutation the tests caught.
    const control = runBattery(null);
    if (control.status !== 0) {
      die(`the copy does not reproduce the tree: the battery fails over an unmutated copy\n${control.text.split('\n').slice(-20).join('\n')}`);
    }

    const rows = [];
    for (const code of codes) {
      const started = Date.now();
      const run = runBattery(code);
      const steps = [...run.text.matchAll(/\[(\d+)\/(\d+)\] (.+)/g)].map((m) => m[3].trim());
      const failing = [...run.text.matchAll(/^\s*(?:✖|not ok|FAIL)\b.*$/gm)].map((m) => m[0].trim());
      rows.push({
        code,
        covered: run.status !== 0,
        status: run.status,
        step: steps.length ? steps[steps.length - 1] : null,
        first: failing.length ? failing[0].slice(0, 160) : (run.text.split('\n').reverse().find((l) => l.trim()) || '').slice(0, 160),
        ms: Date.now() - started,
      });
      if (!asJson) console.log(`  ${code.padEnd(22)} ${run.status !== 0 ? `noticed - ${rows.at(-1).step ?? 'the battery'}` : 'NOT COVERED - the battery stayed green'}`);
    }

    const missed = rows.filter((r) => !r.covered);
    if (asJson) {
      console.log(JSON.stringify({ schemaVersion: 1, codes: rows, missed: missed.map((r) => r.code) }, null, 2));
    } else {
      console.log('');
      if (missed.length) {
        console.log(`mutation-sweep: FAIL (${missed.length} code(s) silenced and the battery stayed green: ${missed.map((r) => r.code).join(', ')})`);
        for (const r of missed) console.log(`  ${r.code}: ${r.first}`);
      } else {
        console.log(`mutation-sweep: PASS (${rows.length} code(s), each silenced and noticed by the battery)`);
      }
    }
    process.exitCode = missed.length ? 1 : 0;
  } finally {
    if (keep) console.log(`mutation-sweep: kept the copy at ${copy}`);
    else rmSync(copy, { recursive: true, force: true });
  }
};

sweep();
