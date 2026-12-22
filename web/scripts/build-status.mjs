/**
 * scripts/build-status.mjs - the family status contract emitter
 * (family-status@1), tresridge's member side.
 *
 * The CONTRACT is the family's; the MEMBERSHIP is tresridge's own shape:
 *
 *   - the `fixture` leg runs the real CLI over the committed conformance
 *     fixture and takes its verdict, so the leg reports what a host would see
 *     after `npm i tresridge`, not what a private harness believes.
 *   - the `matrix` leg reads the committed refusal matrix and passes only when
 *     every observed row still agrees with the lint.
 *   - the `vocabulary` leg runs the same gate CI runs: fifteen codes, each
 *     documented, implemented, and exercised.
 *   - the `packs` rows carry the packs this repo PRODUCES (packs/public/*),
 *     each with its committed check count, the gate's verdict, and - when the
 *     pack declares armed coverage - the result of running that row.
 *
 * Generated, never hand-edited: the file is REGENERATED on every web build
 * (the build script runs this first; locally `node web/scripts/build-status.mjs`),
 * and web/public/status.json is gitignored - committing it would recreate the
 * exact stale-copy drift class the family kills everywhere else.
 *
 * The dialect (family-status@1), thirty seconds:
 *
 *   { schema: 1, contract: "family-status@1", repo, site, docs, asOf, ok,
 *     legs: [{ leg, verdict, cases, counts, ledger }],
 *     packs: [{ name, spec, manifest, cases, verdict, detail?, armed? }] }
 *
 * Verdict rule: a leg carries the tool's own verdict - PASS when the gate
 * exits 0, RED otherwise, never a fake pass. A pack row carries the same
 * verdict, taken from `lint-packs --deep --json`, and `ok` is true only when
 * every leg and every pack row is PASS: a reader that trusts one boolean
 * cannot be told a red row is green.
 *
 * Reader rule (the OTHER half of the contract): refuse on missing/renamed
 * schema or contract; render a not-yet row, never a guessed number.
 */

import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(HERE, '..', '..')
const OUT_PATH = join(REPO_ROOT, 'web', 'public', 'status.json')

const REPO = 'dhaupin/tresridge'
const SITE = 'https://tresridge.creadev.org/status'
const DOCS = 'https://docs.creadev.org/tresridge'

