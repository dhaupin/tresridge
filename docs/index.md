---
permalink: /
layout: default
title: tresridge docs
description: The .tres relation standard - declare the edge, resolve or refuse, and get the refusal at author time instead of in playtest.
nav_order: 1
---

# tresridge docs

Point tresridge at the tree you already have. It tells you what you have, what dangles, and what is undeclared, before you write a single declaration. One edge grammar and one resolution contract turn a directory of records into a declared graph, and one lint refuses a dangling or undeclared reference at author time.

**Core law:** declare the edge, resolve or refuse. The edge declaration is the shared-facts column; everything else about a record is host-owned and never refused.

The [CLI](/tresridge/cli/) page covers the verbs that read, derive, and judge a tree.

The package page is [npmjs.com/package/tresridge](https://www.npmjs.com/package/tresridge) (published to npm, so `npx tresridge` resolves).

## The one-line pitch

**Declare the edge, resolve or refuse.** A dangling id is not an error in most trees; it is a warning in a log nobody reads. tresridge moves that refusal from playtest to author time, with a filename.

## The resolution rule

A single convention resolves most edges with no declaration:

> The target family is the last family token in the field name, pluralised.
> `giver_npc_id` to `npc`, `source_zone_id` to `zones`, `secondary_loot_table_id` to `loot_tables`.

This is inference, not the contract. It seeds a declaration; the declaration is authoritative. Measured on the reference deployment, the rule resolves 57 of the host's 73 declared edge pairs and leaves 16 to declare by hand.

## Three commands, in order

```bash
npx tresridge graph data/ --out relations.json   # read the tree you already have
npx tresridge doctor data/                       # what needs a human decision
npx tresridge lint data/                         # the gate CI calls
```

`graph` never overwrites a declaration you have already edited, and it never infers at check time - inference seeds the file, then the file is the truth.

## Where to go next

- [What tresridge is](/tresridge/what/): the three units, the five kinds, and what inference does.
- [Why it exists](/tresridge/why/): the failure classes, and why a refusal beats a warning.
- [Adopt it in three steps](/tresridge/start/): graph, declare, lint, with the exit contract and the reader seam.
- [The v1 grammar](/tresridge/spec/): the directory contract, the family and edge tables, the resolution rule.
- [The refusal vocabulary](/tresridge/refusals/): every code, its severity, and how a baseline excuses one.
- [Packs and host rules](/tresridge/packs/): extending the lint without forking it.
- [The CLI](/tresridge/cli/): the verbs, the flags, the reader seam, and the exit codes.
- [Recipes](/tresridge/recipes/): CI wiring, the four refusals you will meet first, and a baseline that expires.
- [The family it speaks](/tresridge/family/): packstruct packs, the roster entry, and the shell it is stamped from.
- [Status](/tresridge/status/) and [about](/tresridge/about/): where the project stands, and what it refuses to be.
