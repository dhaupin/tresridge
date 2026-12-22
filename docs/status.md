---
permalink: status/
layout: default
title: Where the project stands
description: "Version 1.2.0 on npm, a language-neutral conformance harness, a reader seam for trees that are not .tres, and the non-goals the project keeps on purpose."
nav_order: 13
---

# Where the project stands

tresridge is at 1.2.0 on npm, and the grammar it enforces is spec version 1. The two numbers move separately: the package versions per release, the grammar only on a non-additive change.

## What ships

| Surface | What it is |
|---|---|
| the spec | `spec/SPEC.md`, normative for v1, plus the generated refusal table |
| the vocabulary | `spec/refusals.json`, the one source every code reads |
| the lint | `src/`, zero runtime dependencies |
| the CLI | `lint`, `graph`, `doctor`, `rules`, `lint-packs` |
| the conformance harness | `conformance/cases/` and a committed fixture |
| the reference pack | `packs/public/`, packstruct v1 |

## The numbers, and where they come from

Two different sets of numbers appear in this project, and they mean different things.

The **fixture** numbers are measured on every CI run from `conformance/fixture/`, so anyone can reproduce them with one command. They are the numbers the README publishes.

The **reference deployment** numbers are a dated snapshot of a host tree this repo cannot see: 55 families, 1,097 records, 57 inferred edge pairs, 16 fields declared by hand, 607 reference instances resolved with zero violations, measured 2026-11-17. They live in the spec as history, not as a gate, because a number nobody can re-run is how the earlier drift started.

## The served status, and its contract

The site serves `status.json` at the fixed path `/status.json`, generated on every web build by `web/scripts/build-status.mjs`. It carries three legs, each one the verdict of a real run over a committed source: the conformance fixture linted by `bin/cli.mjs`, the committed refusal matrix, and the vocabulary gate.

The pack rows carry the pack gate's verdict, not just its shape. Each row is read from `packs/public/*/pack.json` and then judged by `lint-packs --deep --json` - the same gate CI runs, spawned rather than reimplemented, because a second copy of the pack rules inside this emitter is a copy that can drift. A pack that invents a code, ships a row that points out of itself, or ships a row that exits nonzero is `RED` with the failing code in `detail`. The file also carries one top-level `ok`, true only when every leg and every pack row is `PASS`: a consumer that trusts a single boolean cannot be told a red row is green.

The file is generated, never hand-edited, and it is gitignored: a committed copy would drift the moment the fixture or the matrix changed. The emitter refuses rather than guesses - an unreadable matrix, an empty pack surface, or a missing vocabulary fails the build instead of serving a number nobody measured.

The reading half is a contract too, and it is the half that breaks quietly. This site's status page fetches every sibling's file and renders each row from that file's own numbers, so the reader refuses a file it cannot read rather than throwing inside the render: a member serving the dialect without a `legs` or `packs` array is shown as not serving it, with the reason, and the other rows still render. A leg with no verdict reads `unjudged`, never `PASS`. And the file's own single `ok` gets a column of its own - `true`, `false`, or `not stated` when the member does not carry one - because a member can say `ok: false` while every leg and pack row it serves reads `PASS`, and a table that drops the boolean shows that member as green. Those functions live in `web/src/familyStatus.js` and the status battery drives them, so the reader's rules are tested rather than hoped for.

That shape is the family's, not this repo's: `family-status@1` is the dialect every struct-family member serves at `/status.json`, so any member can read any other member's file with one schema. The status page on this site reads the family that way, live, and renders a member that is not serving the dialect yet as its own empty row rather than a default pass.

## Conformance is language-neutral

The unit of exchange is the declaration (`relations.json`) and the verdict (`lint --json`), both plain JSON. A host in another language passes `conformance/cases/` and is conforming; it need not depend on this repo at all. That is what makes the grammar a standard rather than one implementation's behavior.

## What is deliberately not here

- No schema system. tresridge declares edges, not fields.
- No runtime loader. The spec governs the declaration and the refusals; each host keeps its own loader.
- No inference at check time. The rule seeds a declaration, never replaces one.
- No cross-host graph merge in v1.
- No suppression without a record. A refusal is excused by a baseline with a reason and a clock, or it is not excused.
- No daemon, no server, no registry protocol. Distribution is git and npm.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/about' | relative_url }}">about the project</a> ·
<a href="{{ '/discussions/' | relative_url }}">release posts</a></p>
</div>
