// The pack battery: prove the packstruct layer from both sides.
//
// tresridge is a packstruct HOST (it loads packs and runs their checks) and a
// pack PRODUCER (packs/public/ ships one). Both claims are only worth what they
// can refuse, so every case here drives the real binary or the real loader over
// real bytes in a temp dir. Nothing is mocked.
//
//   - the loader's manifest refusals, each naming the pack (SPEC section 5)
//   - relevance: a pack whose `requires` the root does not provide skips by
//     name, and `ignore` wins over relevance (SPEC section 8, v1.3.0)
//   - `--packs` merges a pack's vocabulary, so its codes are legal
//   - a pack rule's finding carries the pack name
//   - `lint-packs` refuses an invented code, a duplicate id, and a declared
//     armedCoverage row that does not ship
//   - `lint-packs --deep` refuses an armedCoverage that ships but points out of
//     the pack (a symlink), and one that runs and exits nonzero: a declaration
//     nothing runs is a claim with no teeth
//   - the shipped pack passes its own armed row
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPackDir, collectPacks, isRelevant, vocabularyOf, checksOf } from '../src/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'bin', 'cli.mjs');

const fails = [];
let checks = 0;
const check = (label, ok, detail) => {
  checks++;
  if (!ok) fails.push(`${label}${detail ? ` - ${detail}` : ''}`);
};

function cli(args, cwd = ROOT) {
  try {
    const out = execFileSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, out, err: '' };
  } catch (e) {
    return { code: e.status, out: e.stdout || '', err: e.stderr || '' };
  }
}

function node(args, cwd = ROOT) {
  try {
    const out = execFileSync(process.execPath, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, out, err: '' };
  } catch (e) {
    return { code: e.status, out: e.stdout || '', err: e.stderr || '' };
  }
}

const dirs = [];
function tmp() {
  const d = mkdtempSync(join(tmpdir(), 'tresridge-packs-'));
  dirs.push(d);
  return d;
}

// Materialize a pack dir from a manifest + entry source. `root` is the packs
// root it sits under (public/ is the family's directory contract).
function makePack({ root, name, manifest = {}, entry = 'export default { checks: [] }\n', extra = {} }) {
  const dir = join(root, 'public', name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'pack.json'), JSON.stringify({
    schemaVersion: 1, name, description: 'a test pack', version: '1.0.0', entry: 'index.mjs', ...manifest,
  }, null, 2) + '\n');
  writeFileSync(join(dir, 'index.mjs'), entry);
  for (const [rel, body] of Object.entries(extra)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n');
  }
  return dir;
}

// A .tres tree with one family whose records do or do not declare an id.
function makeTree(records) {
  const root = tmp();
  mkdirSync(join(root, 'npcs'), { recursive: true });
  writeFileSync(join(root, 'relations.json'), JSON.stringify({
    schemaVersion: 1, families: [{ key: 'npcs', schema: 'NpcData', idPrefix: 'npc_' }], edges: [],
  }, null, 2) + '\n');
  for (const [file, body] of Object.entries(records)) writeFileSync(join(root, 'npcs', file), body);
  return root;
}

