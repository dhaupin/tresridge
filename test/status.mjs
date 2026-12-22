// The family-status battery: prove the emitter reports the tool's own verdicts
// and refuses to invent one.
//
// The contract is family-status@1 (every struct-family member serves
// /status.json). A status file is only worth what it can refuse, so every case
// here drives the real emitter over real bytes - the committed fixture, the
// committed matrix, the shipped pack - and every refusal case builds a real
// root with one mandated input missing. Nothing is mocked.
//
//   - the happy path: three legs, each PASS, each carrying a real count
//   - the fixture leg's number is the CLI's number, read twice
//   - an empty matrix refuses (an empty matrix is not a clean matrix)
//   - an empty pack surface refuses (a host with no packs has nothing to serve)
//   - a missing vocabulary refuses (never a guessed zero)
//   - the emitted file is gitignored (committing it recreates the drift class)
//   - every origin the island fetches is allowed by this site's own CSP
//     (a fetch target the CSP omits fails closed in the browser, as
//     "Failed to fetch" - the exact bug this case exists to prevent)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
let checks = 0;
const check = (label, cond, detail) => { checks++; if (!cond) fails.push(`${label}  <- ${detail}`); };

const { build, REPO_ROOT } = await import('../web/scripts/build-status.mjs');

// 1. The happy path against the real tree.
const status = await build(REPO_ROOT);
check('schema', status.schema === 1, `schema=${status.schema}`);
check('contract', status.contract === 'family-status@1', `contract=${status.contract}`);
check('repo', status.repo === 'dhaupin/tresridge', `repo=${status.repo}`);
check('site + docs', /\/status$/.test(status.site) && status.docs.startsWith('https://docs.'), `${status.site} ${status.docs}`);
check('asOf is a real ref or worktree', status.asOf === 'worktree' || /^[0-9a-f]{7,}$/.test(status.asOf), `asOf=${status.asOf}`);
check('three legs', status.legs.length === 3, `legs=${status.legs.map((l) => l.leg).join(',')}`);
for (const leg of status.legs) {
  check(`${leg.leg}: verdict`, leg.verdict === 'PASS', `verdict=${leg.verdict}`);
  check(`${leg.leg}: cases > 0`, leg.cases > 0, `cases=${leg.cases}`);
  check(`${leg.leg}: ledger named`, typeof leg.ledger === 'string' && leg.ledger.length > 0, `ledger=${leg.ledger}`);
}
check('one pack shipped', status.packs.length === 1, `packs=${status.packs.length}`);
check('pack spec is packstruct@1', status.packs[0].spec === 'packstruct@1', `spec=${status.packs[0].spec}`);
check('pack carries a check count', status.packs[0].cases > 0, `cases=${status.packs[0].cases}`);

// 2. The fixture leg is the CLI's own number: read it a second way.
{
  const raw = execFileSync(process.execPath, ['bin/cli.mjs', 'lint', 'conformance/fixture', '--json'], { cwd: REPO_ROOT, encoding: 'utf8' });
  const report = JSON.parse(raw);
  const leg = status.legs.find((l) => l.leg === 'fixture');
  check('fixture cases == CLI records', leg.cases === report.records, `leg=${leg.cases} cli=${report.records}`);
  check('fixture counts == CLI findings', leg.counts.violations === report.violations.length && leg.counts.warnings === report.warnings.length, `leg=${JSON.stringify(leg.counts)} cli=${report.violations.length}/${report.warnings.length}`);
}

