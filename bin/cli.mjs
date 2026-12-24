#!/usr/bin/env node
// tresridge CLI. Exit contract: 0 clean, 1 violations, 2 usage (SPEC section 8).

import { readFileSync, writeFileSync, existsSync, statSync, lstatSync, readdirSync } from 'node:fs';
import { resolve, isAbsolute, join, dirname, sep, relative } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readTree, rootProblem, readerProblem } from '../src/tres.mjs';
import { jsonReader } from '../src/json-reader.mjs';
import { lint, validateDeclaration, SCHEMA_VERSION } from '../src/lint.mjs';
import { inferFrom, diffDeclaration } from '../src/graph.mjs';
import { VOCABULARY } from '../src/vocabulary.mjs';
import { RULES } from '../src/rules.mjs';
import { collectPacks, checksOf, vocabularyOf, discoverPackTree, loadPackDir, censusIds, armedCoverageProblem, runArmedRow } from '../src/packs.mjs';

// A reader that closes the pipe first (`tresridge rules | head`) is not a crash.
// Node turns the write into an uncaught EPIPE and prints a stack banner over the
// answer the reader asked for; the answer was delivered, so the run exits 0.
const gone = (err) => {
  // `HALT` is `exit()`'s sentinel, and the real exit is already scheduled behind
  // the pipe's drain - exiting here would cut the payload it is waiting to send.
  if (err === HALT) return;
  if (err && err.code === 'EPIPE') process.exit(process.exitCode ?? 0);
  throw err;
};
// A write to a closed pipe throws synchronously where an async one emits, so both
// paths need the same answer: the reader left, and a stack banner is not a verdict.
process.on('uncaughtException', gone);
for (const stream of [process.stdout, process.stderr]) stream.on('error', gone);

const USAGE = `tresridge - the .tres relation standard

  tresridge lint <tree> [--decl <file>] [--rules <module>] [--reader <module>] [--packs <dir>]... [--json] [--all]
  tresridge graph <tree> [--decl <file>] [--out <file>] [--against <file>] [--reader <module>] [--json] [--force]
  tresridge doctor <tree> [--decl <file>] [--rules <module>] [--reader <module>] [--packs <dir>]... [--json]
  tresridge rules [--json]                # the refusal vocabulary this lint carries
  tresridge lint-packs [<packs-dir>] [--deep] [--json]   # check packs against the spec

  lint     every declared edge resolves; no undeclared _id; no cycles
  graph    infer a first-draft declaration from the tree (writes a draft)
  doctor   lint + graph residue + a summary of what needs declaring
  rules    list the refusal vocabulary (spec/refusals.json), one source

  <tree> is the TREE ROOT: the directory whose children are family directories
  (SPEC section 1). Passing a directory above or below it is refused, not guessed at.

  --decl <file>     the declaration (default: <tree>/relations.json, then ./relations.json)
  --rules <module>  a host extension module exporting { rules: [...] }.
                    A rule whose code the vocabulary does not carry is refused.
  --reader <module> a host reader module exporting { reader: { walk, parse } },
                    for a tree whose records are not .tres. walk(root) returns
                    record paths; parse(file) returns { id, idDeclared, fields,
                    nested, unparseable }. A bare 'json' names the reader this
                    package ships. Default: the built-in .tres reader.
  --packs <dir>     a packstruct pack dir, or a packs root whose children are
                    packs (SPEC v1). Repeatable. A pack carries its own
                    vocabulary, so its codes are merged before its rules run.
                    A pack declaring \"requires\" the run root does not provide is
                    skipped by name, never silently.

    --json            the full result as JSON (unbounded - a machine reads it)
    --all             print every finding. Without it the list is capped at 20 per
                      code and the rest are counted: a 10k-record tree can carry
                      thousands of findings, and a wall of text hides the count.

    Exit: 0 clean, 1 violations, 2 usage.`;

const HALT = Symbol('halt');

/**
 * Exit with `code` once stdout has drained.
 *
 * `process.exit()` does not wait for a pipe, and a pipe is how every host reads this
 * tool: `--json` over `spawnSync` was cut off mid-string at ~146KB, so the caller's
 * `JSON.parse` failed on a payload the tool had produced in full. A verdict is the
 * product here, so it leaves whole or not at all.
 */
function exit(code) {
  process.exitCode = code;
  if (process.stdout.writableLength === 0) process.exit(code);
  // The empty write queues behind everything already buffered; its callback fires
  // when the pipe has taken it all.
  process.stdout.write('', () => process.exit(code));
  // `process.exit` above is DEFERRED while the pipe drains, so without this the call
  // RETURNS and the caller falls through into the next command's block. A 289KB `--json`
  // verdict did exactly that and appended "unknown command: lint" to its own payload.
  // Throwing stops the caller; the guard at the bottom of this file ignores the sentinel.
  throw HALT;
}

const argv = process.argv.slice(2);
const cmd = argv[0];
const treeArg = argv[1];
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const has = (name) => argv.includes(name);