try {
  // --- the shipped pack ------------------------------------------------------
  {
    const pack = await loadPackDir(join(ROOT, 'packs', 'public', 'godot-shapes'), 'packs/godot-shapes');
    check('the shipped pack loads through the loader', pack.name === 'godot-shapes', pack.name);
    check('the shipped pack declares its checks', checksOf(pack).length === 1, String(checksOf(pack).length));
    check('the shipped pack carries implements packstruct@1', pack.spec.implements === 'packstruct@1', pack.spec.implements);
    const vocab = vocabularyOf(pack);
    check('the shipped pack vocabulary is readable', vocab.includes('godot/id-required-when-prefixed'), JSON.stringify(vocab));
    check('every shipped check code is in the pack vocabulary',
      checksOf(pack).every((c) => vocab.includes(c.code)),
      JSON.stringify(checksOf(pack).map((c) => c.code)));

    const r = cli(['lint-packs', 'packs/public', '--deep', '--json']);
    check('lint-packs --deep passes the shipped pack', r.code === 0, r.err || r.out);
    const parsed = JSON.parse(r.out);
    check('lint-packs reports the pack as checked', parsed.packsChecked === 1, String(parsed.packsChecked));
  }

  // --- manifest refusals, each naming the pack -------------------------------
  {
    const cases = [
      ['name', { name: 'Wrong-Name' }, /kebab-case/],
      ['name-dir-match', { name: 'other-pack' }, /does not match the directory name/],
      ['schema', { schemaVersion: 2 }, /schemaVersion must be 1/],
      ['version', { version: 'nope' }, /dotted semver/],
      ['description', { description: '   ' }, /non-empty string/],
      ['entry', { entry: '../escape.mjs' }, /relative path inside the pack dir/],
      ['requires', { requires: 'tres-tree' }, /array of kebab-case/],
      ['requires-token', { requires: ['Tres_Tree'] }, /kebab-case/],
      ['requires-dupe', { requires: ['tres-tree', 'tres-tree'] }, /repeats the token/],
    ];
    for (const [label, patch, re] of cases) {
      const root = tmp();
      const dir = makePack({ root, name: 'probe', manifest: patch });
      let err = null;
      try { await loadPackDir(dir, 'packs/probe'); } catch (e) { err = e.message; }
      check(`manifest refusal: ${label}`, err !== null && re.test(err), err || 'loaded clean');
      check(`manifest refusal names the pack: ${label}`, err !== null && /probe/.test(err), err || '');
    }
    const root = tmp();
    const dir = makePack({ root, name: 'probe', manifest: { entry: 'missing.mjs' } });
    let err = null;
    try { await loadPackDir(dir, 'packs/probe'); } catch (e) { err = e.message; }
    check('manifest refusal: entry file absent', err !== null && /does not exist in the pack dir/.test(err), err || 'loaded clean');
  }

  // --- relevance (SPEC v1.3.0) ----------------------------------------------
  {
    check('a pack requiring nothing is always relevant', isRelevant({ name: 'p', requires: [] }, {}).relevant === true);
    check('a pack is relevant when the root provides its tokens',
      isRelevant({ name: 'p', requires: ['tres-tree'] }, { provides: ['tres-tree'] }).relevant === true);
    const unmet = isRelevant({ name: 'p', requires: ['wordpress'] }, { provides: ['tres-tree'] });
    check('a pack skips when the root does not provide its token', unmet.relevant === false, JSON.stringify(unmet));
    check('the skip names the unmet token', /wordpress/.test(unmet.detail), unmet.detail);
    const ignored = isRelevant({ name: 'p', requires: [] }, { ignore: ['p'] });
    check('ignore wins over relevance', ignored.relevant === false && ignored.reason === 'ignore', JSON.stringify(ignored));
    check('a root declaring nothing loads every pack', isRelevant({ name: 'p', requires: ['anything'] }, {}).relevant === true);

    // Through the loader: a skipped pack is REPORTED, never silently dropped.
    const root = tmp();
    makePack({ root, name: 'needs-wp', manifest: { requires: ['wordpress'] } });
    makePack({ root, name: 'needs-tres', manifest: { requires: ['tres-tree'] } });
    const result = await collectPacks({ root: join(root, 'public'), runRoot: { provides: ['tres-tree'] } });
    check('the loader loads only the relevant pack', result.packs.length === 1 && result.packs[0].name === 'needs-tres',
      JSON.stringify(result.packs.map((p) => p.name)));
    check('the loader reports the skipped pack by name', result.skipped.length === 1 && result.skipped[0].name === 'needs-wp',
      JSON.stringify(result.skipped));
  }

  // --- --packs merges vocabulary and names the pack on a finding ------------
  {
    const root = tmp();
    makePack({
      root, name: 'prefix-law',
      manifest: { vocabulary: 'refusals.json', adds: ['prefix-law/id-required'] },
      extra: { 'refusals.json': { schemaVersion: 1, codes: [{ code: 'prefix-law/id-required', severity: 'violation', detail: 'x' }] } },
      entry: `export const checks = [{
        id: 'prefix-law/id-required',
        code: 'prefix-law/id-required',
        severity: 'violation',
        scope: 'tree',
        run(ctx) {
          return ctx.tree.records.filter((r) => !r.idDeclared).map((r) => ({ code: 'prefix-law/id-required', record: r.file, detail: 'no id line' }));
        },
      }];
      export default { checks };
      `,
    });
    const tree = makeTree({ 'blacksmith.tres': 'script_class="NpcData"\ndisplay_name = "x"\n' });

    const withPack = cli(['lint', tree, '--packs', join(root, 'public'), '--json']);
    check('a pack code is legal once the pack is armed', withPack.code === 1, withPack.err || withPack.out);
    const parsed = JSON.parse(withPack.out);
    const hit = parsed.violations.find((v) => v.code === 'prefix-law/id-required');
    check('the pack rule fired', Boolean(hit), JSON.stringify(parsed.violations));
    check('the finding names the pack', hit && hit.pack === 'prefix-law', hit && hit.pack);

    // The same rule armed with no vocabulary would be an invented code.
    const noVocabRoot = tmp();
    makePack({
      root: noVocabRoot, name: 'invented',
      entry: `export const checks = [{ code: 'invented/nope', severity: 'violation', scope: 'tree', run() { return []; } }];\n`,
    });
    const invented = cli(['lint', tree, '--packs', join(noVocabRoot, 'public'), '--json']);
    const invParsed = JSON.parse(invented.out);
    check('a pack rule with an invented code is refused', invParsed.violations.some((v) => v.code === 'unknown-rule'),
      JSON.stringify(invParsed.violations));
    check('the invented-code refusal names the pack',
      invParsed.violations.some((v) => v.code === 'unknown-rule' && v.pack === 'invented'),
      JSON.stringify(invParsed.violations));
  }

  // --- a host rule that throws or returns garbage is the HOST's bug ----------
  // Every one of these used to reach the user as `internal-error` - "found.map is
  // not a function", "Cannot read properties of null" - which sends them to file a
  // bug against this tool, or as a finding printed `undefined`. `rules-invalid`
  // names the pack and the rule, the way `reader-invalid` does for a reader.
  {
    const tree = makeTree({ 'blacksmith.tres': 'script_class="NpcData"\ndisplay_name = "x"\n' });
    const shapes = [
      ['throws', "throw new Error('kaboom');", /threw while running: kaboom/],
      ['returns a string', "return 'not an array';", /returned string, not an array of findings/],
      ['returns [null]', 'return [null];', /finding 0 that is null, not an object/],
      ['returns a finding with no code', 'return [{}];', /finding 0 with no code/],
    ];
    for (const [label, body, expected] of shapes) {
      const root = tmp();
      makePack({
        root, name: 'boom',
        manifest: { adds: ['boom/x'], vocabulary: 'refusals.json' },
        entry: `export const checks = [{ code: 'boom/x', severity: 'violation', scope: 'tree', run() { ${body} } }];\nexport default { checks };\n`,
        extra: { 'refusals.json': { schemaVersion: 1, codes: [{ code: 'boom/x', severity: 'violation', section: 'profile', detail: 'x' }] } },
      });
      const r = cli(['lint', tree, '--packs', join(root, 'public')]);
      check(`a pack rule that ${label} is refused as rules-invalid`, r.code === 2 && /rules-invalid/.test(r.err), `exit ${r.code}: ${r.err.trim()}`);
      check(`the refusal for a rule that ${label} names the pack and the rule`,
        /pack boom: rule "boom\/x"/.test(r.err), r.err.trim());
      check(`the refusal for a rule that ${label} matches the shape`, expected.test(r.err), r.err.trim());
      check(`a rule that ${label} never reads as internal-error`,
        !/internal-error|Cannot read|is not a function/.test(r.err), r.err.trim());
    }
    // A rule that returns nothing found nothing: that is a clean run, not a refusal.
    const quietRoot = tmp();
    makePack({
      root: quietRoot, name: 'quiet',
      manifest: { adds: ['quiet/x'], vocabulary: 'refusals.json' },
      entry: `export const checks = [{ code: 'quiet/x', severity: 'violation', scope: 'tree', run() { return undefined; } }];\nexport default { checks };\n`,
      extra: { 'refusals.json': { schemaVersion: 1, codes: [{ code: 'quiet/x', severity: 'violation', section: 'profile', detail: 'x' }] } },
    });
    const quiet = cli(['lint', tree, '--packs', join(quietRoot, 'public')]);
    check('a rule that returns undefined is a rule that found nothing', quiet.code === 0, `exit ${quiet.code}: ${quiet.err.trim()}`);

    // The campaign lane has to print that same name: it used to let the exception
    // out as a Node stack trace, which is a verdict nobody can act on.
    const boomRoot = tmp();
    makePack({
      root: boomRoot, name: 'boom',
      manifest: { adds: ['boom/x'], vocabulary: 'refusals.json' },
      entry: `export const checks = [{ code: 'boom/x', severity: 'violation', scope: 'tree', run() { throw new Error('kaboom'); } }];\nexport default { checks };\n`,
      extra: { 'refusals.json': { schemaVersion: 1, codes: [{ code: 'boom/x', severity: 'violation', section: 'profile', detail: 'x' }] } },
    });
    const campaign = (() => {
      try {
        return { code: 0, out: execFileSync(process.execPath, [join(ROOT, 'scripts', 'run-packs.mjs'), join(boomRoot, 'public'), '--tree', tree], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), err: '' };
      } catch (e) {
        return { code: e.status, out: e.stdout || '', err: e.stderr || '' };
      }
    })();
    check('the campaign lane names a throwing pack rule instead of printing a stack trace',
      campaign.code === 2 && /rules-invalid: pack boom: rule "boom\/x" threw while running: kaboom/.test(campaign.err) && !/at lint|Node\.js v/.test(campaign.err),
      `exit ${campaign.code}: ${campaign.err.trim().split('\n')[0]}`);
  }

  // --- lint-packs refusals ---------------------------------------------------
  {
    const root = tmp();
    makePack({
      root, name: 'dup-ids',
      entry: `export const checks = [
        { id: 'dup/x', code: 'dup/x', severity: 'violation', scope: 'tree', run() { return []; } },
        { id: 'dup/x', code: 'dup/y', severity: 'violation', scope: 'tree', run() { return []; } },
      ];\n`,
      manifest: { vocabulary: 'refusals.json' },
      extra: { 'refusals.json': { codes: [{ code: 'dup/x' }, { code: 'dup/y' }] } },
    });
    const r = cli(['lint-packs', join(root, 'public'), '--deep', '--json']);
    const parsed = JSON.parse(r.out);
    check('lint-packs refuses a duplicate check id', parsed.violations.some((v) => v.code === 'id-duplicate'), r.out);
    check('the duplicate refusal names the pack', parsed.violations.some((v) => v.code === 'id-duplicate' && v.pack === 'dup-ids'), r.out);

    const root2 = tmp();
    makePack({ root: root2, name: 'no-armed', manifest: { armedCoverage: 'test/fixtures/run.mjs' } });
    const r2 = cli(['lint-packs', join(root2, 'public'), '--deep', '--json']);
    const p2 = JSON.parse(r2.out);
    check('lint-packs refuses a declared armedCoverage that does not ship',
      p2.violations.some((v) => v.code === 'armed-coverage'), r2.out);

    // A row that ships and points OUT of the pack: lexically inside, resolved
    // outside. The lexical test passed this; the run must not.
    const root2b = tmp();
    const linked = makePack({
      root: root2b,
      name: 'linked-row',
      manifest: { armedCoverage: 'test/run.mjs' },
      extra: { 'test/.keep': '' },
    });
    symlinkSync(join(ROOT, 'packs', 'public', 'godot-shapes', 'test', 'fixtures', 'run.mjs'), join(linked, 'test', 'run.mjs'));
    const r2b = cli(['lint-packs', join(root2b, 'public'), '--deep', '--json']);
    const p2b = JSON.parse(r2b.out);
    check('lint-packs refuses an armedCoverage that resolves outside the pack',
      p2b.violations.some((v) => v.code === 'armed-coverage' && /resolves outside/.test(v.detail)), r2b.out);
    check('the escaping row is never run', (p2b.armed || []).length === 0, r2b.out);

    // A row that ships inside and exits nonzero: it used to pass, because
    // nothing ran it. `--deep` runs it now.
    const root2c = tmp();
    makePack({
      root: root2c,
      name: 'dead-row',
      manifest: { armedCoverage: 'test/run.mjs' },
      extra: { 'test/run.mjs': 'throw new Error("this row arms nothing")\n' },
    });
    const r2c = cli(['lint-packs', join(root2c, 'public'), '--deep', '--json']);
    const p2c = JSON.parse(r2c.out);
    check('lint-packs refuses an armedCoverage row that exits nonzero',
      p2c.violations.some((v) => v.code === 'armed-run'), r2c.out);
    check('the armed-run refusal names the thrown error, not a stack frame',
      p2c.violations.some((v) => v.code === 'armed-run' && /this row arms nothing/.test(v.detail)), r2c.out);
    check('the armed-run refusal says the row does not arm',
      p2c.violations.some((v) => v.code === 'armed-run' && /does not arm/.test(v.detail)), r2c.out);
    check('a failing row is not reported as armed', p2c.armed.length === 1 && p2c.armed[0].ok === false, r2c.out);

    // A directory under the packs root that holds files but no `pack.json` is not
    // a pack, so nothing in it is linted. `discoverPackTree` collected these and
    // `lint-packs` threw the list away: a typo in the manifest name made a whole
    // pack vanish from a run that said "1 pack(s) checked" and nothing else.
    const rootU = tmp();
    makePack({
      root: rootU, name: 'real',
      entry: "export const checks = [{ id: 'real/x', code: 'undeclared-family', severity: 'violation', scope: 'tree', run() { return []; } }];\n",
    });
    mkdirSync(join(rootU, 'public', 'typo', 'test'), { recursive: true });
    writeFileSync(join(rootU, 'public', 'typo', 'test', 'run.mjs'), 'console.log("armed")\n');
    writeFileSync(join(rootU, 'public', 'typo', 'README.md'), 'a pack with no manifest\n');
    const rU = cli(['lint-packs', join(rootU, 'public'), '--json']);
    const pU = JSON.parse(rU.out);
    check('a directory with files but no pack.json is named, not dropped',
      (pU.warnings || []).some((w) => w.code === 'unpackaged' && /typo\/test/.test(w.pack)), rU.out);
    check('the unpackaged warning says what it holds and that nothing was linted',
      (pU.warnings || []).some((w) => w.code === 'unpackaged' && /run\.mjs/.test(w.detail) && /nothing in it was linted/.test(w.detail)), rU.out);
    check('the unpackaged count is in the JSON', pU.packsSkipped === 1, String(pU.packsSkipped));
    check('a README alone is not a pack claim', !(pU.warnings || []).some((w) => w.pack === 'typo'), rU.out);
    check('the real pack still passes beside it', pU.packsChecked === 1 && rU.code === 0, rU.out);

    // A row that floods stdout: the verdict is the exit code, and the host's
    // own output stays bounded. A row that prints more than the buffer is
    // refused for that reason, not with spawnSync's ENOBUFS sentence.
    const root2e = tmp();
    makePack({
      root: root2e,
      name: 'chatty-row',
      manifest: { armedCoverage: 'test/run.mjs' },
      entry: "export default { checks: [{ code: 'duplicate-record-id', run: () => [] }] }\n",
      extra: { 'test/run.mjs': "process.stdout.write('x'.repeat(2 * 1024 * 1024)); console.log('\\nCHATTY OK')\n" },
    });
    const r2e = cli(['lint-packs', join(root2e, 'public'), '--deep', '--json']);
    const p2e = JSON.parse(r2e.out);
    check('a row that prints 2 MB and exits 0 still passes', p2e.violations.length === 0, r2e.out.slice(0, 400));
    check('the run records the row\'s real output size', p2e.armed[0].bytes > 2 * 1024 * 1024, JSON.stringify(p2e.armed[0].bytes));
    check('the recorded output is clipped, not carried whole',
      p2e.armed[0].stdout.join('\n').length < 20_000 && p2e.armed[0].clipped > 0, JSON.stringify(p2e.armed[0].clipped));
    check('the host\'s own output stays small', r2e.out.length < 5_000, `${r2e.out.length} bytes`);

    const root2f = tmp();
    makePack({
      root: root2f,
      name: 'flooding-row',
      manifest: { armedCoverage: 'test/run.mjs' },
      entry: "export default { checks: [{ code: 'duplicate-record-id', run: () => [] }] }\n",
      extra: { 'test/run.mjs': "process.stdout.write('y'.repeat(6 * 1024 * 1024)); console.log('\\nTOO MUCH')\n" },
    });
    const r2f = cli(['lint-packs', join(root2f, 'public'), '--deep', '--json']);
    const p2f = JSON.parse(r2f.out);
    check('a row that prints past the buffer is refused', p2f.violations.some((v) => v.code === 'armed-run'), r2f.out.slice(0, 400));
    check('the refusal names the buffer, not ENOBUFS',
      p2f.violations.some((v) => /printed more than its 4 MB output buffer/.test(v.detail) && !/ENOBUFS/.test(v.detail)), r2f.out.slice(0, 600));

    // A path given AFTER a flag is the path: `lint-packs --deep <dir>` used to read
    // argv[1] only, so the directory was dropped and the run judged the package's
    // own packs - a green verdict about a tree nobody named.
    const r2g = cli(['lint-packs', '--deep', '--json', join(root2c, 'public')]);
    const p2g = JSON.parse(r2g.out);
    check('a packs dir after the flags is the dir that is judged',
      p2g.violations.some((v) => v.code === 'armed-run') && !p2g.armed.some((a) => a.pack === 'godot-shapes'), r2g.out.slice(0, 400));
    check('two packs dirs are a usage error, not one of them silently',
      cli(['lint-packs', join(root2c, 'public'), join(root2c, 'public')]).code === 2);

    // The same row WITHOUT --deep is not run: running is the deep pass's job,
    // and the shallow gate stays a manifest read.
    const r2d = cli(['lint-packs', join(root2c, 'public'), '--json']);
    const p2d = JSON.parse(r2d.out);
    check('without --deep the armed row is not run',
      p2d.armed.length === 0 && !p2d.violations.some((v) => v.code === 'armed-run'), r2d.out);

    const root3 = tmp();
    makePack({ root: root3, name: 'no-checks', entry: 'export default { name: "no-checks" }\n' });
    const r3 = cli(['lint-packs', join(root3, 'public'), '--json']);
    const p3 = JSON.parse(r3.out);
    check('lint-packs refuses a pack that audits nothing', p3.violations.some((v) => v.code === 'no-checks'), r3.out);

    const root4 = tmp();
    makePack({ root: root4, name: 'collides' });
    const r4 = cli(['lint-packs', join(root4, 'public'), '--json']);
    check('a pack with no vocabulary but no checks is refused for the missing checks, not silently passed',
      r4.code === 1, r4.out);
  }

  // --- the refusals nothing named --------------------------------------------
  // `check-code`, `name-collision` and `adds-undeclared` were emitted and never
  // asserted, and `id-library-collision` could not fire at all: it required a core
  // rule code the shared vocabulary does not carry, and every core code is in it.
  {
    const root = tmp();
    makePack({
      root, name: 'codeless',
      entry: "export const checks = [{ id: 'codeless/x', severity: 'violation', scope: 'tree', run() { return []; } }]\n",
    });
    const r = cli(['lint-packs', join(root, 'public'), '--json']);
    const parsed = JSON.parse(r.out);
    check('lint-packs refuses a check that carries no code',
      parsed.violations.some((v) => v.code === 'check-code' && v.pack === 'codeless'), r.out);

    const root2 = tmp();
    makePack({ root: root2, name: 'declares-adds', manifest: { adds: ['not-in-the-vocabulary'] },
      entry: "export const checks = [{ id: 'declares-adds/x', code: 'duplicate-record-id', severity: 'violation', scope: 'tree', run() { return []; } }]\n" });
    const r2 = cli(['lint-packs', join(root2, 'public'), '--json']);
    const p2 = JSON.parse(r2.out);
    check('lint-packs warns about an "adds" code the vocabulary does not carry',
      (p2.warnings || []).some((w) => w.code === 'adds-undeclared' && /not-in-the-vocabulary/.test(w.detail)), r2.out);

    // Two packs with one leaf name, in different grouping dirs: the tree holds both,
    // and the second would have overwritten the first in the "seen" map silently.
    const root3 = tmp();
    makePack({ root: join(root3, 'a'), name: 'same-name' });
    makePack({ root: join(root3, 'b'), name: 'same-name' });
    const r3 = cli(['lint-packs', root3, '--json']);
    const p3 = JSON.parse(r3.out);
    check('lint-packs refuses two packs with one name',
      p3.violations.some((v) => v.code === 'name-collision' && /also declared by/.test(v.detail)), r3.out);
  }

  // --- the shipped pack's armed row -----------------------------------------
  {
    const r = node([join(ROOT, 'packs', 'public', 'godot-shapes', 'test', 'fixtures', 'run.mjs')]);
    check('the shipped pack armed row passes', r.code === 0, r.err);
    check('the armed row reports what it fired', /armed row fired 1/.test(r.out), r.out);

    const gate = JSON.parse(cli(['lint-packs', 'packs/public', '--deep', '--json']).out);
    check('the gate records the shipped row as run and passing',
      gate.armed.length === 1 && gate.armed[0].pack === 'godot-shapes' && gate.armed[0].ok === true, JSON.stringify(gate.armed));
    check('the gate keeps the row\'s own receipt line',
      gate.armed[0].stdout.some((l) => /armed row fired 1/.test(l)), JSON.stringify(gate.armed[0].stdout));

    const manifest = JSON.parse(readFileSync(join(ROOT, 'packs', 'public', 'godot-shapes', 'pack.json'), 'utf8'));
    check('the shipped pack declares armedCoverage', manifest.armedCoverage === 'test/fixtures/run.mjs', manifest.armedCoverage);
    check('the shipped pack declares requires', Array.isArray(manifest.requires) && manifest.requires.includes('tres-tree'),
      JSON.stringify(manifest.requires));
  }
  // --- the severity a rule declares is the default for its findings ----------
  // The rule contract says "severity is the default; a finding may override it",
  // and the pipeline read only the CORE registry. A pack or `--rules` module that
  // declared `warning` therefore had its findings counted as violations: exit 1
  // where the author asked for a note, and the campaign's warning branch was
  // unreachable (both its arms read 'PASSED').
  {
    const { lint } = await import('../src/lint.mjs');
    const { readTree } = await import('../src/tres.mjs');
    const tree = tmp();
    mkdirSync(join(tree, 'npcs'), { recursive: true });
    writeFileSync(join(tree, 'relations.json'), JSON.stringify({ schemaVersion: 1, families: [{ key: 'npcs', schema: 'NpcData', idPrefix: '' }], edges: [] }));
    writeFileSync(join(tree, 'npcs', 'npc_a.tres'), 'id = "npc_a"\nlegacy = "yes"\n');
    const decl = JSON.parse(readFileSync(join(tree, 'relations.json'), 'utf8'));
    const seen = readTree(tree);
    const rule = (severity, findings) => ({
      code: 'legacy/field', severity, scope: 'tree', run: () => findings(seen),
    });
    const fired = (t) => t.records.filter((rec) => rec.fields.has('legacy'))
      .map((rec) => ({ code: 'legacy/field', record: rec.file, detail: 'legacy field' }));
    const opts = (r) => ({ vocabulary: ['legacy/field', 'dangling-ref'], extraRules: [r] });

    const asWarning = lint(seen, decl, opts(rule('warning', fired)));
    check('a rule declaring warning produces a WARNING, not a violation',
      asWarning.warnings.length === 1 && asWarning.violations.length === 0,
      `violations ${asWarning.violations.length}, warnings ${asWarning.warnings.length}`);
    const asViolation = lint(seen, decl, opts(rule('violation', fired)));
    check('a rule declaring violation still produces a violation',
      asViolation.violations.length === 1 && asViolation.warnings.length === 0,
      `violations ${asViolation.violations.length}, warnings ${asViolation.warnings.length}`);
    const overridden = lint(seen, decl, opts(rule('violation', (t) => fired(t).map((f) => ({ ...f, severity: 'warning' })))));
    check('a finding may still override its rule severity',
      overridden.warnings.length === 1 && overridden.violations.length === 0,
      `violations ${overridden.violations.length}, warnings ${overridden.warnings.length}`);
    // A host rule reusing a core code may not soften the core refusal.
    const dangling = makeTree({ 'npc_a.tres': 'id = "npc_a"\nzone_id = "zn_gone"\n' });
    const ddecl = JSON.parse(readFileSync(join(dangling, 'relations.json'), 'utf8'));
    ddecl.edges = [{ family: 'npcs', field: 'zone_id', target: 'npcs', kind: 'ref' }];
    const softened = lint(readTree(dangling), ddecl, {
      vocabulary: ['legacy/field', 'dangling-ref'],
      extraRules: [{ code: 'dangling-ref', severity: 'warning', scope: 'tree', run: () => [] }],
    });
    check('a host rule declaring a core code warning cannot soften the core refusal',
      softened.violations.some((v) => v.code === 'dangling-ref') && !softened.warnings.some((w) => w.code === 'dangling-ref'),
      JSON.stringify({ v: softened.violations.map((v) => v.code), w: softened.warnings.map((w) => w.code) }));
  }

  // --- the entry's checks are read in every shape a pack may write -----------
  {
    const root = tmp();
    const bare = makePack({ root, name: 'bare-array', entry: 'export const checks = [{ code: "x/y" }];\nexport default checks;\n' });
    const named = makePack({ root, name: 'named-only', entry: 'export const checks = [{ code: "x/y" }];\nexport default { name: "named-only" };\n' });
    check('a bare-array default export is the check list',
      checksOf(await loadPackDir(bare, 'bare-array')).length === 1, String(checksOf(await loadPackDir(bare, 'bare-array')).length));
    check('a default export without checks falls back to the named one',
      checksOf(await loadPackDir(named, 'named-only')).length === 1, String(checksOf(await loadPackDir(named, 'named-only')).length));
  }
  // --- a core rule code is a refusal code ------------------------------------
  // `lint-packs` used to carry a pack-level census of this: a check code that is a
  // core rule code and not in the shared vocabulary. Every core code is in it, so
  // the census could not fire. The invariant is stated here instead, once.
  {
    const { RULES } = await import('../src/rules.mjs');
    const { VOCABULARY } = await import('../src/vocabulary.mjs');
    const missing = RULES.map((r) => r.code).filter((c) => !VOCABULARY.includes(c));
    check('every core rule code is in the shared refusal vocabulary', missing.length === 0, missing.join(', '));
    check('the core registry is not empty', RULES.length >= 10, String(RULES.length));
  }

  // --- every refusal the CLI emits is named by a test ------------------------
  // A code that no test names can stop firing with the battery green: the four
  // above were in exactly that state, and one of them could not fire at all.
  {
    const src = readFileSync(CLI, 'utf8');
    const emitted = [...new Set([...src.matchAll(/code: '([a-z][a-z-]*)'/g)].map((m) => m[1]))];
    check("the census read the CLI's refusal codes", emitted.length >= 10, String(emitted.length));
    // This file's own assertions count, but the census block does not: it names
    // the codes it reads, so reading itself would answer itself.
    const mine = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('// --- every refusal the CLI emits')[0];
    const tests = [mine, ...readdirSync(join(ROOT, 'test'))
      .filter((n) => n.endsWith('.mjs') && n !== 'packs.mjs')
      .map((n) => readFileSync(join(ROOT, 'test', n), 'utf8'))].join('\n');
    const unnamed = emitted.filter((c) => !tests.includes(c));
    check('every refusal code the CLI emits is named by a test', unnamed.length === 0, unnamed.join(', '));
  }
} finally {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`\n  REFUSED: ${fails.length} of ${checks} pack check(s) failed.`);
  for (const f of fails) console.error(`    ${f}`);
  process.exit(1);
}
console.log(`  ${checks} pack check(s) honest.`);
