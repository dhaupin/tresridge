---
permalink: start/
layout: default
title: Adopt it in three steps
description: "Graph the tree you already have, confirm the declaration, then gate on one lint. Includes the exit contract, the CI wiring, and the reader seam for a tree that is not .tres."
nav_order: 4
---

# Adopt it in three steps

Start from truth, not a blank page. Inference drafts the declaration, a human confirms it, and one lint holds it from then on.

## 1. Graph

Read the tree you already have. Families, records, and every edge the naming convention can infer:

```bash
npx tresridge graph data/ --out relations.json
```

`graph` never overwrites an existing declaration, with or without `--out`. If the file is there it refuses (`graph-out-overwrites`, exit 2) and asks for `--out` elsewhere, or for `--against` to diff instead. Writing the same draft twice is a no-op write; `--force` is how you say you mean to replace a file, and you should read it first - a draft carries no `kind`, no `required`, and no decision a human made.

## 2. Declare

Open `relations.json` and correct the draft. A union edge, a virtual edge, or a field that only looks like a reference is one row. The residue `graph` could not resolve is listed with its count, and a `literal` row is how a non-reference `_id` field is retired from the list.

The declaration is authoritative from this point. The lint never infers at check time.

## 3. Lint

```bash
npx tresridge lint data/
```

Exit `0` clean, `1` on violations, `2` when the run could not happen at all. In CI:

```yaml
- run: npx tresridge lint data/
- run: npx tresridge graph data/ --against relations.json
```

The second line is the drift gate. It fails when the tree has an edge no row names, when a row names an edge the tree no longer has, or when a row targets another family or carries another kind. Widening a row to a union that still contains the inferred target is a refinement, not drift.

## Reading the summary

```bash
npx tresridge doctor data/          # families, records, edges, residue, violations
npx tresridge rules                 # the refusal vocabulary this lint carries
npx tresridge doctor data/ --json   # the same summary as data
```

`doctor` is the adoption view: it reports what the tree holds and how much of it still needs a decision. `rules` prints the codes, so a host can read the vocabulary without reading the source.

## A tree that is not `.tres`

The grammar was never format-specific. A family is a directory, an id is a filename stem, an edge is a field. Pass a reader module and the lint walks your tree instead of the `.tres` one:

```bash
npx tresridge lint data/ --reader ./my-reader.mjs
```

```js
// my-reader.mjs
export const reader = {
  name: '.json',                 // a label; `ext` is the suffix when the two differ
  ext: '.json',
  walk(root) { /* ABSOLUTE record paths, recursively */ },
  parse(file) { /* { id, idDeclared, scriptClass, fields, nested } */ },
}
```

`fields` is a `Map` of a record's top-level fields and `nested` is a `Map` of outer key to `Map` of inner key to values, which is what a nested edge (`entries.item_id`) reads. The values in both are **raw source text, quotes included** - `'"zn_a"'`, not `'zn_a'` - because that is what the `.tres` parser yields and the id reader scans for quoted values.

That detail is the trap. A reader that returns bare strings parses fine, finds no quoted values, and reports **0 edges and a clean lint**. Nothing errors, and the verdict is honest about an empty input. Build the value with `JSON.stringify(id)`, and run `graph` first to confirm the edges are seen before trusting a clean `lint`.

Everything downstream - families, ids, edges, every refusal - is unchanged, so a dangling reference in a JSON tree is the same refusal with the same code. The module is refused by name when it does not export `walk` and `parse`, when `fields` is not a `Map`, or when `walk` returns a relative path; a `parse` that throws is reported as `unparseable-record` against that file.

The full contract, including what each refusal at the seam names, is in the [CLI page](/tresridge/cli/#the-reader-seam).

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/spec' | relative_url }}">the v1 grammar</a> ·
<a href="{{ '/refusals' | relative_url }}">the refusal vocabulary</a></p>
</div>
