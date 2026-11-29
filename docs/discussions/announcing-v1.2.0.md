---
permalink: discussions/announcing-v1.2.0/
layout: default
title: Announcing tresridge v1.2.0
description: A hardening cut. Four checks that reported success while doing less than they claimed, and the machine contract that only held on the happy path.
version: 1.2.0
---

# Announcing tresridge v1.2.0

`tresridge@1.2.0` is the hardening cut. No grammar moved, no `schemaVersion` bump, and a declaration that is already correct stays correct. What changed is the class of bug this tool exists to refuse: a check that reports success while doing less than it claimed.

Four of them were live in 1.1.0. Each one passed a tree it never actually judged.

## The failure class

A linter that is wrong is annoying. A linter that says "clean" when it did nothing is worse than no linter, because it retires the suspicion that would have found the problem.

The clearest case is a `virtual` edge. `virtual` exists for references that are not ids in the tree - `book_<skill>_<tier>` expands at runtime, so no record carries the final string and no set-membership check can resolve it. The declaration maps the stem to a family, and the edge checks the part it can see.

The mapping was optional in practice. `stemsResolve` treated an unmapped stem as "nothing to check, so nothing is wrong", which is the right answer for a stem that genuinely has no family - and the wrong answer for a `virtualFamilies` block that is missing or misspelled. An edge with no mapped stem satisfied every capture and judged nothing, and the run reported a clean pass over zero checked edges.

It is a declaration defect now:

```text
DECL  unknown-rule  virtual edge pattern "<zone>" maps no <stem> in virtualFamilies
      (<zone>), so every capture is unchecked - declare at least one stem
```

The rule asks for at least one mapped stem, not every stem. A pattern may legitimately carry a runtime vocabulary (`book_<skill>_<tier>`) that no record holds and no tree can check, and demanding a mapping for it would refuse a correct declaration.

## An unquoted id was invisible

A Godot `@export var id: int` writes the id without quotes:

```text
id = 42
```

The reader's regex required quotes, so the line was skipped and the record was keyed by its filename stem instead. The tree passed clean while the author's own id matched nothing - and a reference to `42` would have dangled against a record that plainly existed. The `--reader` seam refused the same bytes as a non-string id, so the two paths disagreed about the same file.

The declared id now faces the ordinary law. A record whose filename already matches its id (`42.tres` carrying `id = 42`) is silent; a mismatch is named:

```text
FAIL  filename-id-mismatch  zones/41.tres  declared id "42" under prefix ""
      expects filename stem "42", found "41"
```

## `graph` wrote nothing

The spec says `graph` derives a declaration, and the declaration is the verb's product. Without `--out` it wrote nothing at all, so the adoption on-ramp ended with a summary on stdout and no file to commit.

`graph` now writes `<tree>/relations.json`, and refuses to overwrite one that already exists. That second half matters more than the first: a committed declaration holds human decisions inference cannot reproduce - a `literal` row, a target named by hand where the naming rule could not see it. A tool that silently regenerated that file would delete the decisions it was asked to seed. `--json` and `--against` never write, so a CI drift gate and a read-only query both stay side-effect free.

## `--json` held only on the happy path

A machine contract that covers success and not failure is a contract with a hole exactly where a CI gate stands. A failing run printed its message to stderr and left stdout empty, so a host doing `JSON.parse(stdout)` got a parse error where the spec promises a refusal code.

Every failure now emits a document:

```json
{
  "ok": false,
  "exit": 2,
  "error": { "code": "tree-not-found", "detail": "...", "hints": [] }
}
```

The `code` is the refusal code when the failure is one (`not-a-tree-root`, `empty-tree`), and a usage code naming the class otherwise (`usage`, `unknown-command`, `tree-not-found`, `declaration-not-found`, `declaration-unparseable`, `rules-not-found`, `rules-invalid`, `reader-not-found`, `reader-invalid`, `packs-not-found`, `pack-empty`, `flag-value-missing`, `internal-error`). A declaration that parses but does not validate is exit 1 carrying `declarationErrors`, not a `violations[]` row - `violations` means findings about records, and dressing a shape defect as one would put a fake record in a host's report.

