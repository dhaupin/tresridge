---
permalink: spec/
layout: default
title: The v1 grammar
description: "The directory contract, the family and edge tables, the five kinds, and the resolution rule. Normative source is spec/SPEC.md in the repo."
nav_order: 5
---

# The v1 grammar

This page is the working summary. The normative source is [`spec/SPEC.md`](https://github.com/dhaupin/tresridge/blob/main/spec/SPEC.md) in the repo, and where the two disagree the spec wins.

## The directory contract

```text
<tree-root>/
  <family>/          # one directory per family
    <idPrefix><id>.tres   # the filename IS the id: idPrefix + id
  relations.json     # the declaration: families and edges
```

The contract root is the tree root: the directory whose children are family directories. Never one family directory, and never a directory above it. A root above the tree collapses every record into one family, so no edge resolves and the run looks clean; a root below it turns every record into its own family. Both refuse with `not-a-tree-root`, and a root holding no records refuses with `empty-tree`.

## The family

A family is one directory of records bound to one schema. Three optional fields, and one law:

| Field | Rule |
|---|---|
| `key` | the directory name, and it must match it |
| `schema` | the schema its records declare; a mixed family declares none |
| `idPrefix` | the id stem, when the host uses one |
| filename | is the id, always: `idPrefix + id`, so the id a record declares is the stem without the prefix |

A mixed family is a real thing: one directory whose records carry different schemas declares no schema, and each record's own declaration stands.

A key the matcher does not read is refused by name (`unknown-rule`), on a family entry and on an edge row alike, because a key nobody reads is a rule that reads less than it says: `idPreifx` leaves the prefix law off, `requird` hands a dangling ref back to the defaults, and both used to leave a clean verdict behind them.

## The record

The body of a record is host-owned in full. Exactly one law is shared:

> The filename IS the id. Under a family's `idPrefix` the declared id is the stem without the prefix - `achievement_bloom_contained.tres` carries id `bloom_contained` - so a record that declares the prefixed form is refused by name rather than quietly expected at a doubled filename. A record whose declared id disagrees with its filename is a load refuse, not a silent success.

Two corollaries follow. Two records with one id are refused as `duplicate-record-id`, and an id-less record is keyed by its path so two of them stay two records. A file that cannot be read as a record is refused as `unparseable-record`, never read as an empty one.

A record is a file the tree carries, not a path that resolves to one. A FIFO, socket or device where a record belongs is `unparseable-record` with the kind named - reading it would block the run forever - and a symlink that resolves outside the tree is `unparseable-record` too, because the record would be a file the tree does not have. A link that stays inside the tree is a record. The declaration is a file for the same reason: a `relations.json` that is a pipe is refused as `declaration-unparseable` instead of hanging, and `graph --out` writes to a file, never through a link.

## The edge

An edge is one field on a family's records that points at another family, declared once per `(family, field)`.

| Field | Rule |
|---|---|
| `field` | the field carrying the reference; `entries[].item_id` names the array step |
| `target` | a family key, an array of keys for a union, or a virtual pattern |
| `kind` | `ref`, `refs`, `nested`, `virtual`, or `literal` |
| `required` | default `true`; `false` acknowledges a dangling target without refusing it |

Two rows for the same `(family, field)` are a declaration error (`duplicate-edge`), never a last-wins merge.

## The five kinds

| Kind | Meaning | Example |
|---|---|---|
| `ref` | scalar id to one family | `giver_npc_id` to `npc` |
| `refs` | array of ids to one family | `required_quests` to `quests` |
| `nested` | path into an array of dicts | `entries[].item_id` to `items` |
| `virtual` | resolved by pattern, no file | `book_<skill>_<tier>` to `skills` |
| `literal` | `_id`-shaped, not a reference | an external system's key |

A virtual edge carries a `pattern`, and every stem capture in the value must resolve as an id in its own family. A virtual edge with no pattern is refused as `unknown-rule`, because without one it would be a silent skip.

## The resolution rule

> The target family is the last family token in the field name, pluralised.

This is inference. It drafts a declaration and never replaces one, and a conforming lint does not apply it at check time.

## Changing the grammar

An additive change (a new edge kind, a new host-owned family) never moves the grammar number. A non-additive change carries all of: a `schemaVersion` bump on the declaration, a MIGRATION-NOTE row with the old and new shape, refusal wording for the old shape, and receipts from every host that pins the spec. Nothing migrates at check time: the lint reads a declaration or refuses.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/refusals' | relative_url }}">the refusal vocabulary</a> ·
<a href="{{ '/packs' | relative_url }}">packs and host rules</a></p>
</div>