// The flags each command reads. An unknown flag used to be ignored outright:
// `lint tree --decll x` ran clean against the default declaration, which is the
// one failure a gate must never have, and `--decl` with no value fell back to the
// default the same way. Both are usage errors (SPEC section 8), refused by name.
const COMMAND_FLAGS = {
  lint: ['--decl', '--rules', '--reader', '--packs', '--json', '--all', '--help', '-h'],
  graph: ['--decl', '--out', '--against', '--reader', '--json', '--force', '--help', '-h'],
  doctor: ['--decl', '--rules', '--reader', '--packs', '--json', '--all', '--help', '-h'],
  rules: ['--json', '--help', '-h'],
  'lint-packs': ['--deep', '--json', '--help', '-h'],
};
const VALUE_FLAGS = new Set(['--decl', '--rules', '--reader', '--packs', '--out', '--against']);
function checkFlags(command) {
  const allowed = COMMAND_FLAGS[command];
  if (!allowed) return;
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('-')) continue;
    if (!allowed.includes(token)) {
      // `--decl=x` is the spelling every sibling tool accepts, so "unknown flag
      // --decl=relations.json" reads as if `--decl` were not a flag at all.
      const eq = token.indexOf('=');
      const name = eq > 0 ? token.slice(0, eq) : token;
      if (eq > 0 && allowed.includes(name)) {
        fail('usage', `${name} takes its value as \`${name} <value>\`, not \`${name}=<value>\``, { hints: [`${command} takes: ${allowed.join(' ')}`] });
      }
      fail('usage', `unknown flag ${token} for ${command}`, { hints: [`${command} takes: ${allowed.join(' ')}`] });
    }
    if (VALUE_FLAGS.has(token)) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) fail('flag-value-missing', `${token} needs a value`);
      // An empty value is an unset variable in the caller's shell, and every
      // reader of these flags treats "" as "not given": `--decl ""` ran against
      // the default declaration, which is a verdict over a file nobody named.
      if (next === '') fail('flag-value-missing', `${token} needs a value, and "" is not one - an empty value is an unset variable, not a request`);
      i += 1;
    }
  }
}

/**
 * Fail, in whichever channel the caller asked for.
 *
 * `--json` printed NOTHING on every failure path: the message went to stderr and
 * stdout stayed empty, so a host doing `JSON.parse(stdout)` got a parse error where
 * the spec promises a refusal code (SPEC section 8: "a host reading `--json` sees the
 * code"). Only success paths were machine-readable, which is backwards for a CI gate.
 *
 * The payload carries the same facts the text mode prints - `code`, `detail`, `hints`
 * - plus `exit`, so a host can branch on one object. `code` is the refusal code when
 * there is one (`not-a-tree-root`, `empty-tree`), else a usage code naming the class.
 * The text line still goes to stderr so nothing that greps it today breaks.
 */
function fail(code, detail, { exitCode = 2, hints = [] } = {}) {
  if (has('--json')) {
    console.log(JSON.stringify({ ok: false, exit: exitCode, error: { code, detail, hints } }, null, 2));
  }
  console.error(code ? `tresridge: ${code}: ${detail}` : `tresridge: ${detail}`);
  for (const h of hints) console.error(`  try: ${h}`);
  exit(exitCode);
}

/**
 * A declaration that parses but does not VALIDATE is exit 1, not 2 (SPEC section 8:
 * "the declaration is malformed content, which is a finding about what you handed the
 * tool, not a failure to run"). `--json` reports those findings as data, one row per
 * defect, so a host gets the same list the DECL lines carry.
 */
function failDeclaration(errors) {
  if (has('--json')) {
    console.log(JSON.stringify({
      ok: false,
      exit: 1,
      error: { code: 'declaration-invalid', detail: `${errors.length} declaration defect(s)` },
      // A shape defect is not a vocabulary refusal, so it is NOT dressed as one: no
      // `violations[]` row with an invented code. It is reported under its own key,
      // which keeps `violations` meaning "findings about records".
      declarationErrors: errors,
    }, null, 2));
  }
  for (const e of errors) console.error(`  DECL ${e}`);
  exit(1);
}

if (!cmd || cmd === '--help' || cmd === '-h') { console.log(USAGE); exit(cmd ? 0 : 2); }
// `lint --help` used to treat the flag as the tree and answer `tree-not-found`.
if (has('--help') || has('-h')) { console.log(USAGE); exit(0); }

// The verb is judged before anything reads a path. `frobnicate` alone said
// "frobnicate needs a tree path", `frobnicate nowhere` said tree-not-found, and
// `frobnicate <a directory above the root>` said not-a-tree-root: the documented
// `unknown-command` code was reachable only when the typo happened to carry a
// valid tree root, so a host branching on it missed every other spelling of the
// same mistake. COMMAND_FLAGS is the verb list, and it already existed here.
if (!Object.hasOwn(COMMAND_FLAGS, cmd) && cmd !== '--version' && cmd !== '-v') {
  fail('unknown-command', `unknown command: ${cmd}`, { hints: ['run `tresridge --help` for usage'] });
}
checkFlags(cmd);

// Every command takes at most one positional, and nothing reads argv[2]: an
// extra path was dropped without a word, so `lint tree typo` judged `tree` and
// `rules whatever` judged nothing at all. The count is taken over the tokens no
// flag claims - a `--decl x` value is a flag's, not a path.
function positionals() {
  const out = [];
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('-')) { if (VALUE_FLAGS.has(token)) i += 1; continue; }
    out.push(token);
  }
  return out;
}
const args = positionals();
const maxPositional = cmd === 'rules' ? 0 : 1;
if (args.length > maxPositional) {
  fail('usage', maxPositional === 0
    ? `${cmd} takes no path, got ${args.length}`
    : `${cmd} takes one path, got ${args.length}: ${args.map((a) => JSON.stringify(a)).join(', ')}`,
  { hints: [`run \`tresridge --help\` for usage`] });
}

/**
 * Print findings, capped per code unless `--all`.
 *
 * A 10k-record tree can carry thousands of findings, and printing all of them is
 * how a real problem hides: the reader scrolls past 5,000 identical `dangling-ref`
 * lines and never sees the one `unparseable-record` at the end. The cap is per
 * CODE rather than global, so every distinct refusal still appears at least once -
 * truncation can never hide a kind of problem, only the repetition of one.
 */
const printFindings = (rows, label, lineOf) => {
  if (has('--all')) { for (const r of rows) console.log(lineOf(r)); return; }
  const byCode = new Map();
  for (const r of rows) {
    if (!byCode.has(r.code)) byCode.set(r.code, []);
    byCode.get(r.code).push(r);
  }
  for (const [code, group] of byCode) {
    for (const r of group.slice(0, 20)) console.log(lineOf(r));
    if (group.length > 20) console.log(`  ... ${group.length - 20} more ${code} (--all to print every one)`);
  }
};

// The version is read from package.json, never restated: a hand-copied literal
// is a second source that drifts silently from the one npm publishes.
if (cmd === '--version' || cmd === '-v') {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  console.log(pkg.version);
  exit(0);
}

