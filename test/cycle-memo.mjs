// The memo is an optimization, so it must not change a single verdict.
// These cases pin the semantics the recursion had, including the ones the memo
// could plausibly break: the same node being acyclic under one field and cyclic
// under another, a ring entered from outside, and the multi-valued hop order.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'bin', 'cli.mjs');
const dirs = [];
const fails = [];
let checks = 0;

function cli(args) {
  try {
    return { code: 0, out: execFileSync(process.execPath, [CLI, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), err: '' };
  } catch (e) {
    return { code: e.status, out: e.stdout || '', err: e.stderr || '' };
  }
}
function make(files) {
  const dir = mkdtempSync(join(tmpdir(), 'tresridge-cyc-'));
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
  fails.push(label);
  console.log(`  FAIL  ${label}${detail ? `  <- ${detail}` : ''}`);
}
const cycles = (out) => (out.match(/FAIL\s+cycle/g) || []).length;

try {
  // A node acyclic under `next_id` but inside a ring under `parent_id`: the memo is
  // per field, so clearing it between edges is load-bearing. If the clear were
  // missing, the `parent_id` ring would be missed entirely.
  {
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }],
        edges: [
          { family: 'n', field: 'next_id', target: 'n', kind: 'ref', required: true },
          { family: 'n', field: 'parent_id', target: 'n', kind: 'ref', required: true },
        ],
      }),
      // a -> b -> c, no next_id ring (acyclic under next_id)
      'n/a.tres': 'id = "a"\nnext_id = "b"\nparent_id = "c"\n',
      'n/b.tres': 'id = "b"\nnext_id = "c"\nparent_id = "a"\n',
      // c -> a closes a parent_id ring
      'n/c.tres': 'id = "c"\nparent_id = "a"\n',
    });
    const r = cli(['lint', d]);
    check('a ring under the second field is still found', cycles(r.out) >= 1, `saw ${cycles(r.out)} cycle(s): ${r.out.trim().split('\n').slice(0, 3).join(' | ')}`);
  }

  // A ring entered from outside it: the report must name a record IN the ring, not
  // the approach record (the recursion had this right and the memo must not lose it).
  {
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }],
        edges: [{ family: 'n', field: 'next_id', target: 'n', kind: 'ref', required: true }],
      }),
      'n/entry.tres': 'id = "entry"\nnext_id = "b"\n',
      'n/b.tres': 'id = "b"\nnext_id = "c"\n',
      'n/c.tres': 'id = "c"\nnext_id = "b"\n',
    });
    const r = cli(['lint', d]);
    check('a ring entered from outside is reported once', cycles(r.out) === 1, `saw ${cycles(r.out)}`);
    check('the report does not name the approach record', !/cycle.*entry\.tres|entry\.tres.*cycle/.test(r.out.split('\n').filter((l) => /cycle/.test(l)).join('\n')),
      r.out.split('\n').filter((l) => /cycle/.test(l)).join(' | '));
  }

  // Diamond: many paths reach one acyclic sink. No ring, and the memo must not
  // report one just because two paths meet.
  {
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }],
        edges: [{ family: 'n', field: 'next_id', target: 'n', kind: 'ref', required: true }],
      }),
      'n/top.tres': 'id = "top"\nnext_id = ["l", "r"]\n',
      'n/l.tres': 'id = "l"\nnext_id = "sink"\n',
      'n/r.tres': 'id = "r"\nnext_id = "sink"\n',
      'n/sink.tres': 'id = "sink"\n',
    });
    const r = cli(['lint', d]);
    check('a diamond is not a cycle', cycles(r.out) === 0, `saw ${cycles(r.out)}: ${r.out.trim().split('\n').slice(0, 3).join(' | ')}`);
  }

  // Two independent rings: both must be reported, so the memo cannot stop at the first.
  {
    const d = make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }],
        edges: [{ family: 'n', field: 'next_id', target: 'n', kind: 'ref', required: true }],
      }),
      'n/a.tres': 'id = "a"\nnext_id = "b"\n',
      'n/b.tres': 'id = "b"\nnext_id = "a"\n',
      'n/x.tres': 'id = "x"\nnext_id = "y"\n',
      'n/y.tres': 'id = "y"\nnext_id = "x"\n',
    });
    const r = cli(['lint', d]);
    check('two independent rings are both reported', cycles(r.out) === 2, `saw ${cycles(r.out)}`);
  }

  // A ring reached only through the SECOND value of a multi-valued field: the hop
  // order must not decide the verdict (the regression the old test pinned).
  {
    const mk = (vals) => make({
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }, { key: 'm' }],
        edges: [
          { family: 'n', field: 'next_id', target: 'm', kind: 'ref', required: true },
          { family: 'm', field: 'next_id', target: 'n', kind: 'ref', required: true },
        ],
      }),
      'n/a.tres': `id = "a"\nnext_id = ${vals}\n`,
      'm/b.tres': 'id = "b"\nnext_id = "a"\n',
      'm/z.tres': 'id = "z"\n',
    });
    for (const [label, vals] of [['first', '["b", "z"]'], ['second', '["z", "b"]']]) {
      const r = cli(['lint', mk(vals)]);
      check(`a cross-family ring through the ${label} value is found`, cycles(r.out) === 1, `saw ${cycles(r.out)}`);
    }
  }

  // A long chain with the ring at the very end: the deep case, still exactly one report.
  {
    const files = {
      'relations.json': JSON.stringify({
        schemaVersion: 1,
        families: [{ key: 'n' }],
        edges: [{ family: 'n', field: 'next_id', target: 'n', kind: 'ref', required: true }],
      }),
    };
    const N = 1500;
    for (let i = 0; i < N; i++) {
      const nxt = i + 1 < N ? `"t_${i + 1}"` : '"t_1499"'; // last points at itself
      files[`n/t_${i}.tres`] = `id = "t_${i}"\nnext_id = ${nxt}\n`;
    }
    const r = cli(['lint', make(files)]);
    check('a self-loop at the end of a long chain is reported exactly once', cycles(r.out) === 1, `saw ${cycles(r.out)}`);
  }
} finally {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`\n  REFUSED: ${fails.length} of ${checks} cycle-memo check(s) failed.`);
  process.exit(1);
}
console.log(`  ${checks} cycle-memo check(s) honest.`);
