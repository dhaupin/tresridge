---
permalink: recipes/
layout: default
title: Recipes
description: "The CI wiring for the three common hosts, the four refusals you meet first and what each one is asking for, a baseline that expires, and adopting a tree that is not .tres."
nav_order: 10
---

# Recipes

Short answers to the questions that come after the first `lint`. Every command here is the same CLI, and every refusal names the file it came from.

## CI, in three shapes

One line is the gate: `lint` exits `1` on a violation and `2` when the run could not happen, so a pipeline fails without parsing anything. Add the drift gate beside it when the declaration is committed.

**GitHub Actions.** The action refs are pinned to a SHA in this repo's own workflows; copy the pattern rather than a floating tag.

```yaml
- name: tresridge
  run: |
    npx tresridge lint data/
    npx tresridge graph data/ --against relations.json
```

**GitLab CI.**

```yaml
tresridge:
  image: node:22
  script:
    - npx tresridge lint data/
    - npx tresridge graph data/ --against relations.json
```

**Make.** A host that already has a `make check` does not need a runner at all.

```make
lint:
	npx tresridge lint data/
```

Pin the package version in the host's own lockfile (`npm i -D tresridge`), not in the CI file: the grammar is versioned separately, so a patch release must not change a verdict.

## The four refusals you meet first

Each one is asking for a decision, and each decision is a row.

| Refusal | What it is asking for |
|---|---|
| `not-a-tree-root` | the path you passed is above or below the tree. Pass the directory whose children are family directories. |
| `undeclared-family` | a directory holds records and no family row names it. Add the family, or move the records out. |
| `undeclared-edge` | a field ends `_id` or `_ids` and no edge declares it. Declare the edge, or declare it `literal` if it is not a reference. |
| `dangling-ref` | a declared edge points at an id no record carries. Fix the value, fix the target family, or record a baseline with a clock. |

The first two are adoption-time and usually disappear after one `graph` plus one edit. The last two are the ones that recur, which is why the vocabulary separates them: one says "you have a graph you have not declared", the other says "the graph you declared does not hold".

## A baseline that expires

A host that must ship with a known refusal records it in `relations.json` with a reason and a date. The row is the mitigation; the expiry is the teeth.

```json
{
  "baselines": [
    {
      "code": "dangling-ref",
      "record": "loot_tables/loot_bandit.tres",
      "field": "currency_id",
      "reason": "gold resolves at load; tracked in SYN-4471",
      "expires": "2026-12-31"
    }
  ]
}
```

On 2027-01-01 the refusal returns as `baseline-expired`, and the build fails on a date nobody had to remember. A baseline that stops matching is reported as `baseline-unmatched`, so a stale excuse can be retired instead of quietly widening.

`record` and `field` accept `*` and `?` globs. A key the matcher does not read is refused, so a typo cannot silently turn a narrow row into a catch-all.

## Adopting a tree that is not `.tres`

The order matters, because the failure mode here is silent:

1. Write the reader module (`walk` and `parse`, per [the reader seam](/tresridge/cli/#the-reader-seam)).
2. Run `graph` with it and read the edge count. If it is 0, the reader is returning values that are not raw source text - stop here rather than trusting a clean lint.
3. Run `lint` with the same `--reader`. Every refusal is unchanged from the `.tres` case.

```bash
npx tresridge graph content/ --reader ./json-reader.mjs --out relations.json
npx tresridge lint content/ --reader ./json-reader.mjs
```

## A declaration per tree, not per repo

`--decl` defaults to `<tree>/relations.json` and then `./relations.json`, so a repo holding several trees keeps one declaration beside each and a command run from the repo root cannot judge the wrong one.

```bash
npx tresridge lint game/data/        # reads game/data/relations.json
npx tresridge lint tools/data/       # reads tools/data/relations.json
```

The same rule makes the drift gate per tree: `graph game/data/ --against game/data/relations.json` never compares one tree's declaration against another's.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/cli' | relative_url }}">the CLI reference</a> ·
<a href="{{ '/refusals' | relative_url }}">the refusal vocabulary</a></p>
</div>
