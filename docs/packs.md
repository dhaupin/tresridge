---
permalink: packs/
layout: default
title: Packs and host rules
description: "A host extends the lint by adding rules, never by forking it. Host modules and packstruct packs run through the same pipeline under two laws: no invented codes, no weakened refusals."
nav_order: 7
---

# Packs and host rules

A host almost always has one law the shared grammar cannot know about: a naming rule, a required field, a cross-family constraint of its own. The way to add it is a rule, never a fork.

## Host rules

`lint(tree, decl, { extraRules, vocabulary })` takes host rules, and the CLI loads them with `--rules`:

```js
// my-rules.mjs
export const rules = [
  { code: 'my-project/no-empty-name', severity: 'violation', scope: 'tree',
    run(ctx) {
      const out = []
      for (const r of ctx.tree.records) {
        if (/^name\s*=\s*""/.test(r.fields.get('name') || '')) {
          out.push({ code: 'my-project/no-empty-name', record: r.file, detail: 'name is empty' })
        }
      }
      return out
    } },
]
```

```bash
npx tresridge lint data/ --rules ./my-rules.mjs
```

Two laws bind a host rule:

1. **It may not invent a code.** The code must be in the vocabulary the host handed the lint, or the run refuses it as `unknown-rule`. Adding a code is a data edit to the host's own `refusals.json`, not a fork.
2. **It may not weaken a standing refusal.** Host rules add findings. No hook removes one; a refusal is excused only by a baseline, on the record, with a reason and a clock.

## Packs

A pack is the durable form of that bundle: a directory carrying a `pack.json` and an entry module, conforming to [packstruct](https://github.com/dhaupin/packstruct) v1. A pack's `checks[]` are host rules: the same objects, run through the same pipeline, bound by the same two laws. Its `vocabulary` is merged into the run before its rules are judged, so a pack adds codes exactly as a host module does.

Every finding a pack produces is stamped with the pack's name, so a verdict can name the law that refused it.

```bash
npx tresridge lint data/ --packs ./packs          # a packs root
npx tresridge lint data/ --packs ./packs/godot    # one pack
npx tresridge lint-packs ./packs --deep           # check the packs against the spec
```

A directory carrying `pack.json` is one pack. Any other directory is a packs root whose children are packs. A pack declaring a `requires` token the run root does not provide is skipped by name, never silently dropped.

`packs/public/` in this repo is the reference shape, and it ships in the npm package. It is the same artifact the wider struct family reads, so one pack serves tresridge and its neighbours.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/cli' | relative_url }}">the CLI reference</a> ·
<a href="{{ '/status' | relative_url }}">where the project stands</a></p>
</div>
