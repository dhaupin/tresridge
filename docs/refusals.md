---
permalink: refusals/
layout: default
title: The refusal vocabulary
description: "Fifteen named codes, each with a severity and the spec section that defines it. The vocabulary is data, so the table below is generated from it and a drift fails the suite."
nav_order: 6
---

# The refusal vocabulary

A refusal is a named code, not a stack trace and not a silent pass. Every code a conforming lint emits appears in `spec/refusals.json`, and every code in that file has a rule in `src/rules.mjs`. `scripts/check-vocabulary.mjs` refuses when the two disagree in either direction, and the spec's own table is generated from the same file.

<!-- BEGIN GENERATED: refusal vocabulary -->

| Code | Severity | Spec | Fires when |
|---|---|---|---|
| `undeclared-family` | violation | 2 | a directory holds records but no family declares it |
| `name-dir-mismatch` | violation | 2 | a family key disagrees with the directory it is declared for |
| `schema-mismatch` | violation | 2 | a family declares a schema and a record in it carries a different one |
| `filename-id-mismatch` | violation | 3 | a record's declared id disagrees with its filename stem (the stem is idPrefix + id, so the declared id is the stem without the prefix) |
| `unparseable-record` | violation | 3 | a .tres file cannot be read as a record: unresolved merge-conflict markers, binary content, or a body with neither a [resource] section nor any field line |
| `duplicate-record-id` | violation | 3 | two records in one family declare the same id (the filename IS the id, so one id means one record; id-less records are keyed by path and exempt) |
| `undeclared-edge` | violation | 7 | a field ends _id/_ids and no edge declares it, and it is not literal |
| `dangling-ref` | violation | 7 | a declared edge names a target no record in the target family carries |
| `cycle` | violation | 7 | a declared scalar ref chain returns to its start |
| `duplicate-edge` | violation | 4 | two edges declare the same (family, field) |
| `unknown-rule` | violation | 7 | a host module, pack, or baseline carries something the matcher cannot honour - a code the vocabulary does not carry, an unread key, or a clock nothing can read |
| `baseline-expired` | violation | 9 | a baseline's expiry has passed; the acknowledged refusal is no longer excused |
| `baseline-unmatched` | warning | 9 | a baseline excuses a refusal that no longer occurs; reported so it can be retired |
| `not-a-tree-root` | violation | 1 | the root passed is not the tree root: its children are records (a family directory), or one family spans many directories and schemas (a directory above the tree root), so no edge can resolve |
| `empty-tree` | violation | 1 | the root holds no .tres records, so a clean verdict would be vacuous |

<!-- END GENERATED: refusal vocabulary -->

## Severity

A `violation` refuses the tree: the lint exits `1`. A `warning` is reported and never refuses on its own, which is what lets a stale baseline be visible without blocking a build.

## Excusing a refusal: baselines

There is no `--ignore`, no `--force`, and no inline comment that silences a finding. A host that must ship with a known refusal declares a baseline in `relations.json`:

```json
{
  "code": "dangling-ref",
  "record": "loot_tables/loot_bandit.tres",
  "field": "currency_id",
  "reason": "gold is a virtual currency resolved at load; tracked in SYN-4471",
  "expires": "2026-12-31"
}
```

The rules that keep a baseline from becoming a suppression:

- The `code` must be in the vocabulary, or the baseline is itself refused as `unknown-rule`.
- The `reason` must be non-empty.
- `record` and `field` are optional matchers and accept globs: `*` inside one path segment, `?` one character, `**` across segments. `loot_tables/*.tres` does not reach into `loot_tables/bosses/`. `**` is a run of characters, not a directory wildcard: `npcs/**/*.tres` matches `npcs/deep/a.tres` and not `npcs/a.tres`, while `npcs/**` matches both.
- A key the matcher does not read is refused, so a typo cannot silently widen a narrow row into a catch-all.
- `expires` is the teeth: past it, the refusal returns and the lint reports `baseline-expired`. A row with no `expires` is refused unless its `reason` carries a `MIGRATION-NOTE` - a mitigation with no clock is a permanent hole.
- `expires` must be a date the tool can read. `"2026-13-01"` and `"next tuesday"` are refused rather than treated as "no clock": an unreadable clock never runs out.
- A baseline that no longer matches anything is reported as `baseline-unmatched`, so a stale excuse can be retired.

## Reading it as data

```bash
npx tresridge rules            # the codes, one per line
npx tresridge rules --json     # { schemaVersion, codes: [...], count }
```

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/packs' | relative_url }}">packs and host rules</a> ·
<a href="{{ '/cli' | relative_url }}">the CLI reference</a></p>
</div>
