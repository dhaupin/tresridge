---
permalink: cli/
layout: default
title: The tresridge CLI
description: The lint, graph, doctor, and rules verbs - how a tree is read, how a declaration is derived, and how a dangling reference is refused.
nav_order: 7
---

# The tresridge CLI

tresridge is a zero-dependency lint you run from a checkout or from npm. It ships five verbs: three read or judge a tree, one prints the refusal vocabulary, and one holds a packstruct pack to the same spec. Exit contract: `0` clean, `1` violations, `2` usage.

The examples below use `npx tresridge`, which resolves from the registry. From a checkout, substitute `node bin/cli.mjs` for `npx tresridge` in every line - same verbs, same exit codes, no install and no dependencies.

```bash
npx tresridge lint <tree> [--decl <file>] [--rules <module>] [--reader <module>] [--packs <dir>]... [--json] [--all]
npx tresridge graph <tree> [--out <file>] [--against <file>] [--reader <module>] [--json] [--force]
npx tresridge doctor <tree> [--decl <file>] [--rules <module>] [--reader <module>] [--packs <dir>]... [--json]
npx tresridge rules [--json]
npx tresridge lint-packs [<packs-dir>] [--deep] [--json]
npx tresridge --version
```

## The verbs

| verb | what it does |
| ---- | ------------ |
| `lint` | every declared edge resolves; no undeclared `_id`; no cycles. The verb CI calls. |
| `graph` | infer a first-draft declaration from the tree (writes a draft). |
| `doctor` | lint plus the graph residue, and a summary of what needs declaring. |
| `rules` | list the refusal vocabulary ([`spec/refusals.json`](https://github.com/dhaupin/tresridge/blob/main/spec/refusals.json)), one source. |
| `lint-packs` | check a packstruct pack (or a packs root) against the spec: manifest grammar, entry contract, and every code it declares. `--deep` also censuses check ids and **runs** the pack's declared `armedCoverage` row, refusing one that resolves outside the pack, exits nonzero, or prints past its 4 MB output buffer. A directory under the packs root that holds files but no `pack.json` is warned about by name (`unpackaged`): it is not a pack, so nothing in it was linted. The directory is the one positional anywhere after the command (`lint-packs --deep packs` reads `packs`); two directories are a usage error, and the default is the packs that ship inside the package. |

## The contract root

`<tree>` is the **tree root**: the directory whose children are family directories
(SPEC section 1). It is not your project root, and it is not one family directory.

```bash
npx tresridge graph .                    # WRONG: one "family" called `game`, 0 edges
# tresridge: not-a-tree-root: family "game" holds 1086 records across 70 directories
#   and 60 schemas - the root is above the tree root, so no edge can resolve
#   try: ./game/data
```

Getting this wrong used to be silent. Pointing at a project root collapsed every
record into a single family, so no `_id` field could ever match a target family: the
tool inferred **0 edges** and exited **0**, which reads as a clean tree. Pointing at a
family directory instead made every `.tres` its own family. Both now refuse with
`not-a-tree-root` and name the directory that does look like a root.

The two conditions are deliberately narrow, because a legal tree must never trip them:

- a root **above** the tree root fires only when one family spans several directories
  **and** several schemas. A mixed family is legal (SPEC section 2), so schema
  diversity alone is not evidence.
- a root **below** the tree root fires when family keys end in `.tres`, i.e. the
  root's children are records.

An empty directory refuses too (`empty-tree`): a clean verdict over zero records is
vacuous, and vacuous is the shape a silent failure takes.

## The declaration

`--decl` defaults to `<tree>/relations.json`, then `./relations.json`. The declaration
is the tree's own artifact, so `tresridge doctor data/` finds `data/relations.json`
from any working directory, and a stale `./relations.json` cannot silently judge a
different tree.

## Flags are checked, not tolerated

A flag the verb does not read is a usage error, not a no-op:

```bash
npx tresridge lint data/ --decll relations.json
# tresridge: usage: unknown flag --decll for lint
#   try: lint takes: --decl --rules --reader --packs --json --all --help -h
```

The same law covers the positional. Nothing in the CLI reads a second path, so an extra one used to be dropped without a word:

```bash
npx tresridge lint data/ typo/
# tresridge: usage: lint takes one path, got 2: "data/", "typo/"
```

`rules` takes none, so `tresridge rules data/` is refused for the same reason. `lint-packs` takes its directory anywhere after the verb (`lint-packs --deep packs` reads `packs`), and two directories are a usage error rather than one silently winning.

Both halves of that matter. An ignored flag meant `--decll` ran clean against the
**default** declaration - a verdict over a different file than the one asked for -
and a flag given with no value (`--decl` at the end of the line) fell back to the
default the same way. Both exit `2` now, and the exit `2` is the point: no verdict
about the tree is printed at all, so a gate cannot read a clean run out of a
mistyped command.

A value flag given an empty value is refused too. `--decl ""` is a shell variable
that was never set, not a request for the default, and it used to run the lint
against the default declaration - a verdict over a file nobody named. Both
spellings of the mistake are covered, because this tool takes one spelling of a
value: `--decl ""` is refused, and `--decl=relations.json` is answered with
``--decl takes its value as `--decl <value>`, not `--decl=<value>` `` rather than
"unknown flag" beside a list that contains `--decl`.

A value flag is stated once. The parser reads the first occurrence, so `--decl a --decl b`
judged `a` and never read `b`, and printed a clean run for a file the caller may not have
meant. A second value for the same flag is a usage error naming both, at exit `2`, with no
verdict printed; a switch (`--json`, `--all`, `--deep`) carries no value and may repeat.

A `--rules` or `--reader` module that throws while loading is refused the same way
(`rules-invalid`, `reader-invalid`) rather than escaping as a Node stack trace. A
reader that throws while it *walks* or *parses* is refused as `reader-invalid`
too, with the phase and the path in the detail: it is the host's module that is
broken, and `internal-error` would send the reader to file a bug against this
tool.

A module that exports no `rules` array at all is refused by name, and the refusal
says what it does export, because the misspelling (`export const rule`) used to
arm nothing and let the run continue at exit `0`. An empty list is a different
answer: the run happens, and the header says `rules: none from <module>` so a
green verdict is never read as "my rules ran".

## The refusals a call earns

`--json` turns every refusal into one object on stdout, so a host branches on `code` and never parses prose:

```json
{ "ok": false, "exit": 2, "error": { "code": "tree-not-found", "detail": "nope does not exist", "hints": [] } }
```

A refusal is about the *call*, not the tree: it carries exit `2` and prints no verdict, because a verdict printed beside a refusal is the thing a gate reads by mistake. The codes are the whole vocabulary - there is no other spelling of any of them:

| code | exit | when |
| ---- | ---- | ---- |
| `usage` | 2 | an unknown flag for that verb, or an argument the verb does not take. The hint lists what the verb does take. |
| `unknown-command` | 2 | the first argument is not one of the verbs - judged before any path is read, so `frobnicate`, `frobnicate nowhere` and `frobnicate <a real tree>` all refuse with this one code. The hint points at `--help`. |
| `flag-value-missing` | 2 | a value flag with no value, or with an empty one (`--decl ""` is an unset variable, not a request). |
| `tree-not-found` | 2 | the tree argument names nothing on disk. |
| `declaration-not-found` | 2 | `--decl` names a file that does not exist. |
| `declaration-unparseable` | 2 | the declaration is not JSON, or not the shape it claims. |
| `declaration-invalid` | 1 | the declaration parses but disagrees with itself: a family with no key, an edge with no target, a duplicate. The defects ride under `declarationErrors[]`, not `violations[]`, so a shape defect is never dressed as a record finding. |
| `rules-not-found` | 2 | `--rules` names a module that does not exist. |
| `rules-invalid` | 2 | the module throws while loading, exports no `rules` array, arms a rule whose code is not in the vocabulary, or arms a rule that throws while running, returns something other than an array of findings, or returns a finding with no code. |
| `reader-not-found` | 2 | `--reader` names a module that does not exist. |
| `reader-invalid` | 2 | the module throws while loading, has no `walk`/`parse`, returns a relative path, or throws while walking or parsing. |
| `packs-not-found` | 2 | `--packs` names nothing on disk. |
| `packs-invalid` | 2 | a child's `pack.json` does not parse, or a field of it is the wrong shape - a vocabulary that is neither an array nor `{ codes: [] }`, a `requires` that is not a list. |
| `pack-empty` | 2 | a pack loads but its entry exposes no `checks[]` - a check-profile pack that arms nothing would read as a clean run. |
| `graph-out-overwrites` | 2 | `--out` names an existing file whose content **differs** from the draft and `--force` was not given. Writing the same draft twice is an idempotent write, not a refusal. |
| `internal-error` | 2 | a defect in this tool. The detail names the phase, and the message says to file it - a host module's bug is never reported under this code. |

One case is deliberately *not* a refusal: a `--packs` that arms nothing - an empty
root, or children that are grouping directories rather than packs - is answered
rather than refused, because the answer is in the data (`packs.loaded`,
`packs.skipped`, `packs.notPacks`) and the tree itself may be clean. A pack that
loads and arms no check is the opposite case, and that one is `pack-empty`.

Two of those exist because a green run is worse than a refusal. `rules-invalid` covers a module that exports nothing the lint can arm: a misspelled export used to arm zero rules and let the run continue at exit `0`, which the host reads as "my rules ran". `reader-invalid` covers a host reader that throws: it used to be `internal-error`, which sends the reader to file a bug against this tool instead of the module they wrote. A host or pack RULE gets the same treatment: a rule that throws, returns a string, or hands back a finding with no code is `rules-invalid` naming the pack and the rule, not `internal-error: found.map is not a function` and not a `FAIL` line printed `undefined`.

## The adoption on-ramp: `graph`

The adoption problem for any standard is describe everything first. `graph`
inverts it. The first command needs no declaration at all: it reads the tree and
derives the declaration from truth, so you start from what you have instead of a
blank page.

```bash
npx tresridge graph data/ --out relations.json
# 55 families, 1097 records, 57 edges inferred, 16 fields need declaring
```

The residue - the fields the resolution rule could not resolve - is printed as a
short, honest list: these need your call. A field the declaration already names is
answered and is not on it, so a declared edge whose values name nothing shows up
in `lint` as `dangling-ref` instead of as a row telling you to declare it twice.

A draft is a proposal, not the law. A draft carries no `kind`, no `required`, and
none of the decisions inference cannot make, so `graph` will not replace one of
those by accident. An explicit `--out` that names an existing file whose content
differs from the draft is refused (`graph-out-overwrites`, exit 2); the default
target is the tree's own `relations.json`, and a declaration already sitting
there is never overwritten at all - the run still succeeds, prints the residue,
and says on stderr that nothing was written, because inference did happen and the
residue is the answer. `--against <the declaration>` is the way to diff it.
Writing the same draft twice is a no-op write; `--force` replaces a file
deliberately. `--json` never writes unless `--out` names a path, and it reports
`written: <path>` or `written: null`, so a host can see the side effect it cannot
otherwise observe.

`--against <file>` turns `graph` into a drift gate. It diffs the declaration the
tree implies against a committed one and reports what was added, removed, or
**changed**, so a record that quietly stopped being referenced - or a row that
quietly points at the wrong family - fails the build instead of shipping.

```bash
npx tresridge graph data/ --against relations.json
# graph --against: 0 added, 0 removed, 0 changed
```

A `changed` row is one that exists on both sides but means something different:
the same `(family, field)` targeting another family, or carrying another `kind`.
Comparing only the pair was a hole - a declaration could retarget an edge at a
family that does not hold its ids, and the gate reported "0 added, 0 removed"
while the lint enforced the wrong target in silence.

Widening a row to a **union** of families is a legitimate human refinement, not
drift, so a union that contains the inferred target agrees with inference. A union
that omits it does not: the ids live somewhere the declaration will not look.

## The verdict: `lint`

`lint` judges the tree against a declaration. A field that ends `_id` or `_ids`
and no edge declares is a refusal; a declared edge whose target no record carries
is a refusal; a scalar ref chain that returns to its start is a refusal. Each is
one line naming the record and the field, never a stack trace.

```bash
npx tresridge lint data/ --decl relations.json
# 0 violation(s), 0 warning(s)
```

`--json` returns the whole verdict as data: `{ families, records, edges, violations, warnings }`. A failure is data too: every exit path emits `{ ok, exit, error: { code, detail, hints } }` on stdout, so a gate parses a refusal code where it would otherwise parse a stack trace.

Output is capped at 20 findings per refusal code, with a line counting the rest;
`--all` prints every one and `--json` is always unbounded. The cap is per code,
so a rare refusal is never scrolled off by a common one.

A reader that closes the pipe first is not a crash. `tresridge rules | head` used to
answer the listing with an uncaught `EPIPE` banner on stderr and exit 1, and the
top-level catch dressed the write failure as a usage code named after the OS. A
closed pipe now exits 0 with nothing on stderr: the reader took what it asked for
and left, which is not a verdict about the tree. A refusal that happens *before*
any write is unaffected - `lint /nope | head` still exits 2 with `tree-not-found`.

## Scale

The tree is read once and held in memory, so cost is linear in records and in source
bytes. Measured on generated corpora, on four cores:

| corpus | records | source | wall | peak heap |
|--------|---------|--------|------|-----------|
| real tree (synmergia) | 1,097 | 1.0MB | 43ms | - |
| typical records | 100,000 | 78MB | 3.7s | 270MB |
| typical records | 743,403 | 553MB | 35s | 2.49GB |
| smallest records (46B) | 200,000 | 9MB | 57s | 223MB |
| large records (7.6KB) | 200,000 | 1.4GB | 108s | 4.92GB |

Cost is roughly `900 bytes x records + 3.3 x source bytes` of live heap. Both terms
matter: 46-byte records cost 24x their own size, because per-record overhead dominates
at that end, while field data dominates for large records. The reader estimates that
sum before parsing and refuses up front if it exceeds 95% of the heap, rather than
letting V8 abort. The difference is not cosmetic - a 1.35M-record tree that took 321s
to reach SIGABRT (exit 134, outside the 0/1/2 contract) is now refused in 14s with exit
`2` and the numbers that produced the refusal. Raise `--max-old-space-size` if you have
the headroom, or lint the tree in parts.

That 95% is deliberate. Shrinking the heap under a fixed 743k-record tree, it completes
at 88%, 92% and 95% of the limit (33-41s) and only aborts at 96-99% - so a guard set
well below the cliff would refuse trees that run fine. `TRES_MAX_RECORDS` still caps the
record count outright, for callers who want a fixed bound regardless of heap.

Parallelism does not help here, and this was measured rather than assumed. Async I/O
runs 3-4x slower than sync because the promise overhead per ~700B file exceeds the
read. Worker threads lose at two threads (0.84x) and worse beyond, because the
structured-clone payload costs more than the parse it saves. Read and parse are each
about 40% of the walk, and neither parallelizes cheaply at this file size.

## The summary pass: `doctor`

`doctor` runs `lint` and prints the graph residue beside it, so one command
answers both questions: what is broken, and what still needs declaring.

```bash
npx tresridge doctor data/ --decl relations.json
# 55 families, 1097 records
# edges inferred 57 | needs declaring 16 | declared edges 73 | violations 0
```

`doctor` refuses (exit `2`) when there is no declaration to judge against, and
reports a malformed one as `DECL` errors (exit `1`). It is the first verb a host
runs, so a summary over a tree it never judged would be the most convincing
possible silent pass. `--json` emits the same summary as data.

## The reader seam

`--reader <module>` replaces the walker and the parser, for a tree whose records are not `.tres`. The grammar does not change: a family is still a directory, an id is still a filename stem, an edge is still a field, and every refusal is the same code.

```js
export const reader = {
  name: '.json',
  ext: '.json',
  walk(root) { /* absolute record paths */ },
  parse(file) { /* { id, idDeclared, scriptClass, fields, nested } */ },
};
```

`fields` and `nested` are `Map`s holding **raw source text, quotes included** (`'"zn_a"'`). A reader that returns bare strings reports 0 edges and a clean lint, which is why `graph` is the check to run first.

The seam refuses by name rather than throwing an internal: a module without `walk`/`parse`, a `fields` that is not a `Map`, a `walk` that returns a relative path, and a `parse` that throws (reported as `unparseable-record` against that file, and once naming the reader when it throws for every record).

## Packs: `--packs` and `lint-packs`

`--packs <dir>` takes a packstruct pack, or a packs root whose children are packs (a child without `pack.json` is a grouping directory and is named, not failed on), and is repeatable. A pack carries its own vocabulary, merged before its rules run, and a pack declaring a `requires` token the run root does not provide is skipped by name.

The report names what it armed, because a run that armed no rule must not read like a
run that armed three:

```bash
npx tresridge lint data/ --packs packs/public
# tresridge lint: 6 families, 13 records, 3 edges
#   packs: godot-shapes@1.0.0 (1 check)
#   0 violation(s), 0 warning(s)
```

`--json` carries the same facts under `packs: { loaded, skipped }`, and only when
`--packs` was given: a verdict from a run without packs keeps the shape every
consumer already parses. `lint-packs` judges the pack itself rather than the tree, so a pack that names a code it does not declare fails here instead of in a consumer's CI.

## The vocabulary: `rules`

The lint holds no refusals of its own. It is a pipeline over
[`src/rules.mjs`](https://github.com/dhaupin/tresridge/blob/main/src/rules.mjs),
and the shared vocabulary is `spec/refusals.json`, plain JSON so a non-JS host
reads what the JS lint reads. `rules` prints it.

A host extends the lint without forking the grammar: pass `--rules <module>`, a
module exporting `{ rules: [...] }`. Two laws bind a host rule - it may not
invent a code (the code must be in the vocabulary), and it may not weaken a
standing refusal (host rules add findings).

## Baselines: mitigations with teeth

A host that must ship with a known refusal records it, on the record, with a
reason and a clock. An expired baseline stops excusing (`baseline-expired`); an
unmatched one is reported (`baseline-unmatched`). There is no `--ignore`, no
`--force`, no inline suppression - a refusal is excused with a reason and a
clock, or it is not excused.

## What is not part of this tool

tresridge declares edges, not fields; it governs the declaration and the
refusals, not your loader. It is not a schema system, not a runtime, and not a
service. Distribution is git plus npm: no account, no signup, no telemetry.
## The shell's own verbs

tresridge is stamped from coreforge, and the shell's verbs - `create`, `sync`, `build`, `update`, `check`, `doctor` - are documented on [the shell's CLI page](/tresridge/shell-cli/). This page is tresridge's own command surface.