// `rules` reads only the vocabulary - it needs no tree.
if (cmd === 'rules') {
  if (has('--json')) { console.log(JSON.stringify({ schemaVersion: 1, codes: VOCABULARY, count: VOCABULARY.length }, null, 2)); }
  else {
    console.log(`tresridge rules: ${VOCABULARY.length} refusal codes (spec/refusals.json)`);
    for (const c of VOCABULARY) console.log(`  ${c}`);
  }
  exit(0);
}

// `lint-packs` judges a packs tree, not a .tres tree, so it runs before the
// tree guard. It is the author-time gate: the same checks `packstruct lint`
// reports, read from the same loader the run path uses.
if (cmd === 'lint-packs') {
  // An explicit argument resolves against the CWD (that is what a relative path means);
  // the DEFAULT resolves against the PACKAGE, because the packs ship inside it. Resolving
  // the default against the cwd meant `lint-packs` only worked from this repo's root and
  // failed from a consumer's project with "packs dir not found: packs/public" - even
  // though the packs were installed at node_modules/tresridge/packs/public.
  // The path may sit anywhere after the command: `lint-packs --deep packs` used to
  // read argv[1] only, so a trailing path was dropped and the run judged the
  // package's own packs while reporting green about a directory nobody named.
  const explicit = args.length === 1;
  const dirArg = explicit ? args[0] : 'packs/public';
  const dir = isAbsolute(dirArg) ? dirArg
    : explicit ? resolve(process.cwd(), dirArg)
      : fileURLToPath(new URL('../packs/public', import.meta.url));
  if (!existsSync(dir)) fail('packs-not-found', `${dirArg} does not exist`, { hints: [`looked in ${dir}`] });
  const deep = has('--deep');
  const violations = [];
  const warnings = [];
  const armedRuns = [];
  let checked = 0;
  const seen = new Map();
  // A directory that holds files but no `pack.json` is not a pack, so nothing in
  // it is linted - and a typo in the manifest name made a whole pack vanish from a
  // green run. `discoverPackTree` already collects those; the list was discarded.
  const selfIsPack = existsSync(join(dir, 'pack.json'));
  const { dirs, empty } = selfIsPack ? { dirs: [dir], empty: [] } : discoverPackTree(dir);
  const found = dirs.length;
  const unpackaged = [];
  for (const e of empty) {
    let holds;
    try { holds = readdirSync(e, { withFileTypes: true }).filter((x) => x.isFile() && !/^readme(\..*)?$/i.test(x.name)); } catch { continue; }
    if (holds.length) unpackaged.push({ dir: relative(dir, e).split(sep).join('/') || '.', files: holds.map((x) => x.name).sort() });
  }
  for (const d of dirs) {
    const name = d.split('/').pop();
    let pack;
    try {
      pack = await loadPackDir(d, `packs/${name}`);
    } catch (err) {
      violations.push({ pack: name, code: 'manifest', detail: err.message });
      continue;
    }
    checked++;
    if (seen.has(pack.name)) {
      violations.push({ pack: pack.name, code: 'name-collision', detail: `also declared by ${seen.get(pack.name)}` });
    }
    seen.set(pack.name, d);
    const checks = checksOf(pack);
    // Armed coverage is judged even when the pack declares no checks: a
    // declaration naming a row that does not ship is its own defect (SPEC
    // section 8.6), and hiding it behind the no-checks refusal would bury it.
    if (deep) {
      const armed = pack.spec.armedCoverage;
      if (armed !== undefined) {
        // Containment is resolved, not read lexically: a link inside the pack
        // that points out of it is not the pack's own row (the same containment
        // packstruct applies, and the same one this host applies to its paths).
        const problem = armedCoverageProblem(pack.dir, String(armed));
        if (problem) {
          violations.push({ pack: pack.name, code: 'armed-coverage', detail: `armedCoverage ${problem}` });
        } else {
          // The declaration is a claim only the host can honor: packstruct
          // confirms the file ships and never runs it. `--deep` runs it.
          const run = runArmedRow(pack.dir, String(armed));
          // One line, bounded: a row that prints a megabyte on one line is one
          // line, and echoing it whole turns a lint into a flood.
          const said_lines = run.stdout.trim().split('\n').filter(Boolean).slice(-3).map((l) => (l.length > 160 ? `${l.slice(0, 160)}...` : l));
          armedRuns.push({ pack: pack.name, row: String(armed), ok: run.ok, status: run.status, bytes: run.bytes, clipped: run.clipped, stdout: said_lines });
          if (!run.ok) {
            const why = run.timedOut ? 'timed out'
              : run.overflow ? `printed more than its ${Math.round(run.maxBuffer / (1024 * 1024))} MB output buffer`
              : run.error ? run.error
              : run.signal ? `was killed by ${run.signal}`
              : `exited ${run.status}`;
            // The first line of the row's own output, not the last: a thrown
            // Error prints its message first and its stack after, and the stack
            // is not the reason.
            const lines = (run.stderr || run.stdout || '').split('\n').map((l) => l.trim()).filter(Boolean);
            // Node prints the file location and a caret before the thrown
            // Error's own message, so the message is the first line shaped
            // like one; failing that, the first line there is.
            const said = lines.find((l) => /^[\w$]*(Error|Exception)\b/.test(l)) ?? lines[0];
            violations.push({ pack: pack.name, code: 'armed-run', detail: `armedCoverage row ${JSON.stringify(String(armed))} ${why}${said ? `: ${said.slice(0, 200)}` : ''} - a row that does not run does not arm` });
          }
        }
      }
    }
    if (!checks.length) {
      violations.push({ pack: pack.name, code: 'no-checks', detail: 'entry exposes no checks[] - a check-profile pack must declare at least one' });
      continue;
    }
    let vocab = [];
    try {
      vocab = vocabularyOf(pack);
    } catch (err) {
      violations.push({ pack: pack.name, code: 'vocabulary', detail: err.message });
      continue;
    }
    // A check may not invent a code: it must be in the pack's own vocabulary, or
    // the shared one. This is the pack-level twin of the host `unknown-rule` law.
    for (const c of checks) {
      if (typeof c.code !== 'string' || !c.code) {
        violations.push({ pack: pack.name, code: 'check-code', detail: `a check carries no code: ${JSON.stringify(c.code)}` });
      } else if (!vocab.includes(c.code) && !VOCABULARY.includes(c.code)) {
        violations.push({ pack: pack.name, code: 'unknown-rule', detail: `check code ${JSON.stringify(c.code)} is in neither the pack vocabulary nor the shared one` });
      }
    }
    const adds = Array.isArray(pack.spec.adds) ? pack.spec.adds : [];
    for (const code of adds) {
      if (!vocab.includes(code)) warnings.push({ pack: pack.name, code: 'adds-undeclared', detail: `"adds" names ${JSON.stringify(code)} but the vocabulary does not carry it` });
    }
    if (deep) {
      // The host-library census: a pack may not re-use a code the core registry
      // already owns. Re-using one would silently redefine a standing refusal,
      // which is the one thing a pack may never do (SPEC section 12).
      const coreCodes = new Set(RULES.map((r) => r.code));
      for (const c of checks) {
        if (coreCodes.has(c.code) && !VOCABULARY.includes(c.code)) {
          violations.push({ pack: pack.name, code: 'id-library-collision', detail: `check code ${JSON.stringify(c.code)} is already a core rule code` });
        }
      }
      const ids = censusIds(pack);
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
      if (dupes.length) violations.push({ pack: pack.name, code: 'id-duplicate', detail: `duplicate check ids: ${[...new Set(dupes)].join(', ')}` });
    }
  }
  for (const u of unpackaged) {
    warnings.push({ pack: u.dir, code: 'unpackaged', detail: `holds ${u.files.length === 1 ? u.files[0] : `${u.files.length} files (${u.files.slice(0, 3).join(', ')}${u.files.length > 3 ? ', ...' : ''})`} but no pack.json - not a pack, so nothing in it was linted` });
  }
  if (has('--json')) {
    console.log(JSON.stringify({ schemaVersion: 1, packsChecked: checked, packsFound: found, packsSkipped: unpackaged.length, deep, violations, warnings, armed: armedRuns }, null, 2));
  } else {
    // `checked` counts packs that loaded, so a root whose only pack has a broken
    // manifest printed "0 pack(s) checked" beside its violation - a count that
    // reads as "nothing to see" next to a FAIL.
    const counted = checked === found ? `${checked} pack(s) checked` : `${checked} of ${found} pack(s) checked`;
    const skipped = unpackaged.length ? `, ${unpackaged.length} dir(s) hold no pack.json` : '';
    console.log(`tresridge lint-packs${deep ? ' --deep' : ''}: ${counted}${skipped} in ${dirArg}`);
    for (const a of armedRuns) {
      const verdict = a.status === null ? 'did not exit' : `exit ${a.status}`;
      const said = a.stdout.length ? `: ${a.stdout[a.stdout.length - 1]}` : ' - the row printed nothing';
      console.log(`  ARMED ${a.pack} ${a.row} (${verdict}, ${a.bytes} byte(s)${a.clipped ? `, ${a.clipped} clipped` : ''})${said}`);
    }
    for (const w of warnings) console.log(`  WARN  ${w.pack} [${w.code}]: ${w.detail}`);
    for (const v of violations) console.log(`  FAIL  ${v.pack} [${v.code}]: ${v.detail}`);
    console.log(`  ${violations.length} violation(s), ${warnings.length} warning(s)`);
  }
  exit(violations.length ? 1 : 0);
}

