---
permalink: packs/
layout: default
title: Packs and host rules
description: "A host extends the lint by adding rules, never by forking it. Host modules and packstruct packs run through the same pipeline under two laws: no invented codes, no weakened refusals."
nav_order: 9
---

# Packs and host rules

A host almost always has one law the shared grammar cannot know about: a naming rule, a required field, a cross-family constraint of its own. The way to add it is a rule, never a fork.

## Host rules

`lint(tree, decl, { extraRules, vocabulary })` takes host rules, and the CLI loads them with `--rules`:

```js
// my-rules.mjs
export const rules = [
  {
    code: 'my-project/no-empty-name',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      for (const r of ctx.tree.records) {
        // field values are raw source text, quotes included: '""' is an empty string
        if ((r.fields.get('name') || '').trim() === '""') {
          out.push({ code: 'my-project/no-empty-name', record: r.file, detail: 'name is empty' });
        }
      }
      return out;
    },
  },
];
```

`ctx` carries `tree` (families, records, edges), `decl` (the declaration being enforced), `declFamily` (family key to family row), `vocabulary` (the codes this run accepts), and `knownFamilies` (a Set of family keys). A finding is `{ code, record, field?, target?, detail }`, and its `code` must be one of those vocabulary entries.

```bash
npx tresridge lint data/ --rules ./my-rules.mjs
```

Two laws bind a host rule:

1. **It may not invent a code.** The code must be in the vocabulary the host handed the lint, or the run refuses the module as `rules-invalid` (exit 2, before any verdict: the host's contract is what is wrong, not the corpus). A *baseline* naming a code the vocabulary does not carry is the finding `unknown-rule`, which is a different question. Adding a code is a data edit to the host's own `refusals.json`, not a fork.
2. **It may not weaken a standing refusal.** Host rules add findings. No hook removes one; a refusal is excused only by a baseline, on the record, with a reason and a clock.

A rule's `severity` is the default for its findings, and a finding may override it per instance (`{ code, record, severity: 'warning', detail }`). A rule declaring `warning` produces warnings, not violations: warnings are printed and do not fail the run. Core codes keep their vocabulary severity whatever a host rule says, which is the second law above.

`scope` decides when the rule runs: `'tree'` (the default) after the tree is read, `'declaration'` against the declaration itself.

## Packs

A pack is the durable form of that bundle: a directory carrying a `pack.json` and an entry module, conforming to [packstruct](https://github.com/dhaupin/packstruct) v1. A pack's `checks[]` are host rules: the same objects, run through the same pipeline, bound by the same two laws. Its `vocabulary` is merged into the run before its rules are judged, so a pack adds codes exactly as a host module does.

Every finding a pack produces is stamped with the pack's name, so a verdict can name the law that refused it.

```bash
npx tresridge lint data/ --packs ./packs          # a packs root
npx tresridge lint data/ --packs ./packs/godot    # one pack
npx tresridge lint-packs ./packs --deep           # check the packs against the spec
```

A directory carrying `pack.json` is one pack. Any other directory is a packs root. A child with no `pack.json` is a grouping directory - `packs/<group>/<pack>` is the layout this repo ships and both hosts use - so the loader descends through it and arms the packs underneath. A grouping directory that leads to no pack is named rather than failed on, and a `--packs` that armed nothing says `packs: none loaded - no pack.json in <the dirs it looked in>`. Only a *missing* manifest earns that allowance: a `pack.json` that exists and cannot be read - a pipe, a device, unparseable JSON - is `packs-invalid` naming the file, because a pack that was named and then not armed is not a grouping directory. A pack declaring a `requires` token the run root does not provide is skipped by name, never silently dropped.

`packs/public/godot-shapes/` in this repo is the reference shape, and it ships in the npm package. Its `pack.json` is packstruct's manifest plus two tresridge keys - `adds`, the codes it contributes, and `vocabulary`, the file carrying them - and its entry module exports the same array as `checks` (what tresridge reads) and as the default export (what packstruct's `check` profile reads), so one artifact serves both consumers without a copy that can drift.

`lint-packs` is the gate for the pack itself: it checks the manifest grammar, the entry contract, and that every code the pack names is one it declares. A pack that passes here can still be refused by a tree that does not provide its `requires` token - that is a skip by name, not a failure.

A directory under the packs root that holds files but no `pack.json` is `unpackaged`, a warning that names the directory and what it holds. The loader's own walk already collected those directories and the lint threw the list away, so renaming `pack.json` by accident removed a whole pack from a run that printed `1 pack(s) checked` and nothing else - the same silent drop the tree lint refuses with `not-a-tree-root`. A README on its own is not a pack claim and says nothing; the summary carries the count (`2 of 2 pack(s) checked, 1 dir(s) hold no pack.json`) and `--json` carries `packsSkipped` beside `packsFound`.

`--deep` is where a pack's `armedCoverage` stops being prose. packstruct confirms the declared row ships inside the pack and never runs it - *runs are the host's business* - so the host runs it: `node <row>`, exit 0 or a refusal. Two shapes that used to pass are refused now, and both were live in this repo before the walk that found them:

- a row that ships but **points out of the pack** (`test/run.mjs -> /etc/hostname`), which the lexical test accepted because the path is relative, has no `..`, and exists. Containment is resolved now, not read;
- a row that ships inside and **exits nonzero**, which nothing noticed because nothing ran it. The refusal is `armed-run`, and it quotes the row's own first error line - a stack frame is not a reason.

What the host cannot know is whether the row *arms* anything: a row that exits 0 having asserted nothing is a passing row. That is the honest limit of the declaration, and it is why the gate records the row's output (`ARMED <pack> <row> (exit 0, 312 byte(s)): ...`) instead of a bare tick.

A row is a program, so its output is not bounded by anything the pack declares. A row that printed two megabytes on one line used to be echoed into the terminal whole, one line of it, and a row past the buffer was refused with `spawnSync ... ENOBUFS` - true, and useless to the person holding the pack. The host now runs the row with an explicit 4 MB buffer, clips what it keeps to 8 KB at each end, and says `printed more than its 4 MB output buffer` when a row exceeds it. The `ARMED` line carries the row's real byte count and how much was clipped, and each echoed line is cut at 160 characters, so a lint stays a lint.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/cli' | relative_url }}">the CLI reference</a> ·
<a href="{{ '/status' | relative_url }}">where the project stands</a></p>
</div>
