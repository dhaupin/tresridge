// The contract-hardening battery: the defect classes found by auditing a real
// consumer (synmergia) against this tool, not by reading the tests.
//
// Each case below was a CLEAN EXIT, a crash, or a lie about the machine contract
// over input the tool is supposed to judge. They are grouped by cause:
//
//   1. SCALE   - a chain of records overflowed the stack, and the slow path was
//                superlinear before it broke. A lint that dies at 4k records is
//                not a lint a host can put in CI.
//   2. READER  - the built-in reader and the reader seam reached OPPOSITE verdicts
//                on the same bytes, because a non-string id was invisible to one
//                and refused by the other.
//   3. VIRTUAL - an unmapped `<stem>` in a virtual pattern was treated as
//                satisfied, so a whole class of edge silently passed.
//   4. MACHINE - `--json` printed nothing on any failure, so a host parsing the
//                machine output got a parse error instead of the refusal code.
//   5. DEFAULTS - `graph` promised to write a draft and did not; `lint-packs`
//                resolved its default against the cwd instead of the package.
//
// Nothing here is mocked. Every case materializes real bytes and runs the real
// CLI, because the exit code IS the contract (SPEC section 8).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'bin', 'cli.mjs');

const fails = [];
let checks = 0;
const dirs = [];

function cli(args, cwd = ROOT) {
  try {
    const out = execFileSync(process.execPath, [CLI, ...args], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { code: 0, out, err: '' };
  } catch (e) {
    return { code: e.status, out: e.stdout || '', err: e.stderr || '' };
  }
}

function make(files) {
  const dir = mkdtempSync(join(tmpdir(), 'tresridge-hard-'));
  dirs.push(dir);
  for (const [rel, body] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body);
  }
  return dir;
}

function check(label, cond, detail = '') {
  checks++;
  if (cond) return;
  fails.push(`${label}${detail ? `  <- ${detail}` : ''}`);
  console.log(`  FAIL  ${label}${detail ? `  <- ${detail}` : ''}`);
}

function expectCode(label, r, want) {
  check(label, r.code === want, `exit ${r.code}, want ${want}${r.err ? ` | ${r.err.trim().split('\n')[0]}` : ''}`);
}

/** One family, one ref edge that can chain, N records forming a single cycle. */
function chainDir(n, { cycle = true } = {}) {
  const files = {
    'relations.json': JSON.stringify({
      schemaVersion: 1,
      families: [{ key: 'things' }],
      edges: [{ family: 'things', field: 'next_id', kind: 'ref', target: 'things', required: true }],
    }),
  };
  for (let i = 0; i < n; i++) {
    const next = i + 1 < n ? i + 1 : (cycle ? 0 : null);
    files[`things/t_${i}.tres`] = next === null
      ? `id = "t_${i}"\n`
      : `id = "t_${i}"\nnext_id = "t_${next}"\n`;
  }
  return make(files);
}

