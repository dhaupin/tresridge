---
title: How a tree gets checked
description: "Read the tree, take one declaration, resolve five kinds of edge, refuse by name. What the lint does in order, and the exit codes a pipeline branches on."
nav_order: 4
---

A lint that is easy to trust is one whose steps you can name. There are five, and each one either produces a fact or a refusal.

## 1. Read the tree

The tree is a directory of directories of record files. A directory is a family; a file's name without its extension is the id of a record. Nothing is registered, nothing is imported: the lint reads what is on disk and reports what it finds.

A record is a file the tree carries, not a path that resolves to one. A FIFO, a socket or a device where a record belongs is refused by name, because reading it would wait forever, and a symlink that resolves outside the tree is refused because the record would be a file the tree does not have. A link that stays inside the tree is a record like any other.

## 2. Take one declaration

Edges live in `relations.json` beside the tree, one row per `(family, field)`. The runtime loader, the authoring docs and this site read that same file; no consumer restates an edge, so there is one place to be wrong and one place to fix it.

`tresridge graph` drafts that declaration from a tree you already have: the target family is the last family token in the field name, pluralised, so `giver_npc_id` points at `npc` and `source_zone_id` at `zones`. That is inference, and it is only a draft - a draft carries no `kind`, no `required`, and no decision a human made. Adoption starts from the tree you have; the gate runs on the declaration you accepted.

## 3. Resolve every edge

Five kinds cover a real tree:

| kind | what it points at | how it resolves |
| --- | --- | --- |
| `ref` | one id, one family | the value must be an id in the target family |
| `refs` | an array of ids, one family | every element must resolve |
| `nested` | a path into an array of dicts | every `item_id` under the path must resolve |
| `virtual` | a value with no file behind it | every `<stem>` capture must resolve in the family `virtualFamilies` maps it to |
| `literal` | an `_id`-shaped field that is not a reference | nothing: the field is accounted for and left alone |

The fifth kind is the honesty kind. A field can end in `_id` and still be an external system's key, a hash or a tag. Declaring it `literal` keeps the rule that every `_id` field is accounted for from turning into a rule that every `_id` field is a reference.

## 4. Refuse by name

A finding carries a code, a severity, the file and the field. Violations fail the run; warnings do not, and the vocabulary says which is which. A code the vocabulary does not carry is itself a refusal, so a host cannot quietly invent one.

The exit status is the whole interface:

| exit | meaning |
| --- | --- |
| `0` | clean: every declared edge resolved, every `_id` field accounted for |
| `1` | violations: the tree is wrong, and the list names where |
| `2` | the run could not happen: a bad declaration, a tree that is not a directory, a pack that will not load |

Exit `2` is separate from exit `1` on purpose. A pipeline that treats "the corpus has a dangling reference" and "the declaration is a typo" as the same failure learns to ignore both.

## 5. Excuse on the record, or not at all

There is no `--ignore`, no `--force`, and no comment that silences a finding. A refusal is excused by a baseline: a row in the declaration with a reason and a clock. When the clock passes the refusal returns as `baseline-expired`, and a baseline that no longer matches anything is reported as `baseline-unmatched` so it can be retired.

That is the difference the whole tool turns on. A suppression hides a refusal; a baseline records one, with an author and an expiry, and the report says when the excuse ran out.

## What it does not do

It does not fix the tree, rewrite the declaration, or decide which family an ambiguous field belongs to. It reads, it compares, and it names what disagrees. Everything it decides is a function of the files on disk and the declaration beside them, so two runs over one commit give the same verdict - which is what makes the verdict worth gating on.