if (!treeArg || treeArg.startsWith('-')) fail('usage', `${cmd} needs a tree path`, { hints: ['run `tresridge --help` for usage'] });

const root = resolve(process.cwd(), treeArg);
if (!existsSync(root)) fail('tree-not-found', `${treeArg} does not exist`);

// The declaration default is the tree's OWN relations.json before the cwd's: the
// declaration is the tree's artifact (SPEC section 1), so `doctor data/` must find
// `data/relations.json` from anywhere.
function resolveDecl(spec) {
  if (spec) {
    const p = isAbsolute(spec) ? spec : resolve(process.cwd(), spec);
    return { path: p };
  }
  for (const p of [join(root, 'relations.json'), resolve(process.cwd(), 'relations.json')]) {
    if (existsSync(p)) return { path: p };
  }
  return { path: join(root, 'relations.json') };
}
const declPath = resolveDecl(flag('--decl')).path;
// A field the declaration names is answered: `graph`'s residue and `doctor`'s
// "needs declaring" both count what is still open, never what is already law.
const declaredFieldNames = (decl) => new Set((decl.edges || []).map((e) => `${e.family}.${String(e.field).replace(/\[\]/g, '')}`));

/**
 * Read a declaration, naming the file when it is not JSON.
 *
 * `JSON.parse` reports a position and nothing else, so a malformed declaration - the
 * one file every command needs - failed with `Expected double-quoted property name in
 * JSON at position 22` and no path to open. The declaration is the contract; the
 * message has to say which contract.
 */
function readDeclaration(path) {
  // A declaration is a file. A FIFO here made every verb that needs the contract
  // block before printing anything - `lint` on a tree whose `relations.json` was
  // a pipe never returned.
  let st
  try { st = statSync(path) } catch { st = null }
  if (st && !st.isFile()) fail('declaration-unparseable', `declaration ${path} is not a regular file - a declaration is a file this tree carries`)
  const raw = readFileSync(path, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
      fail('declaration-unparseable', `declaration ${path} is not valid JSON: ${err.message}`);
  }
}