function node(args, root) {
  try {
    const stdout = execFileSync(process.execPath, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return { ok: true, stdout }
  } catch (err) {
    return { ok: false, stdout: String(err.stdout || ''), stderr: String(err.stderr || '') }
  }
}

function readJson(abs, what) {
  try {
    return JSON.parse(readFileSync(abs, 'utf8'))
  } catch (err) {
    throw new Error(`${what} unreadable (${err.message}) - the status contract refuses to serve a guessed number`)
  }
}

/**
 * The committed fixture, linted by the real CLI. The verdict is the exit
 * status, not a re-derivation: a clean run is PASS, a finding is RED, and a
 * run that could not happen is RED too (exit 2 is never green).
 */
function fixtureLeg(root) {
  const run = node(['bin/cli.mjs', 'lint', 'conformance/fixture', '--json'], root)
  const clean = run.ok && run.stdout.trim().length > 0
  let report = null
  if (clean) {
    try {
      report = JSON.parse(run.stdout)
    } catch {
      throw new Error('bin/cli.mjs lint --json did not return JSON - the fixture leg refuses to guess')
    }
  }
  return {
    leg: 'fixture',
    verdict: clean && report.violations.length === 0 && report.warnings.length === 0 ? 'PASS' : 'RED',
    cases: report ? report.records : 0,
    counts: { violations: report ? report.violations.length : 1, warnings: report ? report.warnings.length : 0 },
    ledger: 'conformance/fixture linted by bin/cli.mjs',
  }
}

/**
 * The committed refusal matrix: one row per failure class, each verdict
 * observed from a real lint run. A row that no longer agrees turns the leg
 * RED - the matrix is a receipt, and a stale receipt is a failure.
 */
function matrixLeg(root) {
  const matrix = readJson(join(root, 'labs', 'refusal-matrix.tresridge.json'), 'labs/refusal-matrix.tresridge.json')
  const rows = Array.isArray(matrix.rows) ? matrix.rows : []
  if (!rows.length) {
    throw new Error('labs/refusal-matrix.tresridge.json declares zero rows - an empty matrix is not a clean matrix')
  }
  const disagree = rows.filter((r) => r.status !== 'agree').length
  return {
    leg: 'matrix',
    verdict: disagree === 0 ? 'PASS' : 'RED',
    cases: rows.length,
    counts: { agree: rows.length - disagree, disagree },
    ledger: 'labs/refusal-matrix.tresridge.json (scripts/gen-refusal-matrix.mjs)',
  }
}

function vocabularyLeg(root) {
  const spec = readJson(join(root, 'spec', 'refusals.json'), 'spec/refusals.json')
  const codes = Array.isArray(spec.codes) ? spec.codes : []
  if (!codes.length) throw new Error('spec/refusals.json declares zero codes - the vocabulary cannot be empty')
  const run = node(['scripts/check-vocabulary.mjs'], root)
  return {
    leg: 'vocabulary',
    verdict: run.ok ? 'PASS' : 'RED',
    cases: codes.length,
    counts: { codes: codes.length, violations: codes.filter((c) => c.severity === 'violation').length },
    ledger: 'spec/refusals.json + scripts/check-vocabulary.mjs',
  }
}

/**
 * The pack gate's own verdict over packs/public, read from the CLI that owns it
 * (`lint-packs --deep --json`). Re-running the gate is deliberate: a second
 * implementation of the pack rules inside this emitter is a copy that can drift
 * from the one CI runs, and the whole point of the row is that the number a
 * reader sees is the number the gate produced.
 *
 * `lint-packs` exits 1 when it finds violations, so the exit status is not the
 * verdict here - the parsed report is, and a report that does not parse is a
 * refusal (never a guessed PASS).
 */
function packsReport(root) {
  const run = node(['bin/cli.mjs', 'lint-packs', 'packs/public', '--deep', '--json'], root)
  try {
    return JSON.parse(run.stdout)
  } catch {
    throw new Error('bin/cli.mjs lint-packs --deep --json did not return JSON - the pack surface cannot be judged, and status refuses to serve an unjudged row')
  }
}

/**
 * The packs this repo produces: packs/public/*, each read from its own
 * pack.json and each carrying the gate's verdict. Refuses loudly (never
 * guesses) when the pack surface is empty.
 */
async function packsOf(root, report) {
  const packsDir = join(root, 'packs', 'public')
  let entries
  try {
    entries = readdirSync(packsDir).sort()
  } catch (err) {
    throw new Error(`packs/public/ unreadable (${err.message}) - the status contract refuses a repo whose pack surface is not countable`)
  }
  const packs = []
  for (const name of entries.filter((e) => e !== 'node_modules')) {
    const dir = join(packsDir, name)
    if (!statSync(dir).isDirectory()) continue
    const manifest = readJson(join(dir, 'pack.json'), `packs/public/${name}/pack.json`)
    let checks = 0
    if (manifest.entry) {
      const mod = await import(pathToFileURL(join(dir, manifest.entry)).href)
      const list = mod.checks || mod.rules || []
      checks = Array.isArray(list) ? list.length : 0
    }
    const failures = (report.violations || []).filter((v) => v.pack === name)
    const armed = (report.armed || []).find((a) => a.pack === name)
    packs.push({
      name,
      spec: manifest.implements || 'packstruct@1',
      manifest: `packs/public/${name}/pack.json`,
      cases: checks,
      verdict: failures.length ? 'RED' : 'PASS',
      ...(failures.length ? { detail: failures.map((f) => `[${f.code}] ${f.detail}`).join('; ') } : {}),
      // A pack that declares armed coverage is claiming a row that runs. The
      // gate ran it; this records what came back, so "armed" is a fact in the
      // file rather than a field in a manifest.
      ...(armed ? { armed: { row: armed.row, ok: armed.ok, status: armed.status } } : {}),
    })
  }
  if (!packs.length) throw new Error('packs/public/ declares zero packs - a host that ships no packs has nothing to serve')
  return packs
}

/**
 * build({ root }) -> the status object. Exported for the battery test.
 * Throws (refusing, never guessing) when a mandated input is unreadable.
 */
export async function build(root = REPO_ROOT) {
  let asOf = 'worktree'
  try {
    asOf = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    // no git context (zip download): say worktree, never a fake sha
  }

  const legs = [fixtureLeg(root), matrixLeg(root), vocabularyLeg(root)]
  const packs = await packsOf(root, packsReport(root))
  // The one reading a host needs: is every verdict in this file green? A leg
  // that is RED and a pack that is RED both make it false, so a consumer that
  // reads only `ok` cannot see a red row as a pass.
  const ok = legs.every((l) => l.verdict === 'PASS') && packs.every((p) => p.verdict === 'PASS')
  return {
    schema: 1,
    contract: 'family-status@1',
    repo: REPO,
    site: SITE,
    docs: DOCS,
    asOf,
    ok,
    legs,
    packs,
  }
}

export function write(root = REPO_ROOT, outPath = OUT_PATH) {
  return build(root).then((status) => {
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, JSON.stringify(status, null, 2) + '\n')
    return { status, outPath }
  })
}

// CLI: node web/scripts/build-status.mjs -> writes web/public/status.json.
// Silent success (npm scripts), refusal prints and exits nonzero.
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const { outPath } = await write()
    console.log(`family status written: ${outPath}`)
  } catch (err) {
    console.error(`family status REFUSED: ${err.message}`)
    process.exit(1)
  }
}
