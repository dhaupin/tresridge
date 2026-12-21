// The conformance cases as a gate. Every directory under conformance/cases is a
// tree, a declaration, and the verdict SPEC section 7 requires. The README says
// the reference implementation runs them; this is that run.
//
// A verdict has three shapes, and a case names the one it means:
//   violations[]   record-scope refusals (the CLI's `violations`)
//   warnings[]     record-scope warnings (the CLI's `warnings`)
//   declaration[]  declaration-scope refusals - a defect in relations.json
//                  itself, which the CLI reports under `declarationErrors`
//   exit           optional; 2 when the run refuses to lint at all (a root that
//                  is not a tree root, a tree with no records)
// A case that says nothing about a shape asserts it is empty, so drift in
// either direction fails.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CASES = join(ROOT, 'conformance', 'cases');
const VOCAB = new Set(JSON.parse(readFileSync(join(ROOT, 'spec', 'refusals.json'), 'utf8')).codes.map((c) => c.code));

const uniqueSorted = (list) => [...new Set(list)].sort();
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// A declaration defect is reported as `code: prose` when it names a vocabulary
// code, and as bare prose when it is a shape defect with no code of its own.
const codeOf = (line) => {
  const m = /^([a-z][a-z0-9-]*): /.exec(line);
  return m && VOCAB.has(m[1]) ? m[1] : null;
};

let pass = 0;
const fails = [];
for (const name of readdirSync(CASES).sort()) {
  const dir = join(CASES, name);
  if (!statSync(dir).isDirectory()) continue;
  const expectedPath = join(dir, 'expected.json');
  if (!existsSync(expectedPath)) { fails.push(`${name}: no expected.json`); continue; }
  const expected = JSON.parse(readFileSync(expectedPath, 'utf8'));

  const r = spawnSync(process.execPath, [join(ROOT, 'bin', 'cli.mjs'), 'lint', dir, '--json'], { encoding: 'utf8' });
  let got;
  try { got = JSON.parse(r.stdout); } catch { fails.push(`${name}: stdout is not JSON\n${r.stdout}${r.stderr}`); continue; }

  const want = {
    violations: uniqueSorted(expected.violations ?? []),
    warnings: uniqueSorted(expected.warnings ?? []),
    declaration: uniqueSorted(expected.declaration ?? []),
    exit: expected.exit ?? ((expected.violations ?? []).length || (expected.declaration ?? []).length ? 1 : 0),
  };
  // Exit 2 is the refusal shape: the run stopped, and the code is on `error`.
  // Exit 1 is a verdict: findings about records, or defects in the declaration.
  const refusal = r.status === 2 && typeof got.error?.code === 'string';
  const actual = {
    violations: uniqueSorted(refusal ? (want.exit === 2 ? [got.error.code] : []) : (got.violations ?? []).map((f) => f.code)),
    warnings: uniqueSorted(refusal ? [] : (got.warnings ?? []).map((f) => f.code)),
    declaration: uniqueSorted(refusal ? [] : (got.declarationErrors ?? []).map(codeOf).filter(Boolean)),
    exit: r.status,
  };

  const bad = [];
  for (const k of ['violations', 'warnings', 'declaration']) {
    if (!same(actual[k], want[k])) bad.push(`${k} ${JSON.stringify(actual[k])} != expected ${JSON.stringify(want[k])}`);
  }
  if (actual.exit !== want.exit) bad.push(`exit ${actual.exit} != expected ${want.exit}`);
  if (bad.length) fails.push(`${name}: ${bad.join('; ')}`);
  else pass += 1;
}

console.log(`conformance: ${pass} case(s) agree, ${fails.length} disagree`);
for (const f of fails) console.log(`  FAIL ${f}`);
process.exit(fails.length ? 1 : 0);
