---
permalink: what/
layout: default
title: What tresridge is
description: "One relation grammar over a tree of records: a family is a directory, an id is a filename stem, an edge is a field. Five edge kinds, one declaration, one lint."
nav_order: 2
---

# What tresridge is

tresridge is a relation grammar and the lint that enforces it. Point it at a tree of records and it tells you what families you have, which fields point at other families, and which of those pointers break. The tree does not change shape to adopt it.

## Three units, named

Most confusion about a graph like this comes from one word doing three jobs. These are separate units, and keeping them separate is what makes the numbers checkable:

| Unit | Meaning |
|---|---|
| family | one directory of records, bound to one schema |
| record | one file in that directory; its filename stem is its id |
| edge | one field on a family's records that points at another family |

An edge is declared once, per `(family, field)`, in a `relations.json` beside the tree. The runtime loader, the authoring docs, and the site all read that one declaration; no consumer restates an edge.

## The grammar, in one screen

```text
family  npc    { schema: "NpcData",   idPrefix: "npc_" }
family  quest  { schema: "QuestData", idPrefix: "quest_" }

edge    quest.giver_npc_id           -> npc    kind: ref
edge    quest.required_quests        -> quest  kind: refs
edge    loot_table.entries[].item_id -> [weapons, armors, resources, ...]  kind: nested
edge    book.<skill>_<tier>          -> skill  kind: virtual
edge    npc_offering.service_id      -> (a class name, not an id)          kind: literal
```

A union target (the bracketed list) is how ids that live across several directories stay one edge. The `[]` in a field path marks the array step and is optional to write; both spellings name the same edge.

## The five kinds

| Kind | What it points at |
|---|---|
| `ref` | one id, one family |
| `refs` | an array of ids, one family |
| `nested` | a path into an array of dicts |
| `virtual` | a value resolved by a pattern, with no file behind it |
| `literal` | a `_id`-shaped field that is not a reference at all |

`literal` is the honesty kind. A field can end in `_id` and still not be an edge: an external system's key, a hash, a free-form tag. Declaring it keeps the "every `_id` field is accounted for" rule honest instead of tolerant.

## Inference seeds, the declaration decides

One convention drafts a declaration:

> The target family is the last family token in the field name, pluralised.
> `giver_npc_id` to `npc`, `source_zone_id` to `zones`, `secondary_loot_table_id` to `loot_tables`.

That is inference, and it exists so adoption starts from the tree you already have. It is not the contract: a check that guessed at check time would be exactly the brittleness the lint exists to remove.

On the reference deployment the rule drafts 57 of 73 declaration edge pairs and leaves 16 fields for a human - a dated snapshot measured 2026-11-17 and recorded in `labs/reference-deployment.md`, because a number this repo cannot re-run belongs in a log with its date, not in a gate.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/why' | relative_url }}">why it exists</a> ·
<a href="{{ '/start' | relative_url }}">adopt it in three steps</a></p>
</div>