try {
  // -------------------------------------------------------------------------
  // 1. SCALE
  // -------------------------------------------------------------------------
  console.log('\n[1/5] scale: a long chain must be judged, not crash');

  {
    // The walk recursed once per hop with a cycle-guard as its only bound, so a
    // chain of 4000 overflowed the stack and the CLI printed a bare RangeError.
    // Exit 2 also LIES here: the spec reserves 2 for "you did not give me a tree",
    // and the tree was fine. A host reading only the exit status draws the wrong
    // conclusion, which is worse than a crash.
    const big = chainDir(5000);
    const r = cli(['lint', big]);
    check('a 5000-record cycle is judged, not a stack overflow', !/Maximum call stack/.test(r.err), r.err.trim().slice(0, 120));
    expectCode('a 5000-record cycle exits 1 (a real finding, not a usage error)', r, 1);
    check('the 5000-record cycle is still reported', /FAIL\s+cycle/.test(r.out), r.out.trim().split('\n').slice(0, 3).join(' | '));
  }

  {
    // A long ACYCLIC chain is legal data and must be clean. It also crashed.
    const big = chainDir(5000, { cycle: false });
    const r = cli(['lint', big]);
    check('a 5000-record acyclic chain does not crash', !/Maximum call stack/.test(r.err), r.err.trim().slice(0, 120));
    expectCode('a 5000-record acyclic chain is clean', r, 0);
  }

  {
    // The superlinear path: 1000 hops took ~6s, 2000 took ~45s, 3000 took ~166s.
    // A host with a chained tree watches CI go from 150ms to minutes with no
    // warning. A generous ceiling catches the regression without timing-flaking:
    // the fixed version is linear and finishes this in well under a second.
    const mid = chainDir(2000);
    const t0 = Date.now();
    const r = cli(['lint', mid]);
    const ms = Date.now() - t0;
    expectCode('a 2000-record cycle exits 1', r, 1);
    check('a 2000-record cycle is judged in linear time', ms < 15000, `${ms}ms (was ~45s)`);
  }

  // -------------------------------------------------------------------------
  // 2. READER parity
  // -------------------------------------------------------------------------
  console.log('\n[2/5] reader parity: a non-string id must not pass one path and fail the other');

  {
    // A Godot `@export var id: int` writes `id = 42` UNQUOTED. The built-in reader
    // matched only `id = "..."`, so the id line was invisible and the record was
    // silently keyed by its filename stem instead. The record's declared id then
    // matched nothing - and the tree exited 0. The reader seam, given the same
    // value as a number, refuses it. Two paths, opposite verdicts, same bytes.
    const decl = JSON.stringify({
      schemaVersion: 1,
      families: [{ key: 'zones' }],
      edges: [],
    });
    const d = make({
      'relations.json': decl,
      'zones/zn_widget.tres': 'id = 42\n',
    });
    const r = cli(['lint', d]);
    check('an unquoted (non-string) id is refused, not silently replaced by the stem',
      r.code === 1 && /id/i.test(r.out), `exit ${r.code}: ${r.out.trim().split('\n').slice(0, 2).join(' | ')}`);
  }

  {
    // The consequence of the silent pass: a real duplicate hid behind it. `42.tres`
    // declaring `id = "42"` and `zn_a.tres` declaring `id = 42` name one id if the
    // number is read, and two if it is not.
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 1, families: [{ key: 'zones' }], edges: [] }),
      'zones/42.tres': 'id = "42"\n',
      'zones/zn_a.tres': 'id = 42\n',
    });
    const r = cli(['lint', d]);
    check('a duplicate hidden behind an unquoted id does not pass clean', r.code !== 0, `exit ${r.code}`);
  }

  {
    // A quoted id must keep working exactly as before (no regression from the fix).
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 1, families: [{ key: 'zones' }], edges: [] }),
      'zones/zn_a.tres': 'id = "zn_a"\n',
    });
    expectCode('a normal quoted id is still clean', cli(['lint', d]), 0);
  }

  {
    // An id-less record is LEGAL (SPEC section 2: keyed by path, not stem). The fix
    // must not start refusing these - synmergia's four `roots/*/environment.tres`
    // depend on it.
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 1, families: [{ key: 'roots' }], edges: [] }),
      'roots/a/environment.tres': 'ambient = "dusk"\n',
      'roots/b/environment.tres': 'ambient = "dawn"\n',
    });
    expectCode('id-less records keyed by path stay legal', cli(['lint', d]), 0);
  }

  {
    // A UTF-8 BOM is an encoding artefact, not a defect: CRLF was already tolerated
    // while a BOM made the first line unreadable, so the id line vanished and the
    // record was reported `unparseable-record` over bytes that parse fine.
    const decl = JSON.stringify({
      schemaVersion: 1,
      families: [{ key: 'zones' }],
      edges: [{ family: 'zones', field: 'parent_id', target: 'zones', kind: 'ref' }],
    });
    const d = make({
      'relations.json': decl,
      'zones/zn_a.tres': '\uFEFFid = "zn_a"\n',
    });
    expectCode('a BOM before the id line is encoding, not a defect', cli(['lint', d]), 0);
    // ...and stripping it must not stop the judgment: a BOM'd record with a real
    // dangling ref still refuses, and the refusal names the record.
    const bad = make({
      'relations.json': decl,
      'zones/zn_a.tres': '\uFEFFid = "zn_a"\nparent_id = "zn_gone"\n',
    });
    const r = cli(['lint', bad]);
    expectCode('a BOM does not excuse a dangling ref', r, 1);
    check('the BOM\'d refusal names the record and the code',
      /dangling-ref/.test(r.out) && /zn_a\.tres/.test(r.out), r.out.trim().split('\n').slice(0, 2).join(' | '));
  }

  {
    // The JSON reader had the same hole from the other side: JSON.parse rejects a
    // BOM, so a BOM'd record came back `unparseable` while its bytes were valid.
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 1, families: [{ key: 'zones' }], edges: [] }),
      'zones/zn_a.json': '\uFEFF{"id":"zn_a"}',
    });
    expectCode('a BOM\'d JSON record is read, not refused', cli(['lint', d, '--reader', 'json']), 0);
  }

  // -------------------------------------------------------------------------
  // 3. VIRTUAL
  // -------------------------------------------------------------------------
  console.log('\n[3/5] virtual: an unmapped stem is a declaration defect, not a free pass');

  {
    // `stemsResolve` returned true when a stem had no `virtualFamilies` entry:
    // "no family mapping declared: nothing to check". So an empty map satisfied
    // every stem, and a value naming nothing at all passed clean. The spec refuses
    // a missing `pattern` for exactly this reason - "without one, `virtual` would
    // be a silent skip, which is the exact thing this spec exists to end". An
    // unmapped stem is the same silent skip by another route.
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'books' }],
        virtualFamilies: {},
        edges: [{ family: 'books', field: 'item_id', target: 'virtual', kind: 'virtual', pattern: 'book_<skills>_<tier>' }],
      }),
      'books/book_ghost_epic.tres': 'id = "book_ghost_epic"\nitem_id = "book_nobody_epic"\n',
    });
    const r = cli(['lint', d]);
    expectCode('a virtual edge whose stems are unmapped is refused', r, 1);
    check('the refusal names the declaration, not the record',
      /DECL/.test(r.err + r.out), (r.err || r.out).trim().split('\n')[0]);
  }

  {
    // The control: with the stem mapped, the same shape is a real check and a
    // resolving value must pass. The fix must not refuse working declarations.
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'books' }, { key: 'skills' }],
        virtualFamilies: { skills: 'skills' },
        edges: [{ family: 'books', field: 'item_id', target: 'virtual', kind: 'virtual', pattern: 'book_<skills>_<tier>' }],
      }),
      'skills/akkan_rune_chain.tres': 'id = "akkan_rune_chain"\n',
      'books/book_akkan_epic.tres': 'id = "book_akkan_epic"\nitem_id = "book_akkan_rune_chain_epic"\n',
    });
    expectCode('a mapped virtual edge that resolves is clean', cli(['lint', d]), 0);
  }

  {
    // And a mapped stem whose value names no id is still a dangling ref.
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'books' }, { key: 'skills' }],
        virtualFamilies: { skills: 'skills' },
        edges: [{ family: 'books', field: 'item_id', target: 'virtual', kind: 'virtual', pattern: 'book_<skills>_<tier>' }],
      }),
      'skills/akkan_rune_chain.tres': 'id = "akkan_rune_chain"\n',
      'books/book_x.tres': 'id = "book_x"\nitem_id = "book_nobody_epic"\n',
    });
    expectCode('a mapped virtual edge naming no id is a dangling ref', cli(['lint', d]), 1);
  }

  // -------------------------------------------------------------------------
  // 4. MACHINE output on failure
  // -------------------------------------------------------------------------
  console.log('\n[4/5] --json: a failing run must still be machine-readable');

  {
    // A host doing `JSON.parse(stdout)` on failure got a parse error, because
    // --json printed NOTHING and the message went to stderr. Only success paths
    // were machine-readable, which is backwards for a CI gate.
    const r = cli(['lint', join(tmpdir(), 'tresridge-does-not-exist'), '--json']);
    expectCode('a missing tree with --json still exits 2', r, 2);
    let parsed = null;
    try { parsed = JSON.parse(r.out); } catch { /* stays null */ }
    check('a missing tree with --json still emits valid JSON', parsed !== null, `stdout was ${JSON.stringify(r.out.slice(0, 60))}`);
    check('the JSON carries the refusal code', parsed && /tree-not-found|not-found/.test(JSON.stringify(parsed)), JSON.stringify(parsed));
  }

  {
    // A root refusal already carried a code in text mode; --json must carry it too.
    const d = make({ 'stray.tres': 'id = "stray"\n' });
    const r = cli(['lint', d, '--json']);
    expectCode('a bad root with --json exits 2', r, 2);
    let parsed = null;
    try { parsed = JSON.parse(r.out); } catch { /* stays null */ }
    check('a bad root with --json emits valid JSON', parsed !== null, `stdout was ${JSON.stringify(r.out.slice(0, 60))}`);
    check('the JSON names not-a-tree-root', parsed && /not-a-tree-root/.test(JSON.stringify(parsed)), JSON.stringify(parsed));
  }

  {
    // A declaration defect is exit 1 (SPEC section 8: "parses but does not
    // validate is exit 1, not 2"). --json must report it as data.
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 2, families: [{ key: 'zones' }], edges: [] }),
      'zones/zn_a.tres': 'id = "zn_a"\n',
    });
    const r = cli(['lint', d, '--json']);
    expectCode('a declaration defect with --json exits 1', r, 1);
    let parsed = null;
    try { parsed = JSON.parse(r.out); } catch { /* stays null */ }
    check('a declaration defect with --json emits valid JSON', parsed !== null, `stdout was ${JSON.stringify(r.out.slice(0, 60))}`);
    check('the JSON carries the declaration finding', parsed && /schemaVersion/.test(JSON.stringify(parsed)), JSON.stringify(parsed));
  }

  {
    // Success paths must not regress.
    const d = make({
      'relations.json': JSON.stringify({ schemaVersion: 1, families: [{ key: 'zones' }], edges: [] }),
      'zones/zn_a.tres': 'id = "zn_a"\n',
    });
    const r = cli(['lint', d, '--json']);
    expectCode('a clean tree with --json exits 0', r, 0);
    let parsed = null;
    try { parsed = JSON.parse(r.out); } catch { /* stays null */ }
    check('a clean tree with --json is still valid JSON', parsed !== null && parsed.violations?.length === 0, r.out.slice(0, 80));
  }

  // -------------------------------------------------------------------------
  // 5. DEFAULTS
  // -------------------------------------------------------------------------
  console.log('\n[5/5] defaults: the documented default must be the one that works');

  {
    // SPEC line 150 says "`graph` writes one" and the CLI help says "(writes a
    // draft)". Without --out it wrote nothing: 96 bytes of summary on stdout and
    // no file. A user runs `tresridge graph tree`, sees success, finds no draft.
    const d = make({
      'zones/zn_a.tres': 'id = "zn_a"\nzone_id = "zn_b"\n',
      'zones/zn_b.tres': 'id = "zn_b"\n',
    });
    const r = cli(['graph', d]);
    expectCode('graph without --out exits 0', r, 0);
    check('graph without --out writes <tree>/relations.json', existsSync(join(d, 'relations.json')),
      'no draft was written');
    // ...and the draft it wrote must be lintable, or the on-ramp hands over a file
    // the next command refuses.
    if (existsSync(join(d, 'relations.json'))) {
      expectCode('the draft graph wrote lints clean', cli(['lint', d]), 0);
    }
  }

  {
    // --out must keep working, and must not be shadowed by the new default.
    const d = make({
      'zones/zn_a.tres': 'id = "zn_a"\n',
    });
    const target = join(d, 'custom.json');
    const r = cli(['graph', d, '--out', target]);
    expectCode('graph --out still exits 0', r, 0);
    check('graph --out writes the named file', existsSync(target), 'named target missing');
    check('graph --out does not also write the default', !existsSync(join(d, 'relations.json')),
      'both files were written');
  }

  {
    // `lint-packs` resolved `packs/public` against the cwd, so it only worked from
    // the repo root. Run it from an unrelated directory: the default must still
    // find the packs that SHIP with the package.
    const elsewhere = mkdtempSync(join(tmpdir(), 'tresridge-cwd-'));
    dirs.push(elsewhere);
    const r = cli(['lint-packs'], elsewhere);
    expectCode('lint-packs works from an unrelated cwd', r, 0);
    check('lint-packs found the shipped packs from an unrelated cwd',
      /1 pack\(s\) checked/.test(r.out), (r.out || r.err).trim().split('\n')[0]);
  }
  // -------------------------------------------------------------------------
  // 6. ROOT-SCAN - a gate that reads the shipped tree swallowed its own parser
  // -------------------------------------------------------------------------
  {
    // The pack vocabulary scan loaded each `refusals.json` inside `try { ... }
    // catch { /* declares nothing *\/ }`. A pack whose vocabulary was there and
    // malformed left every code in it unjudged, and the only thing that noticed
    // was a floor on how many vocabularies were read - which a second pack
    // satisfied. Judged on a copy of the real tree with a second pack planted.
    const copy = mkdtempSync(join(tmpdir(), 'tresridge-scan-'));
    dirs.push(copy);
    cpSync(ROOT, copy, {
      recursive: true,
      filter: (src) => !/[\\/](node_modules|\.git|_site)([\\/]|$)/.test(src),
    });
    const planted = join(copy, 'packs', 'public', 'probe-pack');
    mkdirSync(planted, { recursive: true });
    writeFileSync(join(planted, 'refusals.json'), '{ "codes": [ ');
    let r;
    try {
      const out = execFileSync(process.execPath, [join(copy, 'scripts', 'check-vocabulary.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      r = { code: 0, out, err: '' };
    } catch (e) {
      r = { code: e.status, out: e.stdout || '', err: e.stderr || '' };
    }
    expectCode('a malformed pack vocabulary refuses the drift gate', r, 1);
    check('the refusal names the vocabulary that would not parse',
      /packs\/public\/probe-pack\/refusals\.json: is not JSON/.test(r.out + r.err), (r.out || r.err).trim().split('\n')[0]);
  }
} finally {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
}

// The harness must not be able to do less quietly: a check inside a guard that
// stops being true reports nothing, the suite prints a smaller number, and the
// battery is green - the defect class this file exists to catch. The floor is a
// constant on purpose. Counting call sites in this file cannot work, since the
// diff that stops a check from running also removes its call site from the scan;
// raising MIN_CHECKS is the deliberate edit a new check comes with.
const MIN_CHECKS = 40;
if (checks !== MIN_CHECKS) {
  console.error(`\n  REFUSED: ${checks} hardening check(s) ran, this suite carries ${MIN_CHECKS} - a check that stopped running is a silent pass, and a check added without raising MIN_CHECKS leaves the floor behind the suite.`);
  process.exit(1);
}

if (fails.length) {
  console.error(`\n  REFUSED: ${fails.length} of ${checks} hardening check(s) failed.`);
  process.exit(1);
}
console.log(`  ${checks} hardening check(s) honest.`);