// 3. The reader half: the functions the island renders with, driven over files
// a sibling could actually serve. A malformed member used to throw inside the
// render and take the whole table down; a missing verdict used to read as green.
{
  const { memberProblem, legLines, packLine, okOf } = await import('../web/src/familyStatus.js');
  const good = { schema: 1, contract: 'family-status@1', legs: [{ leg: 'fixture', cases: 3, verdict: 'PASS' }], packs: [{ name: 'p', cases: 2, verdict: 'PASS' }], ok: true };
  check('reader: a real member file has no problem', memberProblem(good) === null, String(memberProblem(good)));
  check('reader: a file with no legs array is refused by name', /legs is not an array/.test(String(memberProblem({ schema: 1, contract: 'family-status@1', packs: [] }))), String(memberProblem({ schema: 1, contract: 'family-status@1', packs: [] })));
  check('reader: a file with no packs array is refused by name', /packs is not an array/.test(String(memberProblem({ schema: 1, contract: 'family-status@1', legs: [] }))), 'not refused');
  check('reader: another dialect is refused by name', /unsupported dialect \(family-status@2\)/.test(String(memberProblem({ schema: 2, contract: 'family-status@2' }))), String(memberProblem({ schema: 2, contract: 'family-status@2' })));

  const unjudged = legLines([{ leg: 'fixture', cases: 3 }, { cases: 1 }, null]);
  check('reader: a leg with no verdict is unjudged, never PASS', unjudged[0] === 'fixture 3 unjudged', unjudged[0]);
  check('reader: a leg with no name is named as one', unjudged[1] === 'unnamed leg 1 unjudged', unjudged[1]);
  check('reader: a null leg does not throw', unjudged[2] === 'unnamed leg ? unjudged', unjudged[2]);

  check('reader: packs with no verdicts are counted, not passed', packLine([{ name: 'a', cases: 2 }, { name: 'b', cases: 3 }]) === '2 (5 checks)', packLine([{ name: 'a', cases: 2 }, { name: 'b', cases: 3 }]));
  check('reader: a red pack is named in the line', /RED: b/.test(packLine([{ name: 'a', cases: 1, verdict: 'PASS' }, { name: 'b', cases: 1, verdict: 'RED' }])), packLine([{ name: 'a', cases: 1, verdict: 'PASS' }, { name: 'b', cases: 1, verdict: 'RED' }]));
  check('reader: a null pack does not throw', packLine([null, { name: 'a', cases: 1, verdict: 'PASS' }]) === '2 (1 checks) \u00b7 1/1 PASS', packLine([null, { name: 'a', cases: 1, verdict: 'PASS' }]));

  // The one that matters: a member whose own `ok` is false while every leg and
  // pack reads PASS. Dropping the boolean showed that member as green.
  const lying = { schema: 1, contract: 'family-status@1', legs: [{ leg: 'fixture', cases: 3, verdict: 'PASS' }], packs: [], ok: false };
  check('reader: ok false is carried even when every row reads PASS', okOf(lying) === false, String(okOf(lying)));
  check('reader: a file with no ok says so rather than guessing', okOf({ schema: 1, contract: 'family-status@1' }) === null, String(okOf({ schema: 1, contract: 'family-status@1' })));
  check('reader: ok true is carried as true', okOf(good) === true, String(okOf(good)));
}

// A real root with the mandated inputs, one of them overridden.
function rootWith({ omit = [], labs, emptyPacks = false, packFault } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'tresridge-status-'));
  const entries = ['bin', 'src', 'conformance', 'scripts', 'spec', 'node_modules'];
  if (!emptyPacks && !packFault) entries.push('packs');
  for (const entry of entries) {
    if (omit.includes(entry)) continue;
    symlinkSync(join(REPO_ROOT, entry), join(dir, entry));
  }
  if (emptyPacks) mkdirSync(join(dir, 'packs', 'public'), { recursive: true });
  if (packFault) {
    // A pack that LIES about its own coverage, built from the shipped one so
    // only the lie differs: 'unknown-rule' names a code its vocabulary does not
    // carry, 'dead-row' ships an armedCoverage row that runs and throws.
    const packDir = join(dir, 'packs', 'public', 'godot-shapes');
    cpSync(join(REPO_ROOT, 'packs', 'public', 'godot-shapes'), packDir, { recursive: true });
    if (packFault === 'unknown-rule') {
      writeFileSync(join(packDir, 'refusals.json'), JSON.stringify({ schemaVersion: 1, codes: [] }, null, 2));
    } else if (packFault === 'dead-row') {
      writeFileSync(join(packDir, 'test', 'fixtures', 'run.mjs'), 'throw new Error("this row arms nothing")\n');
    } else {
      throw new Error(`unknown packFault ${packFault}`);
    }
  }
  mkdirSync(join(dir, 'labs'), { recursive: true });
  if (labs !== undefined) {
    writeFileSync(join(dir, 'labs', 'refusal-matrix.tresridge.json'), JSON.stringify(labs));
  } else {
    symlinkSync(join(REPO_ROOT, 'labs', 'refusal-matrix.tresridge.json'), join(dir, 'labs', 'refusal-matrix.tresridge.json'));
  }
  return dir;
}

async function refuses(label, opts, pattern) {
  try {
    await build(rootWith(opts));
    fails.push(`${label}  <- did not throw`);
  } catch (err) {
    check(label, pattern.test(String(err.message)), `message=${err.message}`);
  }
}