## The bug behind the bug

Fixing the failure envelope exposed something worth naming, because it was invisible in every small test.

`exit()` defers `process.exit` while stdout drains. That deferral is deliberate: `process.exit` does not wait for a pipe, and a 146KB verdict arrived cut off mid-string, so the caller's `JSON.parse` failed on a payload the tool had produced in full. A verdict is the product here, so it leaves whole or not at all.

The deferral had no way to stop its caller. `exit()` scheduled the real exit and returned, and every call site is a bare statement, so control fell through into the next command's block. A 289KB `lint --json` verdict was followed by a second JSON document:

```text
... "violations": [ ... ] }
{ "ok": false, "error": { "detail": "unknown command: lint" } }
```

It only appeared above the 64KB pipe buffer, where `exit` took the synchronous path and really did stop. Below that it was a no-op, which is why it survived a suite that had a large-output test: the test parsed from the first `{`, so it accepted a verdict with a second document glued to it. The test now parses the whole of stdout.

## Two more, and the count

A long reference chain is judged iteratively. The cycle rule walked depth-first recursively, so a chain longer than the stack crashed with `Maximum call stack size exceeded` under exit 2, naming neither the tree nor the field. It was also quadratic - a node was re-visited once per path that reached it. An explicit stack with a per-field memo settles each `(node, field)` once: 10k records went from 75s (crash at ~4k) to 371ms, and 20k to 655ms, still reporting exactly one cycle.

`lint-packs` resolves its default against the package rather than the working directory. The packs ship at `node_modules/tresridge/packs/public`, but the default resolved against the CWD, so the verb worked from this repo's root and failed from a consumer's project with "packs dir not found". That is a verb that only ever worked for the people writing it.

Eighteen fixes accumulated under this cut. Four are consumer-visible, and the CHANGELOG's migration note carries the old shape, the new shape, and the refusal wording for each.

## The numbers, measured

Every figure here came from installing the built 1.2.0 tarball, not from the dev tree.

The tarball is 22 files, 77998 bytes, and all four `.d.mts` files ship. A clean install answers `--version` with `1.2.0` and resolves `types` to `./src/lint.d.mts`. The committed fixture measures 6 families, 13 records, and 11 edges, and lints clean at 0 violations and 0 warnings. The refusal vocabulary is 15 codes. `lint-packs` on the shipped reference pack reports 1 pack checked, 0 violations.

The behaviors above were each re-run from the installed package: `graph` wrote a declaration by default, a `virtual` edge with no mapped stem was refused, and `lint /nope --json` returned `{"ok": false, "exit": 2, "code": "tree-not-found"}` on a stream that parses whole.

## Adopting it

A `.tres` host with a correct declaration has nothing to do beyond the version bump. Check the four consumer-visible changes before you upgrade a pinned gate:

```bash
npx tresridge lint <tree>                       # unchanged for a correct declaration
npx tresridge graph <tree> --json               # a read-only query still writes nothing
npx tresridge lint <tree> --rules ./r.mjs       # an unknown code is exit 2, not a finding
```

The one to check by hand is `virtualFamilies`: a `virtual` edge that has been silently checking nothing will start refusing, which is the point, but it will look like a regression if you have never seen it pass with real edges.

## What 1.2.0 promises

The same thing 1.0.0 and 1.1.0 promised. A declaration written against SPEC v1 keeps its meaning across 1.x, and a refusal code keeps its meaning. `schemaVersion` stays 1. The two verdict changes are a check that starts working, not a grammar change, which is why the migration note is in the changelog rather than in the spec.

## Getting it

```bash
npx tresridge --version     # 1.2.0
npm i -D tresridge
```

Source, spec, and the refusal vocabulary live at [github.com/dhaupin/tresridge](https://github.com/dhaupin/tresridge). The spec in `spec/SPEC.md` is the normative source; the CLI implements it.
