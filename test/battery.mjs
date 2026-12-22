// The self-check: run the battery and the drift gate. `npm test`.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (args) => execFileSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });

console.log('tresridge self-check\n');
console.log('[1/13] test reach (every suite under test/ is run by the battery or a script)');
run(['scripts/check-test-reach.mjs']);
console.log('\n[2/13] refusal battery (observed, never hand-derived)');
run(['scripts/gen-refusal-matrix.mjs']);
console.log('\n[3/13] drift gate (committed column + battery match a fresh run)');
run(['scripts/gen-refusal-matrix.mjs', '--check']);
console.log('\n[4/13] drift gate (--against detects both directions)');
run(['test/drift.mjs']);
console.log('\n[5/13] vocabulary gate (spec table == registry == battery)');
run(['scripts/check-vocabulary.mjs']);
console.log('\n[6/13] CLI battery (the binary, its exit codes, and the contract root)');
run(['test/cli.mjs']);
console.log('\n[7/13] docs gate (published numbers match a measured run)');
run(['scripts/check-docs.mjs']);
console.log('\n[8/13] npm parity gate (every shipped surface links the published package)');
run(['--test', 'test/npm-parity.mjs']);
console.log('\n[9/13] family status contract (family-status@1: verdicts from sources, refusals bite)');
run(['test/status.mjs']);
console.log('\n[10/13] conformance cases (the language-neutral cases, run as a host would)');
run(['test/conformance.mjs']);
console.log('\n[11/13] hardening (the silent-pass class: a check that reported success doing less)');
run(['test/hardening.mjs']);
console.log('\n[12/13] cycle memo (a registry that declares a cycle the graph holds)');
run(['test/cycle-memo.mjs']);
console.log('\n[13/13] site content battery (shared prose, its projection, the renderer both lanes use)');
run(['test/content.mjs']);
console.log('\ntresridge: self-check clean.');