// The extension surface: a host module exporting { rules: [...] }. Loaded by
// absolute path (never a bare specifier), and only ever ADDED to the registry.
async function loadHostRules(spec) {
  if (!spec) return [];
  const p = isAbsolute(spec) ? spec : resolve(process.cwd(), spec);
  if (!existsSync(p)) fail('rules-not-found', `--rules module not found: ${spec}`);
  let mod;
  try {
    mod = await import(pathToFileURL(p).href);
  } catch (err) {
    // This load is outside the run's try/catch, so a throw escaped as a Node stack
    // trace under exit 1 - neither the refusal code nor the exit the contract names.
    fail('rules-invalid', `--rules module ${spec} failed to load: ${err.message}`, { hints: ['a module that throws on import adds no rule'] });
  }
  const rules = mod.rules ?? mod.default?.rules;
  // A module whose export is misspelled (`rule`, `Rules`, a default-only shape)
  // used to arm NOTHING and let the run continue at exit 0 - the host read a
  // green verdict as "my rules ran". The contract is one export, so a module
  // without it is refused by name.
  if (rules === undefined) {
    const named = [...Object.keys(mod).filter((k) => k !== 'default' && k !== 'rules'),
      ...Object.keys(mod.default || {}).filter((k) => k !== 'rules')];
    fail('rules-invalid', `--rules module exports no rules array (it exports: ${named.length ? named.join(', ') : 'nothing'})`,
      { hints: ['the contract is { rules: [...] } - a module with no rules array adds no rule'] });
  }
  if (!Array.isArray(rules)) fail('rules-invalid', '--rules module must export { rules: [...] }');
  return rules;
}
const hostRules = await loadHostRules(flag('--rules'));
const rulesSpec = flag('--rules');

// Readers that ship with the package. `.tres` is the default; `json` is the format
// most hosts actually keep their records in, and it is a record tree the moment the
// values carry their quotes (which is what this reader does).
const BUILTIN_READERS = { json: jsonReader };

// The transport seam: a host module exporting { reader: { walk, parse } }. The `.tres`
// reader is the built-in default, so this only ever REPLACES the walk/parse pair -
// families, ids, edges and every rule stay format-independent.
async function loadReader(spec) {
  if (!spec) return undefined;
  // A shipped reader is named, not pathed: the seam used to require every host to
  // write the same module, and the one they wrote drifted from the contract. A bare
  // name that matches a built-in resolves here; anything else stays a module path.
  if (BUILTIN_READERS[spec]) return BUILTIN_READERS[spec];
  const p = isAbsolute(spec) ? spec : resolve(process.cwd(), spec);
    if (!existsSync(p)) fail('reader-not-found', `--reader module not found: ${spec}`);
  let mod;
  try {
    mod = await import(pathToFileURL(p).href);
  } catch (err) {
    fail('reader-invalid', `--reader module ${spec} failed to load: ${err.message}`, { hints: ['a reader that throws on import cannot walk or parse anything'] });
  }
  const bad = readerProblem(mod);
    if (bad) fail('reader-invalid', `--reader module ${bad}`);
  return mod.reader || mod.default;
}
const reader = await loadReader(flag('--reader'));

// The pack surface (packstruct SPEC v1): a pack is a dir with pack.json, or a
// packs root whose children are packs. A pack's checks ARE rules, and its
// vocabulary is merged before its rules are judged - a pack may not invent a
// code either. `--packs` is repeatable.
function packSpecs() {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== '--packs') continue;
    const v = argv[i + 1];
      if (!v || v.startsWith('-')) fail('flag-value-missing', '--packs needs a directory');
    out.push(v);
  }
  return out;
}

async function loadPacks() {
  const specs = packSpecs();
  if (!specs.length) return { rules: [], vocabulary: [], packs: [], skipped: [], notPacks: [] };
  const rules = [];
  const vocabulary = [];
  const packs = [];
  const skipped = [];
  const notPacks = [];
  for (const spec of specs) {
    const abs = isAbsolute(spec) ? spec : resolve(process.cwd(), spec);
      if (!existsSync(abs)) fail('packs-not-found', `--packs path not found: ${spec}`);
    // A dir that carries pack.json is one pack; otherwise it is a packs root.
    const isOnePack = existsSync(join(abs, 'pack.json'));
    const result = isOnePack
      ? await collectPacks({ specs: [abs] })
      : await collectPacks({ root: abs });
    for (const pack of result.packs) {
      const codes = vocabularyOf(pack);
      vocabulary.push(...codes);
      const checks = checksOf(pack);
      if (!checks.length) {
          fail('pack-empty', `pack ${pack.name}: entry exposes no checks[] - a check-profile pack must declare at least one`);
      }
      for (const c of checks) rules.push({ ...c, pack: pack.name });
      packs.push({ name: pack.name, version: pack.spec.version, checks: checks.length, source: pack.source });
    }
    skipped.push(...result.skipped);
    notPacks.push(...(result.notPacks || []));
  }
  return { rules, vocabulary, packs, skipped, notPacks };
}

// `loadPacks` reads files the host named, so it throws. Left at top level a throw
// was an uncaught exception: a stack trace on stderr and exit 1, which is the code
// for "violations found" - a usage problem reported as a verdict over the tree.
let packLoad;
try {
  packLoad = await loadPacks();
} catch (err) {
  fail('packs-invalid', err.message, { hints: ['--packs takes a pack dir (a pack.json inside) or a packs root whose children are packs'] });
}