// 3. A pack that lies about its own coverage cannot be served as a green row.
//    The status file's whole job is to report the tool's own verdicts; before
//    this, it read pack.json and never asked the gate that judges packs, so a
//    broken pack arrived at /status.json as a passing row.
{
  const good = await build(rootWith());
  check('a healthy repo says ok', good.ok === true, JSON.stringify(good.ok));
  check('every pack row carries a verdict', good.packs.every((p) => p.verdict === 'PASS'), JSON.stringify(good.packs));
  check('the shipped pack\'s armed row is reported as run and passing',
    good.packs[0].armed && good.packs[0].armed.ok === true && good.packs[0].armed.status === 0, JSON.stringify(good.packs[0]));

  const lying = await build(rootWith({ packFault: 'unknown-rule' }));
  check('a pack that invents a code turns the file not-ok', lying.ok === false, JSON.stringify(lying.ok));
  check('the lying pack is RED, not omitted', lying.packs.length === 1 && lying.packs[0].verdict === 'RED', JSON.stringify(lying.packs));
  check('the RED row names the gate code that failed', /\[unknown-rule\]/.test(lying.packs[0].detail || ''), lying.packs[0].detail);

  const dead = await build(rootWith({ packFault: 'dead-row' }));
  check('a pack whose armed row throws turns the file not-ok', dead.ok === false, JSON.stringify(dead.ok));
  check('the dead row is named as armed-run', /\[armed-run\]/.test(dead.packs[0].detail || ''), dead.packs[0].detail);
  check('the dead row\'s armed record says it failed', dead.packs[0].armed && dead.packs[0].armed.ok === false, JSON.stringify(dead.packs[0].armed));
  check('a red pack row does not hide a green leg set', dead.legs.every((l) => l.verdict === 'PASS'), JSON.stringify(dead.legs.map((l) => l.verdict)));
}

// 4. An empty matrix is not a clean matrix.
await refuses('empty matrix refuses', { labs: { schema: 1, rows: [] } }, /zero rows/);

// 4. A host that ships no packs has nothing to serve.
await refuses('empty pack surface refuses', { emptyPacks: true }, /zero packs/);

// 5. A missing vocabulary refuses rather than serving a guessed zero.
await refuses('missing vocabulary refuses', { omit: ['spec'] }, /refusals\.json unreadable/);

// 6. The generated file must never be committed.
{
  let ignored = false;
  try {
    execFileSync('git', ['check-ignore', '-q', 'web/public/status.json'], { cwd: ROOT });
    ignored = true;
  } catch {
    ignored = false;
  }
  check('status.json is gitignored', ignored, 'web/public/status.json is not ignored - a committed copy recreates the stale-copy drift class');
}

// 7. The island's fetch targets and the CSP must agree.
{
  const { FAMILY_STATUS_ORIGINS } = await import('../web/src/familyStatus.js');
  const headers = readFileSync(join(REPO_ROOT, 'web', 'public', '_headers'), 'utf8');
  const csp = headers.split('\n').find((line) => line.includes('Content-Security-Policy:')) || '';
  const connect = (csp.match(/connect-src([^;]*)/) || [, ''])[1];
  check('island has fetch targets', FAMILY_STATUS_ORIGINS.length > 0, 'the island would render an empty table');
  check('this site is one of them', FAMILY_STATUS_ORIGINS.some((o) => o === 'https://tresridge.creadev.org'), FAMILY_STATUS_ORIGINS.join(','));
  for (const origin of FAMILY_STATUS_ORIGINS) {
    check(`CSP allows ${origin}`, connect.includes(origin), `connect-src omits it: ${connect.trim()}`);
  }
}

// 8. The committed fixture's generated file, if present, matches a fresh build.
{
  let onDisk = null;
  try {
    onDisk = JSON.parse(readFileSync(join(REPO_ROOT, 'web', 'public', 'status.json'), 'utf8'));
  } catch {
    onDisk = null;
  }
  if (onDisk) {
    check('generated file matches a fresh build', onDisk.contract === status.contract && onDisk.legs.length === status.legs.length && onDisk.packs.length === status.packs.length, 'web/public/status.json is stale - run `node web/scripts/build-status.mjs`');
  }
}

if (fails.length) {
  console.error(`\nstatus contract: ${fails.length} failure(s)`);
  for (const f of fails) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`  status contract: 3 legs PASS, ${status.packs.length} pack, ${checks} check(s) honest, refusals bite`);
