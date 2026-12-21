---
permalink: discussions/announcing-v1.3.0/
layout: default
title: Announcing tresridge v1.3.0
description: The reader cut. A JSON tree lints without a module of the host's own, a warning prints what it found, and the docs stop describing a seam the code does not have.
version: 1.3.0
---

# Announcing tresridge v1.3.0

`tresridge@1.3.0` is the reader cut. No grammar moved, no `schemaVersion` bump, and a declaration written against SPEC v1 is read here without a change. What is new is the seam every non-`.tres` host was writing by hand, and the shell the docs and the publish lane are rendered from.

## The module every host wrote twice

The `--reader` seam has been in the spec since v1: a host whose records are not `.tres` supplies `walk(root)` and `parse(file)`. That is the right shape, and it left every host writing the same forty lines to read JSON. A tree of `.json` records is the common case, not the exotic one.

`--reader json` is that reader, shipped:

```bash
npx tresridge lint ./tree --reader json
```

A record is an object. Its `id` string is the declared id, and it faces the same filename law as a `.tres` file: under a family whose `idPrefix` is `zn_`, the record with id `zn_haven` is `zn_haven.json` only when the prefix is empty, and `zn_zn_haven.json` when it is not. That is not a new rule invented for JSON - it is the rule the `.tres` reader already applies, and the point of a second reader is that it reads under the same law rather than a friendlier one.

Every value is handed on as raw source text, quotes included, so the id scanner sees a quoted id and a field map behaves the way a host already expects. `node_modules` and dot-directories are skipped. The reader is also importable, as `tresridge/readers/json`, so a host that needs `walk` and `parse` for something else can wrap it instead of rewriting it.

A tree that is clean says so:

```text
tresridge lint: 2 families, 2 records, 1 edges
  0 violation(s), 0 warning(s)
```

And a tree that dangles is refused by name:

```text
  FAIL  dangling-ref  npcs/npc_npc_smith.json .home_zone_id  edge npcs.home_zone_id -> zones, "zn_gone" not found
  1 violation(s), 0 warning(s)
```

Both of those are the real output of the shipped package over a two-family tree, not a sketch.

## The declaration was being read as a record

Writing the reader surfaced a defect that only a file-walking reader can have. `walk` returns every file of its suffix, so a JSON tree that keeps its own `relations.json` at the root handed the walker a record - and the root then read as a family whose children are records:

```text
tresridge: not-a-tree-root: the root's children are records, not families (1 family key(s) end in .json)
```

The refusal was correct about the shape it saw and wrong about the cause. A `.tres` tree never hits this, because the declaration is not a `.tres` file. The fix is at the seam, not in the JSON reader: the caller tells the tree which paths are not records, and `readTree` drops them before the root is judged. Any reader gets the same protection, and a JSON tree keeps its declaration where every other tree keeps it.

## A warning that printed nothing

The `WARN` row rendered its record, field, and target unconditionally. A finding reported at tree scope carries no field and no target - every pack rule is written that way, and so is the `required: false` downgrade - so the row printed:

```text
  WARN  test/warn-only  npcs/npc_smith.tres .undefined -> ""
```

The finding had a `detail`, which is the one thing it did carry, and the row dropped it. `FAIL` had always fallen back to the detail; `WARN` now does too. Two CLI cases arm it: a tree-scope warning prints its detail, and the output contains no `undefined`.

## The docs described a seam the code does not have

The pages for the reader seam showed `walk` returning `[{ family, file, fields }]` and `parse` returning a field map. The real seam is `walk(root) -> absolute paths` and `parse(file) -> { id, idDeclared, scriptClass, fields, nested }`, with values as raw source text. A reader written from the old snippet parses, finds no quoted values, and reports zero edges over a clean lint - the silent pass this project exists to refuse, published in its own documentation.

That is fixed, along with `docs/packs.md`, which matched a rule against `r.fields.get('name')` as if the map held a source line. The field map holds the value (`'""'`), so the example could never fire. It now shows the real `ctx` and the real finding shape.

## The shell, and a lane that had been removed

`coreforge update` took the shell from 1.7.0 to 1.10.2 in one cut. The landing components, the docs layout, the theme boot, and the apps menu are the current shell, and three pages arrive with it: connectors, a monorepo's docs, and the publish lanes. They are listed in the nav rather than left orphaned, because the docs-links gate refuses an unlisted page.

One consequence is worth naming. The publish lane had been rendered before `site.config.js` declared `release.publishers`, so the update read the tree as a site that publishes nothing and removed the lane. `coreforge publish declare` re-rendered it from the config, and the `RELEASE LANE` gate now reads the declaration instead of assuming one. A lane that exists without a declaration is a lane nobody can regenerate.

Two files the update reports as conflicts are merged by hand, and both keep a site edit: the stylesheet keeps the lockup cap this site added, and the config keeps this tree's identity while taking the shell's new keys.

## The numbers, measured

Every figure below came from installing the built 1.3.0 tarball, not from the dev tree.

The tarball is 26 files and 86103 bytes. A clean install answers `--version` with `1.3.0` and resolves `types` to `./src/lint.d.mts`. `tresridge/readers/json` exports `jsonReader`, `parseJson`, and `walkJson`. The committed fixture lints at 6 families, 13 records, and 11 edges, with 0 violations and 0 warnings. The refusal vocabulary is 15 codes. `lint-packs` reports 1 pack checked, 0 violations, 0 warnings.

## Adopting it

A `.tres` host with a correct declaration has nothing to do beyond the version bump. A host with JSON records can drop its own reader:

```bash
npx tresridge lint ./tree --reader json
npx tresridge lint ./tree --reader json --packs ./packs   # pack rules run the same way
```

If you run packs, look at the `WARN` rows once: a warning that used to print `.undefined -> ""` now prints its detail, so a warning you had learned to ignore may be saying something specific.

## What 1.3.0 promises

The same thing 1.0.0, 1.1.0, and 1.2.0 promised. A declaration written against SPEC v1 keeps its meaning across 1.x, and a refusal code keeps its meaning. `schemaVersion` stays 1. The reader is an addition to a seam the spec already defined, and the two verdict fixes make a check that was already running report what it found.

## Getting it

```bash
npx tresridge --version     # 1.3.0
npm i -D tresridge
```

Source, spec, and the refusal vocabulary live at [github.com/dhaupin/tresridge](https://github.com/dhaupin/tresridge). The spec in `spec/SPEC.md` is the normative source; the CLI implements it.