// The usage text promises a pack is "skipped by name, never silently", and the
// loader returns the skips - but nothing printed them, so `--packs` over a dir
// whose packs were all irrelevant was a silent green. Loaded packs are named too:
// a run that armed no rule must be distinguishable from one that armed three.
const packReport = () => ({
  loaded: packLoad.packs.map((p) => ({ name: p.name, version: p.version, checks: p.checks })),
  skipped: packLoad.skipped.map((s) => ({ name: s.name, reason: s.reason, detail: s.detail })),
  notPacks: packLoad.notPacks.map((n) => ({ name: n.name, dir: n.dir })),
});
const printPackReport = () => {
  const { loaded, skipped, notPacks } = packReport();
  if (!loaded.length && !skipped.length && !notPacks.length && !packSpecs().length) return;
  if (!loaded.length && !skipped.length) {
    // `--packs` was given and armed nothing. A grouping directory (`packs/public/`)
    // or a path one level off used to be a silent green: no pack, no rule, no word.
    const why = notPacks.length ? `no pack.json in ${notPacks.map((n) => n.name).join(', ')}` : 'no pack.json found';
    console.log(`  packs: none loaded - ${why}`);
    return;
  }
  if (loaded.length) {
    console.log(`  packs: ${loaded.map((p) => `${p.name}@${p.version} (${p.checks} check${p.checks === 1 ? '' : 's'})`).join(', ')}`);
  }
  for (const s of skipped) console.log(`  pack skipped: ${s.name} (${s.reason}) - ${s.detail}`);
};
// `--rules` arming zero rules is reported the way `--packs` arming none is:
// the run still happens (an empty list may be a scaffold), but the host is told
// that nothing of theirs ran.
const printRulesReport = () => {
  if (!rulesSpec) return;
  const n = hostRules.length;
  console.log(n ? `  rules: ${n} from ${rulesSpec}` : `  rules: none from ${rulesSpec} (the module exports an empty list)`);
};
const packVocab = packLoad.vocabulary;
const mergedVocabulary = packVocab.length ? [...VOCABULARY, ...packVocab.filter((c) => !VOCABULARY.includes(c))] : VOCABULARY;
const lintOpts = { vocabulary: mergedVocabulary, extraRules: [...hostRules, ...packLoad.rules] };

// SPEC section 8: a `--rules` module naming a code the vocabulary does not carry is a USAGE
// error (exit 2), not a finding. The host's contract is what is wrong, not the corpus, so the
// run must not report a verdict over a tree it never judged. Pack checks are exempt: a pack
// DECLARES its vocabulary, so a mismatch there is a finding about the pack.
for (const r of hostRules) {
  if (!mergedVocabulary.includes(r.code)) {
    fail('rules-invalid', `--rules module names a code the vocabulary does not carry: ${JSON.stringify(r.code)}`,
      { hints: ['a host rule may ADD findings, never invent a code'] });
  }
}

