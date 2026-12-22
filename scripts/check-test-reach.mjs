#!/usr/bin/env node
/**
 * scripts/check-test-reach.mjs - a suite nothing runs is a check that does not judge.
 *
 * `test/hardening.mjs` (38 checks) and `test/cycle-memo.mjs` (8) sat in this repo with
 * no lane running either: not the battery, not a package script, not a workflow. Both
 * pass, so nothing was red; they simply never executed, and the hardening suite is the
 * one that guards the silent-pass class this tool exists to refuse.
 *
 * coreforge's TEST REACH gate cannot see them: it reads `*.test.*` and `test_*.py`,
 * and this repo names its suites `test/<name>.mjs`. The reach rule here is the repo's
 * own naming, checked the same conservative way - a suite is reached when
 * `test/battery.mjs` or a package.json script names it, and a file that is deliberately
 * not a suite says so in its own header (`test-reach: allow`).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALLOW = /test-reach:\s*allow/;

const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts || {};
const runners = [
  ...Object.entries(scripts).map(([name, body]) => `${name} ${body}`),
  readFileSync(join(ROOT, 'test', 'battery.mjs'), 'utf8'),
].join('\n');

const suites = readdirSync(join(ROOT, 'test'))
  .filter((f) => /\.(mjs|cjs)$/.test(f))
  .sort();

const problems = [];
for (const file of suites) {
  const source = readFileSync(join(ROOT, 'test', file), 'utf8');
  if (ALLOW.test(source)) continue;
  if (!runners.includes(file)) problems.push(`test/${file} is a suite no runner reaches - add it to test/battery.mjs or a package.json script, or declare \`test-reach: allow\` in its header`);
}

if (problems.length) {
  console.error('TEST REACH: FAIL');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`TEST REACH: PASS (${suites.length} suite(s) under test/, every one reached by the battery or a script)`);
