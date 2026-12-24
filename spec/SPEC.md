# The tresridge spec, version 1

One relation grammar, many hosts. This document is normative for any host that keeps a tree of records which reference each other, and for anyone authoring a family or an edge.

**Revision history.** v1.0.0 froze the family table and the edge table against the reference deployment's production reality (Synmergia: 1097 records, 55 families; the dated measurement is in section 0.1). The frozen grammar is a *picture of what the corpus already does* - the id conventions, the reference fields, the resolution the loader and the docs already assume - not a redesign of them. Ordering rule: code first, spec formalizes after; nothing schema-changing is hidden on the host side.

**Schema base (the reference deployment's probe, 2026-11-17):** the corpus ships **1097 `.tres` records across 55 family directories**; a convention-only resolver extracts **57 inferred edge pairs**, leaves **16 fields** with no target convention (49 record-field occurrences), and the host's declaration resolves **607 reference instances** with **0 violations**. v1 formalizes that reality; hosts either already conform (Synmergia) or adopt it fresh.

These figures are a **dated snapshot of a host tree this repo cannot see**, so they are not gated here - a number nobody can re-run is how the earlier drift started. The numbers this repo *does* publish are measured from `conformance/fixture/` on every CI run (see the README block and `scripts/check-docs.mjs`).

### 0.1 Units, named (this cost a whole session)

"Edge" was used for three different things and the numbers looked contradictory until they were separated:

| Unit | Count | Meaning |
|---|---|---|
| declaration edge | **73** | a distinct `(family, field)` pair - one row in `relations.json` |
| inferred edge pair | **57** | declaration edges whose field name resolves by the rule alone |
| residue field | **16** | declaration edges the rule cannot resolve; a human declared them |
| reference instance | **607** | one id value in one field on one record, as the lint counts it |

The 73 pairs split **57 inferred / 16 needing declaration** - the two halves are exact and must always sum to the declaration. The host's declaration additionally carries **9 `literal` rows**, which are human decisions about `_id` fields that hold a non-id (a PascalCase class name), so a host counting by `kind` will see 49 `ref` + 8 `refs` + 7 `nested` + 9 `literal` = 73.

**Any host quoting a single number MUST name its unit.** The old text here said 61/344/405/367 and none of those survived a re-measure; the pairs/instances split is what makes the numbers checkable at all.

## 1. Directory contract (all hosts)

```
<tree-root>/
  <family>/                     # one directory per family
    <id>.tres                   # filename IS the id (section 3)
  relations.json                # the declaration: families + edges (this spec's artifact)
```

**The contract root.** The lint/graph contract root is the **tree root** - the directory whose children are family directories - never one family directory itself, and never a directory above it. A host that mirrors this in its own CLI reference cites this section rather than restating it.

This is **enforced, not merely stated** (v0.1.1). A root above the tree root collapses every record into one family, so no edge can resolve and the run looks clean; a root below it turns every record into its own family. Both refuse with `not-a-tree-root` and name a directory that does read as a root. A root holding no records refuses with `empty-tree`, because a clean verdict over nothing is vacuous. The detection is deliberately narrow - one family spanning several directories **and** several schemas for "too high", family keys ending in `.tres` for "too low" - so a legal tree, including a mixed family (section 2), never trips it.

## 2. The family (frozen for v1)

A **family** is one directory of records bound to one schema. It is the unit that today is spelled several different ways (a sync category, a loader call, an authoring-table row, a site category). One record, read by all.

| Field | Rules |
|---|---|
| `key` | an identifier (its directory name). MUST match its directory name (mismatch = load refuse, never silent success) |
| `schema` | OPTIONAL. The schema identity its records declare (a `class_name`). Declaring one asserts every record carries it; a **mixed family** (the reference tree's `balance/` holds ten) declares none, and the record's own schema stands |
| `idPrefix` | OPTIONAL string. The id stem (`npc_`), or empty for bare ids. When present, `filename` MUST carry it (section 3) |
| `filename` | MUST be `idPrefix + id` in v1 - the filename IS the id, and a family's prefix is part of it, so the id a record declares is the stem *without* the prefix. This is the authoring law, made checkable |

A key the matcher does not read is refused by name, on a family entry and on an edge row alike: `idPreifx` leaves the prefix law off and `requird` hands a dangling ref back to the defaults, and both used to leave a clean verdict behind them. An ignored key is a rule that reads less than it says.

**Receipts per frozen row.** Every row cites the engine evidence it mirrors, so "conforming to the spec" and "what one repo does" never blur. Engine: the reference deployment's probe, `scripts/tresridge_probe.mjs` @ 2026-11-17:

- `key` MUST match its directory — measured: 55 families, every directory named for its family. The one mismatch class found was four id-less `roots/*/environment.tres` collapsing on stem (fixed by path-keying: an id-less record's key is its path, so two of them are two records).
- `schema` MUST match the record's — measured: 67 schemas carry a `class_name`; the record declares it via `script_class` in the `.tres` header.
- `filename == idPrefix + id` — measured: lint-enforced for the prefixed families (`achievement_bloom_contained.tres` carries id `bloom_contained` under prefix `achievement_`); the id-less `roots/*` records are keyed by path, the one acknowledged exception.
- `idPrefix` — measured: the runtime registry reserves `itm_`/`skl_`/`zn_`/`qst_`/`fct_`; the authoring baseline mandates `item_`/`zone_`/`quest_`/`faction_`. **These two disagree, and v1 does not pick a winner** (section 10, MIGRATION-NOTE): the prefix is host-owned, and the spec records whatever the host ships.

## 3. The record (host-owned, with one shared law)

The body of a record is **host-owned in full**: its fields, its types, its values are the host's schema and never this spec's business. Exactly one law is shared:

> **The filename IS the id.** A record's identity is its filename stem. Under a family's `idPrefix` the declared id is the stem without the prefix, so the filename is `idPrefix + id` - a record that declares the prefixed form (`npc_a` under `npc_`) is refused by name, not quietly expected at `npc_npc_a.tres`. A record whose declared id disagrees with its filename is a load refuse, not a silent success.

This is the single fact every consumer (loader, docs, site, lint) needs and none of them may restate. Everything else about the record is the host's.

Two corollaries follow from one id meaning one record, and both are refusals rather than guesses:

- **`duplicate-record-id`** — two records in one family declaring the same id are one identity with two bodies. The loader would pick one and the other would be unreachable, so the tree is refused instead. An **id-less** record is keyed by its path (section 2), not its stem, which is what keeps `roots/a/environment.tres` and `roots/b/environment.tres` two records rather than a collision.
- **`unparseable-record`** — a file that cannot be read as a record is refused, never read as an empty one. The named causes are unresolved merge-conflict markers (the file carries *both* sides of a field, so reading either is a guess), binary content, and a body with neither a `[resource]` section nor a field line. A synthetic fixture may omit the `[resource]` header — that is why the parser has a fallback — but it still carries fields; a body with nothing to read is not a record.

## 4. The edge (frozen for v1)

An **edge** is one field on a family's records that points at another family. It is declared **once**, per `(family, field)`, and read by everything.

| Field | Rules |
|---|---|
| `field` | the record field carrying the reference. For a `nested` edge, a path into an array-of-dicts, written `entries[].item_id`. The `[]` step and its absence (`entries.item_id`) name ONE edge and canonicalize to one key, so either spelling resolves; the `[]` form is preferred in prose because it makes the array step explicit |
| `target` | a family `key`, an **array of keys** (a union family - the reference tree's item ids live across `weapons/`, `armors/`, `resources/`, ...), or `virtual` (section 5) |
| `kind` | one of `ref`, `refs`, `nested`, `virtual`, `literal` (section 5) |
| `required` | OPTIONAL boolean, default `true`. `true`: a dangling target is a refusal. `false`: acknowledged, never refused |

**Idempotence.** Two edges for the same `(family, field)` are a declaration error, refused at load - never a last-wins merge.

## 5. The five edge kinds (frozen for v1)

The four shapes that actually occur in the corpus, plus the escape hatch that keeps the undeclared-field refusal honest. Anything not expressible as one of these is a **refusal**, not a silent skip.

| Kind | Meaning | Example |
|---|---|---|
| `ref` | scalar id → one family | `giver_npc_id` → `npc` |
| `refs` | array of ids → one family | `required_quests` → `quests` |
| `nested` | path into an array-of-dicts | `entries[].item_id` → `items` |
| `virtual` | resolvable by pattern, no file | `book_<skill_id>_<tier>` → `skills` |
| `literal` | a `_id`-shaped field that is NOT a reference | `some_external_id` → declared, never resolved |

**`literal` is the honesty kind.** A field can end `_id` and not be an edge - an external system's key, a hash, a free-form tag. Without `literal`, the "every `_id` field is declared" norm would have to tolerate an unlisted class, and the norm would lose its teeth. A `literal` edge is declared and never resolved. Its presence is never a spec violation.

**`virtual` is pattern-resolved, not file-resolved.** A virtual edge declares a `pattern` (`book_<skill>_<tier>`) whose `<stem>` names a family via the declaration's `virtualFamilies` map. A host service expands the pattern at runtime, so no record carries the id; the lint does not run the expansion, it checks what it can see:

1. the value matches the pattern, and
2. every `<stem>` capture resolves as an id in its own family.

A stem is not delimited (`akkan_rune_chain` is one stem, not `akkan`), so the matcher backtracks over split points rather than assuming a length. A virtual edge with **no** `pattern` is refused (`unknown-rule`): without one, `virtual` would be a silent skip, which is the exact thing this spec exists to end. Receipt: the reference deployment's `book_akkan_rune_chain_legendary` (skills `akkan_rune_chain`, tiers `epic`/`legendary`), prose-only before and invisible to every other tool.

## 6. The resolution rule (inference, not the contract)

A single convention seeds a declaration:

> **The target family is the last family token in the field name, pluralised.**
> `giver_npc_id` → `npc` · `source_zone_id` → `zones` · `secondary_loot_table_id` → `loot_tables`

**This is INFERENCE.** It exists so that `tresridge graph` can derive a first-draft declaration from an existing tree, and so authoring stays pleasant. It is never the contract, and **a conforming lint MUST NOT infer at check time**: the declared graph is authoritative, and a check that guesses is exactly the brittle frame this spec exists to end. Measured residue on the reference deployment: the rule resolves **57** of the host's **73** declared edge pairs and leaves **16** to declare by hand (section 0.1).

## 7. Errors (nameable, instant)

A conforming lint refuses with a one-line error naming the record, the field, and the broken norm the moment it sees the violation. Never a deep stack trace and never silent success. The refusals that carry the spec:

<!-- BEGIN GENERATED: section 7 refusals -->
| Refusal | Severity | Spec | Fires when |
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
<!-- END GENERATED: section 7 refusals -->

**The vocabulary is the one source.** `spec/refusals.json` carries every code; `src/rules.mjs` implements every code; the battery exercises every code; and `scripts/check-vocabulary.mjs` refuses when any of the three disagree, in either direction. A code in the codebase but not the vocabulary is drift; a code in the vocabulary but not the codebase is a promise with no check; a code neither the battery nor a host case exercises is unproven. This is what makes "define it, enforce it" mechanical rather than aspirational.

`required: false` downgrades `dangling-ref` to a warning - the field is acknowledged, the target is not asserted. It never silences `undeclared-edge`.

## 8. The conformance CLI (the project's own artifact)

```
tresridge lint <tree> [--decl relations.json] [--json] [--rules m.mjs]  # refusals; exit 1 on any
tresridge graph <tree> [--out relations.json] [--against f] [--json]    # infer a first-draft declaration
tresridge doctor <tree> [--decl relations.json] [--json]                # the summary pass
tresridge rules                                                        # the refusal vocabulary
```

`lint` and `doctor` read a declaration (default `<tree>/relations.json`, then `./relations.json`); `graph` writes one. The
`--against <file>` drift verb diffs the inferred graph against the committed declaration and
fails (exit `1`) on drift, so a declaration cannot fall behind the corpus silently. Drift is
two-directional, plus one: `added` is an edge the tree has that no row names; `removed` is a row naming
an edge the tree no longer has; `changed` is a row that exists on both sides but targets another
family or carries another `kind`. A target is compared as a set, so widening a row to a union that
still contains the inferred target is a legitimate refinement and not drift. Two classes of row are exempt, because they are human
decisions rather than inference: a `literal` row (never inferred), and a row for a field in
`graph`'s residue (inference could not resolve it, so a human declared it).
The declaration itself is validated by the same rule set as the tree (`validateDeclaration`), so a malformed declaration refuses before a single record is read.

The `graph` verb is the adoption on-ramp: it DERIVES `relations.json` from an existing tree, so a host starts from truth.

**Residue has two classes, and only one of them is inferred from field names.**

- `undeclared` - a field that ENDS `_id`/`_ids` (or is a nested `*.item_id`) but whose name carries no family token, so the naming rule cannot pick a target. It is a reference by shape; a human names the target. A field the declaration IN FORCE already names is answered, so it is not residue: `graph` and `doctor` count and list only what is still open. A declared field whose values name nothing is a `dangling-ref` finding, not a declaration gap, and listing it as one sends the reader to add a duplicate edge.
- `probable` - a field the naming rule cannot see at all, whose VALUES are ids carried by another family. It exists because a host that names its references `edges[].to`, `related`, or `cites` would otherwise get "0 edges, 0 residue" over a tree full of references - the on-ramp reports success while the graph is invisible.

A `probable` row is **evidence, not a verdict**, and it carries the evidence: `count` (distinct values that name an id elsewhere), `distinct` (distinct values in the field), and `ratio` (`count / distinct`). A host reads the ratio and decides. Measured on the reference deployment, real references score 0.79-1.00 and a coincidence scores 0.04 - one enum value that happens to equal an id in a small family. Nothing in `probable` is ever written into a declaration: inference seeds, a human decides, and the lint never infers at check time.

A top-level `id` is the record's own identity (section 3), never a reference, so it is never `probable`; a nested `rewards[].id` is a real reference and is.

**Exit contract: `0` clean, `1` violations, `2` usage.** The three are disjoint and a host may
branch on them:

- `0` - the run completed and found nothing to report.
- `1` - the run completed and refused the corpus: a lint finding, or `--against` drift.
- `2` - the run could not be performed at all. This is **not** a verdict about the corpus. It
  covers a missing or unreadable tree, an unknown verb or flag, a **missing declaration** (a verb
  that needs one cannot report a clean corpus without judging it), a `--rules` module that fails
  to load or names a code the vocabulary does not carry, and the **root refusals**
  (`not-a-tree-root`, `empty-tree`) - a run pointed at something that is not a tree root has not
  judged a tree, it has failed to find one.

A declaration that parses but does not *validate* is exit `1`, not `2`: the declaration is
malformed content, which is a finding about what you handed the tool, not a failure to run.

The root refusals carry both an exit `2` and a refusal code, because they are the one class
that is a usage error *and* a named, documented, gated refusal. A host reading `--json` sees
the code; a host reading only the exit status sees "you did not give me a tree".

`--json` is a contract on EVERY exit path, not only the clean one. A failure emits
`{ ok: false, exit, error: { code, detail, hints } }` on stdout, so `JSON.parse(stdout)`
never fails on a run that failed - a CI gate reads the code, not a parse error. `code` is
the refusal code when the failure is one (`not-a-tree-root`, `empty-tree`), else a usage
code naming the class: `usage`, `unknown-command`, `tree-not-found`, `declaration-not-found`,
`declaration-unparseable`, `rules-not-found`, `rules-invalid`, `reader-not-found`,
`reader-invalid`, `packs-not-found`, `packs-invalid`, `pack-empty`, `graph-out-overwrites`,
`flag-value-missing`, `internal-error`. A declaration that parses but does not validate adds `declarationErrors`
(a list of shape refusals) and exits `1`; it never dresses a shape defect as a
`violations[]` row, because `violations` means findings about records.

`doctor --json` emits the summary as data (`{ families, records, edgesInferred, needsDeclaring,
probableDeclaring, declaration: { path, edges }, violations, warnings }`) for the same reason
`lint --json` exists:
a host embeds the verdict, and prose is not an interface.

## 9. Lifecycle norms, baselines, and enforcement

### Lifecycle norms

- **Explicit declarations only.** An edge resolves because `relations.json` enumerates it. Inference seeds a declaration (`graph`); it never replaces one.
- **One source per concept.** The declaration is the only place an edge is stated. A consumer (loader, docs, site) reads it; no consumer restates it.
- **Refusals are additive.** A new family or edge never changes an existing record's verdict. A non-additive change carries a MIGRATION-NOTE (section 10).
- **Coverage is checked, not assumed.** Every `_id`-suffixed field on a family's records must be a declared edge or explicitly `literal`.
- **`--against` in CI.** A host runs `graph --against relations.json` so the declaration cannot drift from the corpus without a red gate.

### Baselines (mitigations with teeth)

A host sometimes must ship with a known refusal it cannot fix yet. The spec allows this **on the record, never silently**. A **baseline** is a row in the declaration:

```json
{ "code": "dangling-ref", "record": "loot_tables/loot_bandit.tres", "field": "currency_id",
  "reason": "gold is a virtual currency resolved at load; tracked in SYN-4471",
  "expires": "2026-12-31" }
```

- `code` MUST be in the vocabulary (section 7) or the baseline is itself refused (`unknown-rule`).
- `reason` MUST be non-empty. A silent suppression is politeness theater; a baseline without a reason is refused.
- `record` and `field` are optional matchers; absent, the baseline matches any. Each may carry globs, so one row excuses a class (`loot_tables/*.tres`) without listing every record. `*` matches inside ONE path segment, `?` one character, and `**` across segments (`**` is any run of characters, so `**/` needs a slash to stand on: `npcs/**/*.tres` matches `npcs/deep/a.tres` and not `npcs/a.tres`, while `npcs/**` matches both): a row written `loot_tables/*.tres` does not reach into `loot_tables/bosses/`, because a row that widens beyond what it reads as is a suppression the reader never agreed to.
- **A key the matcher does not read is refused** (`unknown-rule`). An ignored key - a typo'd `match` for `record` - would silently widen a narrow row into a catch-all, which is a suppression wearing a baseline's clothes. Allowed keys: `code`, `record`, `field`, `reason`, `expires`.
- **`expires` is the teeth.** An expired baseline stops excusing: the refusal returns, and the lint additionally reports `baseline-expired`. A mitigation with no expiry is a permanent hole; a row MAY omit it only when its `reason` carries a MIGRATION-NOTE (section 10), and a clockless row without one is refused (`unknown-rule`).
- **`expires` MUST be a date the host can read.** A value nothing can parse (`"2026-13-01"`, `"next tuesday"`) is refused (`unknown-rule`) rather than read as "no clock": an unreadable clock never runs out, so the row would keep its teeth in the declaration and lose them in the run.
- **An unmatched baseline is reported** (`baseline-unmatched`, a warning), so a stale excuse is visible and can be retired rather than quietly accumulating. Each row is tracked as itself, so two rows sharing a reason cannot hide one behind the other.

This is the difference between a baseline and a suppression: a suppression hides a refusal; a baseline *records* one, on the record, with an owner and a clock, and reports itself when it no longer applies.

### Enforcement is mechanical, not aspirational

"Define a structure, then enforce it" is only true if the definition and the enforcement cannot drift. tresridge enforces that with one gate, `scripts/check-vocabulary.mjs`, which refuses when:

| Drift | Meaning |
|---|---|
| a code in the registry but not the vocabulary | an undocumented refusal |
| a code in the vocabulary but not the registry | a promise with no check |
| a code neither the battery nor a host case exercises | an unproven refusal |
| the section 7 table disagrees with the vocabulary | the spec's prose drifted from its data |

The section 7 table is **generated** from `spec/refusals.json` between markers; editing the table by hand is drift the gate refuses. The vocabulary is JSON, so a non-JS host reads the same source the JS lint does.

## 10. Versioning and the MIGRATION-NOTE convention

A non-additive change to the grammar MUST carry all of: a grammar-number bump on the declaration (`schemaVersion`); a `MIGRATIONS` row (one row per event: what changed, old shape, new shape, refusal wording); refusal wording on old shapes at the lint; and consumer receipts from every host that pins the spec. No migration execution at check time: the lint either reads a declaration or refuses. Additive rows - a new edge kind, a new host-owned family - never move the number.

## 11. Onboarding a host (a declaration, not a fork)

A new host joins by answering three questions, in order, never by forking the grammar:

1. **What are my families?** One row per directory of records: key, schema, id prefix. `tresridge graph` derives the first draft.
2. **What are my edges?** Run `graph`, accept or correct the inference, mark the residue `literal` where it is not a reference. The reference deployment's 14-field residue is the honest size of that step.
3. **What does run mean?** The host owns its substrate (a generated manifest, a language const, a database), its consumers, and its receipts. It inherits the standing refusals unchanged: no inference at check time, no undeclared edge, no silent dangling target.

A host that declares nothing new inherits the whole spec by conforming to `relations.json` alone.

## 12. Extending the lint (the host and pack surface)

A host extends the lint by **adding rules**, never by forking it. `lint(tree, decl, { extraRules, vocabulary })` takes host rules; the CLI loads them with `--rules <module>`:

```js
// my-rules.mjs - a host's private rules
export const rules = [
  { code: 'my-project/no-empty-name', severity: 'violation', scope: 'tree',
    run(ctx) {
      const out = [];
      for (const r of ctx.tree.records) {
        if (/^name\s*=\s*""/.test(r.fields.get('name') || '')) {
          out.push({ code: 'my-project/no-empty-name', record: r.file, detail: 'name is empty' });
        }
      }
      return out;
    } },
];
```

Two laws bind a host rule:

1. **It may not invent a code.** The code MUST be in the vocabulary the host handed the lint. A host rule whose code is not in the vocabulary is itself refused (`unknown-rule`). To add a code, the host adds it to its own `refusals.json` - the vocabulary is data, so this is a data edit, not a fork.
2. **It may not weaken a standing refusal.** Host rules ADD findings. There is no hook that removes one; a refusal is excused only by a baseline (section 9), on the record, with a reason and a clock.

A **pack** is the durable form of that bundle: a directory carrying a `pack.json` and an entry module, conforming to [packstruct](https://github.com/dhaupin/packstruct) v1. A pack's `checks[]` ARE host rules - the same objects, run through the same pipeline, bound by the same two laws. Its `vocabulary` is merged into the run's vocabulary before its rules are judged, so a pack adds codes exactly as a host module does. Every finding a pack produces is stamped with the pack's name, so a verdict can name the law that refused it.

`packs/public/` holds the reference shape, and it ships in the npm package. A pack is how a family (a Godot project, a docs tree, a service config set) layers its own laws on the shared grammar without touching the grammar - and it is the same artifact the wider struct family ecosystem reads, so one pack serves tresridge and its neighbours.

A host arms a pack with `--packs <dir>` (repeatable), or `opts.packs` in the library. A directory carrying `pack.json` is one pack; any other directory is a packs root whose children are packs. A child of a packs root that carries no `pack.json` is not a pack - a grouping directory (`packs/<group>/<pack>/`) is the layout both hosts use - so it is named in the run report rather than read as a broken pack, and a `--packs` that arms nothing says so. A pack declaring a `requires` token the run root does not provide is **skipped by name**, never silently dropped - and `ignore` wins over relevance.

## 13. Transport and the independence boundary

tresridge is a **spec and its handler**, not a service. The relation it governs is data at rest - a declaration plus a tree - so the transport question is not "what protocol" but "what does a host exchange, and with what guarantee."

- **The unit of exchange is the declaration** (`relations.json`) and the **verdict** (`lint --json`). Both are plain JSON. Any host in any language can produce one and consume the other.
- **The verdict is a document, not a log.** `lint --json` emits `{ schemaVersion, families, records, edges, violations, warnings }` with stable codes from the vocabulary, so a consumer (a CI gate, a dashboard, another repo's doctor) reads a code, not a paragraph. It leaves whole, too: the process drains stdout before it exits, so a consumer reading a pipe gets parseable JSON however many findings the tree produced.
- **No network in the core.** The lint reads files and writes JSON. It opens no socket. A host that wants a fleet view composes verdicts; the composition is the host's, and a composer (a `govstruct`-shaped roll-up, a CI matrix) may exist without tresridge depending on it.
- **Independence.** tresridge may be embedded (import `src/lint.mjs`), invoked (the CLI), or reimplemented (the vocabulary and the conformance cases are language-neutral). A host that reimplements it passes `conformance/cases/` and is conforming; it need not depend on this repo at all.

**Non-goals for transport in v1:** no daemon, no server, no registry protocol, no live graph subscription. Distribution stays git plus npm (section 12).

## 14. Non-goals

- **No record registry or marketplace.** Distribution stays: git repos plus npm.
- **No schema system.** tresridge declares edges, not fields. The schema stays the host's.
- **No runtime loader.** The spec governs the declaration and the refusals; each host keeps its own loader and substrate.
- **No inference at check time.** The rule seeds a declaration; it never replaces one.
- **No cross-host graph merge in v1.** Each host's graph stands alone; remote graph sources may add later as an explicit additive version, never silently.
- **No suppression without a record.** There is no `--ignore`, no `--force`, no inline `# nolint`. A refusal is excused by a baseline with a reason and a clock, or it is not excused.