try {
  // Read the tree once, then hold it to the contract root. A root above or below the
  // tree root reads as a plausible tree and yields a useless graph (0 edges, or one
  // "family" per file), so it is a usage refusal, never a silent pass.
  const tree = readTree(root, { reader, exclude: [declPath] });
  const rootErr = rootProblem(tree, root);
  if (rootErr) fail(rootErr.code, rootErr.detail, { hints: rootErr.hints });

  if (cmd === 'lint') {
    if (!existsSync(declPath)) fail('declaration-not-found', `declaration not found: ${declPath}`, { hints: ['run `tresridge graph` to draft one'] });
    const decl = readDeclaration(declPath);
    const declErrors = validateDeclaration(decl, { vocabulary: mergedVocabulary });
    if (declErrors.length) {
      failDeclaration(declErrors);
    }
    const result = lint(tree, decl, lintOpts);
    const packs = packReport();
    if (has('--json')) {
      // Only when --packs was given: the no-packs verdict keeps the shape every
      // consumer already parses.
      if (packs.loaded.length || packs.skipped.length || packs.notPacks.length || packSpecs().length) result.packs = packs;
      if (rulesSpec) result.rules = { module: rulesSpec, count: hostRules.length };
      console.log(JSON.stringify(result, null, 2));
    }
    else {
      console.log(`tresridge lint: ${result.families} families, ${result.records} records, ${result.edges} edges`);
      printRulesReport();
      printPackReport();
        // The arrow points at a target. A warning with a field and no target
        // (`baseline-unmatched`) printed `-> ""`, which reads as a ref that resolved
        // to the empty string, and dropped the detail - the sentence that says to
        // retire the row.
        printFindings(result.warnings, 'WARN', (w) => {
          if (!w.field) return `  WARN  ${w.code}  ${w.record}  ${w.detail}`;
          if (w.target === undefined || w.target === null || w.target === '') return `  WARN  ${w.code}  ${w.record} .${w.field}  ${w.detail}`;
          return `  WARN  ${w.code}  ${w.record} .${w.field} -> "${w.target}"`;
        });
        printFindings(result.violations, 'FAIL', (v) => `  FAIL  ${v.code}  ${v.record}${v.field ? ' .' + v.field : ''}  ${v.detail}`);
      console.log(`  ${result.violations.length} violation(s), ${result.warnings.length} warning(s)`);
    }
    exit(result.violations.length ? 1 : 0);
  }

  if (cmd === 'graph') {
    const { declaration, residue } = inferFrom(tree);
      const against = flag('--against');
      // `probable` is the adoption on-ramp: "references you have not named yet". A field
      // the declaration ALREADY names is answered, so leaving it on the list makes the
      // list permanent - a host adopting the tool sees the same rows forever, and
      // answering one never shortens it. Filter against the declaration actually in
      // force (an explicit `--against` wins, else the resolved default), never against a
      // fresh inference, which by construction names every field it can.
      const knownPath = against
        ? (isAbsolute(against) ? against : resolve(process.cwd(), against))
        : declPath;
      // Kept SEPARATE from `residue.probable`: the diff needs the unfiltered list (a
      // declared probable field is the ANSWER to a residue row, so the drift gate must
      // still see the row to exempt it). Only the REPORT shrinks.
      let reportable = residue.probable || [];
      // `undeclared` is answered by the declaration in exactly the same way: a field
      // the declaration names does not need declaring. It was reported unfiltered, so
      // a tree whose declared field carries values that name nothing (a dangling ref,
      // which `lint` reports as `dangling-ref`) was told the field needed declaring -
      // and following that advice adds a duplicate edge.
      let openUndeclared = residue.undeclared || [];
      if (existsSync(knownPath)) {
        const known = readDeclaration(knownPath);
        // The declaration is read RAW here (it may be the draft target, not a lint
        // input), so validate it before dereferencing `edges`. Without this a
        // hand-edited declaration turns a named shape refusal into a raw TypeError.
        const knownErrors = validateDeclaration(known, { vocabulary: mergedVocabulary });
        if (knownErrors.length) {
          failDeclaration(knownErrors);
        }
        const named = declaredFieldNames(known);
        if (residue.probable) reportable = residue.probable.filter((p) => !named.has(`${p.family}.${p.field}`));
        openUndeclared = (residue.undeclared || []).filter((u) => !named.has(`${u.family}.${u.field}`));
      }
      if (against) {
        const againstPath = isAbsolute(against) ? against : resolve(process.cwd(), against);
        if (!existsSync(againstPath)) fail('declaration-not-found', `--against declaration not found: ${against}`);
        const decl = readDeclaration(againstPath);
        const { added, removed, changed, invisible } = diffDeclaration(declaration, decl, residue, tree);
        if (has('--json')) {
          console.log(JSON.stringify({ added, removed, changed, invisible }, null, 2));
        } else {
          for (const e of added) console.log(`  + ${e.family}.${e.field} -> ${JSON.stringify(e.target)} (${e.kind})`);
          for (const e of removed) console.log(`  - ${e.family}.${e.field} -> ${JSON.stringify(e.target)} (${e.kind})`);
          for (const e of changed) console.log(`  ~ ${e.family}.${e.field}: declared ${JSON.stringify(e.declared.target)} (${e.declared.kind}), inferred ${JSON.stringify(e.inferred.target)} (${e.inferred.kind})`);
          for (const e of invisible) console.log(`  ? ${e.family}.${e.field} -> ${JSON.stringify(e.target)} (${e.kind}) - declared, and the field is still in the tree; the naming rule cannot see it, so it is not drift`);
          console.log(`tresridge graph --against: ${added.length} added, ${removed.length} removed, ${changed.length} changed, ${invisible.length} not inferable`);
        }
        exit(added.length || removed.length || changed.length ? 1 : 0);
      }
    // SPEC section 8: "`graph` writes one" - the verb's product IS the declaration
    // file. Without `--out` it wrote nothing at all: 96 bytes of summary on stdout and
    // no draft, so a user ran `tresridge graph data`, saw success, and found no file.
    //
    // The default target is the tree's own `relations.json` (the declaration is the
    // tree's artifact, SPEC section 1). An EXISTING declaration is never overwritten:
    // that file may be hand-edited - the whole point of `--against` is that a human
    // decided it - so clobbering it silently would destroy exactly the work the tool
    // protects. `--out` is the explicit way to choose a path.
    //
    // `--json` does NOT write: a machine read is a QUERY, and a query that mutates the
    // tree it read is a surprise a host cannot see. A host that wants both passes
    // `--out`. The write belongs to the human on-ramp, which is who the help text's
    // "(writes a draft)" addresses.
    const out = flag('--out');
    const outPath = out
      ? (isAbsolute(out) ? out : resolve(process.cwd(), out))
      : join(root, 'relations.json');
    // The DEFAULT never overwrites an existing declaration: that file may be
    // hand-edited, and the whole point of `--against` is that a human decided it.
    // An explicit `--out` used to always write, so `graph data --out
    // data/relations.json` replaced the law with a draft - and a draft carries no
    // kind, no `required`, no decision inference cannot make. Writing the same
    // draft twice is still a no-op write (idempotent), and `--force` is the way to
    // mean it. The run still succeeds - inference did happen - and says plainly that
    // nothing was written, because a silent no-op is the defect being fixed here.
    const draft = JSON.stringify(declaration, null, 2) + '\n';
    // A draft is written to a file. `--out` may name a path outside the tree (the
    // hint below says "write it elsewhere"), but not a link and not a pipe: a
    // symlink carried the write to whatever it named - `--out out/g.json` with
    // `out/g.json -> /tmp/x` created `/tmp/x` and reported the draft written -
    // and a FIFO blocked the run with no output.
    // A link can also sit ABOVE the file: `--out outdir/g.json` with `outdir ->
    // /tmp/x` created `/tmp/x/g.json` and reported the draft written. Every
    // component is walked, and the first link is named.
    const linkInPath = (p) => {
      const parts = resolve(p).split(sep);
      let cur = parts[0] + sep;
      for (const part of parts.slice(1)) {
        cur = join(cur, part);
        let st;
        try { st = lstatSync(cur) } catch { return null }
        if (st.isSymbolicLink()) return cur;
      }
      return null;
    };
    const linked = linkInPath(outPath);
    if (linked) fail('graph-out-overwrites', `${linked} is a symlink - a draft is written to a file, not through a link`);
    const link = (() => { try { return lstatSync(outPath) } catch { return null } })();
    if (link) {
      const real = (() => { try { return statSync(outPath) } catch { return null } })();
      if (link.isSymbolicLink() || !real || !real.isFile()) {
        fail('graph-out-overwrites', `${outPath} is ${link.isSymbolicLink() ? 'a symlink' : 'not a regular file'} - a draft is written to a file, not through a link`);
      }
    }
    // A missing parent is a typo, not a reason to print a raw ENOENT from inside
    // `open`. The draft is not written anywhere until the directory is real.
    const parent = dirname(outPath);
    const parentStat = (() => { try { return statSync(parent) } catch { return null } })();
    if (!parentStat || !parentStat.isDirectory()) {
      fail('graph-out-overwrites', `${parent} is not a directory - a draft is written into a directory that exists`, { hints: [`create it: mkdir -p ${parent}`, 'or write the draft beside the tree: --out graph.json'] });
    }
    const existing = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
    if (out && existing !== null && existing !== draft && !has('--force')) {
      fail('graph-out-overwrites',
        `${outPath} already exists and the draft would replace it - a draft is a proposal, not the law: it carries no kind, no required, and no decision a human made`,
        { hints: [`write it elsewhere: --out <file>`, `diff the tree against it: --against ${outPath}`, `replace it deliberately: --force`] });
    }
    const exists = !out && existing !== null;
    const writes = !!out || (!has('--json') && !exists);
    if (writes) writeFileSync(outPath, draft);
    if (exists && !has('--json')) {
      console.error(`tresridge: ${outPath} already exists - the draft was NOT written`);
      console.error(`  try: --out <file> to write it elsewhere, or --against ${outPath} to diff the tree against it`);
    }
    // A machine cannot see stderr's "NOT written", and `--json` with `--out` DOES
    // write: the side effect is named in the data, so a host never has to guess
    // whether the draft it asked for exists.
    if (has('--json')) { console.log(JSON.stringify({ declaration, residue: { ...residue, undeclared: openUndeclared, probable: reportable }, written: writes ? outPath : null }, null, 2)); }
    else {
      console.log(`tresridge graph: ${tree.families.length} families, ${tree.records.length} records, ${declaration.edges.length} edges inferred`);
      console.log(`  residue: ${openUndeclared.length} field(s) need declaration`);
      for (const u of openUndeclared.slice(0, 20)) console.log(`    ${String(u.count).padStart(4)}  ${u.family}.${u.field}`);
      // A field the naming rule cannot see, whose values ARE ids elsewhere. Printed
      // because the alternative is a blank page: the on-ramp reported "0 edges, 0
      // residue" over a tree carrying 2,000 references (issue #22).
      const prob = reportable;
      if (prob.length) {
        console.log(`  probable: ${prob.length} field(s) look like references but are not *_id named`);
        for (const u of prob.slice(0, 20)) {
          // The ratio is the evidence: 1.00 means every distinct value names an id
          // elsewhere, 0.04 means one value coincides. Printing only the count would
          // make a coincidence look like a reference.
          console.log(`    ${String(u.count).padStart(4)}/${String(u.distinct).padEnd(4)} ${u.ratio.toFixed(2)}  ${u.family}.${u.field} -> ${u.targets.join('|')}`);
        }
        console.log('  (declare these by hand: ref/refs/nested if they are edges, literal if not)');
      }
      if (out) console.log(`  draft written: ${out}`);
    }
    exit(0);
  }

  if (cmd === 'doctor') {
    const { declaration, residue } = inferFrom(tree);
    // `doctor` is the verb a host runs FIRST, so a missing declaration cannot be a
    // clean exit: the summary would report zero violations over an unjudged tree.
    // That is the same silent pass the root guard exists to stop.
    if (!existsSync(declPath)) {
      fail('declaration-not-found', `declaration not found: ${declPath}`, { hints: ['run `tresridge graph --out <file>` to draft one'] });
    }
    const decl = readDeclaration(declPath);
    const declErrors = validateDeclaration(decl, { vocabulary: mergedVocabulary });
    if (declErrors.length) {
      failDeclaration(declErrors);
    }
    // Same rule as `graph`: what the declaration names is not open. Without it the
    // summary said "1 field needs declaring" next to "1 declared edge" - the same
    // field - and the 25 records behind it were `dangling-ref` violations, not
    // missing declarations.
    const named = declaredFieldNames(decl);
    const openUndeclared = (residue.undeclared || []).filter((u) => !named.has(`${u.family}.${u.field}`));
    const openProbable = (residue.probable || []).filter((p) => !named.has(`${p.family}.${p.field}`));
    const result = lint(tree, decl, lintOpts);
    if (has('--json')) {
      console.log(JSON.stringify({
        families: tree.families.length,
        records: tree.records.length,
        edgesInferred: declaration.edges.length,
        needsDeclaring: openUndeclared.length,
        probableDeclaring: openProbable.length,
        declaration: { path: declPath, edges: decl.edges.length },
        violations: result.violations,
        warnings: result.warnings,
      }, null, 2));
    } else {
      console.log(`tresridge doctor: ${tree.families.length} families, ${tree.records.length} records`);
      printPackReport();
      console.log(`  edges inferred:  ${declaration.edges.length}`);
      console.log(`  needs declaring: ${openUndeclared.length} field(s)`);
      const probN = openProbable.length;
            if (probN) console.log(`  probable refs:   ${probN} field(s) not *_id named (see \`graph\`)`);
      console.log(`  declared edges:  ${decl.edges.length}`);
      console.log(`  violations:      ${result.violations.length}`);
      console.log(`  warnings:        ${result.warnings.length}`);
      // A bare count is not actionable at 10k records: `violations: 5883` says
      // nothing about whether it is one broken family or every record in the tree.
      // The breakdown names each code and its worst family, so the next command is
      // obvious without re-running with --all.
      if (result.violations.length) {
        console.log('  by code:');
        const byCode = new Map();
        for (const v of result.violations) {
          if (!byCode.has(v.code)) byCode.set(v.code, []);
          byCode.get(v.code).push(v);
        }
        for (const [code, group] of byCode) {
          const fams = new Map();
          for (const v of group) {
            const f = v.record.split('/')[0];
            fams.set(f, (fams.get(f) || 0) + 1);
          }
          const worst = [...fams].sort((a, b) => b[1] - a[1]).slice(0, 3)
            .map(([f, n]) => `${f} (${n})`).join(', ');
          console.log(`    ${String(group.length).padStart(5)}  ${code}  - ${worst}`);
        }
        console.log('  run `tresridge lint <tree> --all` for every finding, or --json for the machine read');
      }
    }
    exit(result.violations.length ? 1 : 0);
  }

} catch (err) {
  // A stack overflow used to surface here as a bare `Maximum call stack size exceeded`
  // under exit 2, naming neither the tree nor the field. The cycle walk is iterative now,
  // so this is a guard for whatever comes next: name the phase and keep the code.
  // `HALT` means `exit()` already reported and scheduled the real exit.
  // A host module that throws is the host's bug, and `internal-error` tells a
  // reader to file one against this tool. The module names its own code.
  if (err === HALT) {
    // `exit()` already reported and scheduled the real exit.
  } else if (err && err.code === 'EPIPE') {
    // `rules | head` closes the pipe mid-listing: the reader has its answer, and
    // reporting EPIPE as a usage code would name a refusal that never happened.
    process.exit(process.exitCode ?? 0);
  } else {
    fail(err && err.code ? err.code : 'internal-error', err.message);
  }
}
