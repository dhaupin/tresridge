# tresridge 1.2.0

The `.tres` relation standard. **One edge grammar + one resolution contract, many hosts**: a tree of records becomes a declared graph, and one lint refuses an undeclared or dangling reference at author time.

**Core law:** declare the edge, resolve or refuse. The edge declaration is the shared-facts column; everything else about a record is host-owned and never refused.

[Site](https://tresridge.creadev.org/) ·
[Docs](https://docs.creadev.org/tresridge/) ·
[npm](https://www.npmjs.com/package/tresridge) ·
[Creadev.org](https://creadev.org)

The docs site is the working summary: [what it is](https://docs.creadev.org/tresridge/what/), [why it exists](https://docs.creadev.org/tresridge/why/), [adopt it](https://docs.creadev.org/tresridge/start/), [the grammar](https://docs.creadev.org/tresridge/spec/), [the refusal vocabulary](https://docs.creadev.org/tresridge/refusals/), [packs](https://docs.creadev.org/tresridge/packs/), [recipes](https://docs.creadev.org/tresridge/recipes/), [the family it speaks](https://docs.creadev.org/tresridge/family/), [status](https://docs.creadev.org/tresridge/status/).

**Transport, today:** `.tres` is the default, and the reader is a seam. The grammar was always format-independent - a family is a directory, an id is a filename stem, an edge is a field - and `--reader <module>` now replaces the walker and the parser, so a host that keeps its records in JSON lints the real tree instead of a converted copy. Families, ids, edges, and every rule are unchanged, so a dangling reference in a JSON tree is the same refusal. See [linting a tree that is not `.tres`](#linting-a-tree-that-is-not-tres).

**New here?** Start with [`labs/prd-tresridge.md`](https://github.com/dhaupin/tresridge/blob/main/labs/prd-tresridge.md) - the product contract. It carries the frozen v1 grammar (family + edge tables, five edge kinds, the resolution rule), the general/reference split, and the conformance CLI surface.

This repo ships the normative spec ([`spec/SPEC.md`](spec/SPEC.md)) plus a zero-dependency lint CLI that kills the worst relation-authoring class at author time: a field that points at a record which does not exist, or a `_id` field no one declared. Every host that keeps a tree of records uses the same core check.

## The edge grammar, in one screen

A **family** is one directory of records. An **edge** is one field that points at a family — or at a **union** of families, when ids live across several directories (item ids sit in `weapons/`, `armors/`, `resources/`, ...).

```
family  npc    { schema: "NpcData",   idPrefix: "npc_" }
family  quest  { schema: "QuestData", idPrefix: "quest_" }

edge    quest.giver_npc_id           -> npc    kind: ref
edge    quest.required_quests        -> quest  kind: refs
edge    loot_table.entries[].item_id -> [weapons, armors, resources, ...]  kind: nested
edge    book.<skill>_<tier>          -> skill  kind: virtual
edge    npc_offering.service_id      -> (a class name, not an id)          kind: literal
```

One record, read by every consumer - the runtime loader, the authoring docs, the public site. No consumer restates an edge.

## Usage

From a checkout (works today - no install, no dependencies):

```bash
node bin/cli.mjs lint <tree>                    # every declared edge resolves; no undeclared _id
node bin/cli.mjs lint <tree> --decl rel.json    # against a named declaration (default relations.json)
node bin/cli.mjs lint <tree> --json             # { families, records, edges, violations, warnings }

node bin/cli.mjs graph <tree>                   # infer a first-draft declaration from the tree
node bin/cli.mjs graph <tree> --out rel.json    # write the draft
node bin/cli.mjs doctor <tree>                  # the summary pass: families, edges, residue, violations
node bin/cli.mjs rules                          # the refusal vocabulary this lint carries
node bin/cli.mjs lint <tree> --rules p.mjs      # add a host profile's rules
node bin/cli.mjs lint <tree> --reader r.mjs     # read records in a host format, not .tres
node bin/cli.mjs --version                      # the packaged version
```

Every verb above is also `npx tresridge <verb>` - the package is on the registry, so
that resolves from any machine with no checkout. A host installs it with
`npm i -D tresridge`, or runs it from a checkout as `node bin/cli.mjs`.

Exit contract: `0` clean, `1` violations, `2` usage.

The `graph` verb is the adoption on-ramp: it **derives** a declaration from an existing tree, so a host starts from truth instead of a blank page. The declared graph is authoritative; inference only seeds it.

## The resolution rule

A single convention resolves most edges with no declaration:

> **The target family is the last family token in the field name, pluralised.**
> `giver_npc_id` → `npc` · `source_zone_id` → `zones` · `secondary_loot_table_id` → `loot_tables`

This is **inference, not the contract** - it seeds a declaration. Measured on the committed fixture ([`conformance/fixture/`](https://github.com/dhaupin/tresridge/tree/main/conformance/fixture)), which anyone can re-run, the rule resolves every edge it can and leaves the rest as named residue:

<!-- BEGIN GENERATED: fixture measurement -->

| the committed fixture | |
|---|---|
| families | 6 |
| records | 13 |
| edges inferred | 3 |
| residue fields | 2 |
| edges declared | 5 |
| edges resolved | 11 |
| violations | 0 |
| warnings | 0 |

<!-- END GENERATED: fixture measurement -->

Two residue fields survive: `npcs.class_id` and `npcs.book_id`. The first is a real reference the rule cannot guess (no `class` token in the field name resolves to `classes`); the second is a virtual key that is not a record id at all. Both are declared by hand in the fixture's `relations.json`, which is why the fixture lints clean.

## Enforcement is mechanical

A spec you do not enforce is prose. tresridge makes the definition and the enforcement the same source:

- **`spec/refusals.json`** is the shared refusal vocabulary - plain JSON, so a non-JS host reads what the JS lint reads.
- **`src/rules.mjs`** is the rule registry. The lint holds no refusals of its own; it is a pipeline over the registry.
- **`scripts/check-vocabulary.mjs`** is the gate. It refuses when the vocabulary, the registry, and the battery disagree in either direction - an undocumented refusal, a promise with no check, an unproven refusal, or a section 7 table that drifted from its data.

The SPEC's refusal table is **generated** from the vocabulary between markers. Editing it by hand is drift the gate catches.

### Baselines: mitigations with teeth

A host that must ship with a known refusal records it, on the record, with a reason and a clock:

```json
{ "code": "dangling-ref", "field": "currency_id",
  "reason": "gold resolves at load; tracked in SYN-4471", "expires": "2026-12-31" }
```

An expired baseline stops excusing (`baseline-expired`). An unmatched one is reported (`baseline-unmatched`). There is no `--ignore`, no `--force`, no inline suppression - a refusal is excused with a reason and a clock, or it is not excused.

### Extending without forking

A host adds rules, never edits the grammar. Two ways in, one law:

```
node bin/cli.mjs lint <tree> --rules ./my-rules.mjs      # a one-off module
node bin/cli.mjs lint <tree> --packs ./packs/public      # a packstruct pack, or a packs root
```

Two laws bind a host rule: it may not invent a code (the code MUST be in the vocabulary it was handed), and it may not weaken a standing refusal (host rules ADD findings).

A **pack** is the durable form: a directory with a `pack.json` and an entry module, per [packstruct](https://github.com/dhaupin/packstruct) v1. Its `checks[]` are rules, its `vocabulary` is merged before its rules are judged, and every finding it produces is stamped with the pack that made it. `packs/public/godot-shapes/` is the reference shape and it ships in this package; from a checkout, `node bin/cli.mjs lint <tree> --packs ./packs/public` is the whole install. (`npx tresridge lint <tree> --packs node_modules/tresridge/packs/public` is the same thing once the package is installed.)

`--packs` is repeatable, and a pack declaring a `requires` token the run root does not provide is skipped **by name**, never silently.

### Linting a tree that is not `.tres`

The grammar is format-independent. Only the walker and the parser were `.tres`, so a host whose records live in another format had to convert its tree first - which means linting a copy that can drift from the real records.

**JSON ships.** `--reader json` reads a tree of `.json` records with no module of your own: a record is an object, its `id` string (when it has one) is the declared id and faces the same filename law as `.tres`, and every value is handed on as raw source text so the id scanner sees quoted ids. `node_modules` and dot-directories are skipped. The reader is also importable as `tresridge/readers/json` if you would rather pass it in.

```bash
node bin/cli.mjs lint ./content --reader json
```

`--reader <module>` supplies the pair for any other format:

```js
export const reader = {
  name: '.json',   // a label; `ext` is the suffix when the two differ
  ext: '.json',
  walk(root) { /* ABSOLUTE record paths, recursively */ },
  parse(file) { /* { id, idDeclared, scriptClass, fields, nested } */ },
};
```

`fields` is a `Map` of a record's top-level fields, and `nested` is a `Map` of outer key to `Map` of inner key to values, which is what a nested edge (`entries.item_id`) reads.

The values in both are **raw source text, quotes included** - `'"zn_a"'`, not `'zn_a'` - because that is what the `.tres` parser yields and the id reader scans for quoted values. This matters more than it looks: a reader that returns bare strings parses fine, finds no quoted values, and reports **0 edges and a clean lint**. Nothing errors. So build the value with `JSON.stringify(id)`, and check that `graph` sees the edges you expect before trusting a clean run.

Everything downstream - families, ids, edges, every rule - is unchanged, so a dangling reference in a JSON tree is the same refusal as one in a `.tres` tree.

```bash
node bin/cli.mjs lint ./content --reader ./json-reader.mjs
```

The module is refused by name if it does not export a reader with `walk` and `parse`, so a typo is a usage error rather than a tree that reads as empty.

The rest of the contract is checked too, because a violation of it used to surface as an
internal: `fields` that is not a `Map` produced `r.fields.keys is not a function`, and a
`walk` that returned relative paths produced `ENOENT` on a path that was never a path. Both
are now refused at the seam, naming the file, the value that came back, and the shape that
was owed. A `parse` that **throws** is a record that cannot be read - it is reported as
`unparseable-record` against that file, and a reader that throws for every record is
refused once, naming the reader rather than the tree.

**One record is one file.** What `walk` returns must be a path that is there: a virtual
path for a row inside a bigger file is refused (`walk() named ... which does not exist`),
and that is the right refusal, because a path that is not a path turns every read after it
into a guess. So a host that keeps many records in one file - a markdown table, a wiki
page, one JSON document - cannot answer this seam honestly. Export it instead: write one
record per file from the source of truth, declare the edges, and lint the export, with a
`--check` on the generator so the copy cannot drift from the rows it came from. A reader
that returned one record per *container* would lint containers, not records.

An edge field is a top-level field or ONE dict level (`entries` or `entries[].item_id`).
A deeper path is refused by name: it used to fall through to the outer field and judge
every quoted string inside it.

### Types

The package ships declarations for every subpath, so a TypeScript host gets the real shapes rather than `any`:

```ts
import { lint, readTree } from 'tresridge';
import type { Declaration, LintResult, Tree, Reader } from 'tresridge';
import { inferDeclaration } from 'tresridge/graph';
```

The declarations are gated against the runtime exports in both directions (`npm run test:types`), so an export added without a type, or a type naming a symbol that no longer exists, fails the battery instead of a consumer's build.

### Conformance: what tresridge claims, and what it declines

`packstruct audit-conformance` grades a host against the v1 cases. tresridge passes **10/10**. With `--claims` it reports **9/10**: the missing case is the env-claims echo, a surface for packs that declare environment claims. tresridge declines it rather than faking the echo, because no pack in the family declares env claims today - the pack layer was built for the cases that carry meaning here (manifest grammar, entry contract, id census, lifecycle, refusals by name), and an echo of nothing would be a claim with no bytes behind it. If a pack ever ships env claims, the echo becomes load-bearing and gets implemented then.

## The site (a coreforge rig)

This repo also ships its own front door: a landing site and a docs site at
`tresridge.creadev.org`, driven from one identity file. The rig is
[coreforge](https://github.com/dhaupin/coreforge) - the same tool-plus-dogfood shape the
family's sites run - adopted here, not vendored.

- **`site.config.js`** is THE identity: name, tagline, url, repo, maker, the docs block,
  the nav vocabulary, and the routes. The brand census gate refuses an identity literal
  anywhere else.
- **`npm run site:sync`** fans the identity out to the derived surfaces (the two engine
  configs, robots, the webmanifest). `--check` refuses drift, which is what CI runs.
- **`npm run site:check`** runs the gates; **`npm run site:doctor`** is the truth battery.
- The landing (`web/`) is a prestruct React/Vite prerender; the docs (`docs/`) are Jekyll.
  Both are gated in the same `test.yml` lane as the tool battery.

## Status

**v1.2.0 - the hardening cut (2026-11-29).** The spec, the front door, and the CLI are on npm: `npx tresridge` needs no checkout. This cut closes the silent-pass class it was written to refuse - a `virtual` edge that checked nothing, an unquoted `id` that was never read, and a `graph` that wrote no declaration all used to report success; see the CHANGELOG's migration note for the four consumer-visible changes. The spec, the front door, and the CLI landed together in v0.1 (2026-11-17). The extraction is proven, and the tool now proves itself: the refusal battery observes every verdict from a real lint run and refuses its own run on dishonesty. The numbers this repo publishes are measured from the committed fixture above, never remembered; the reference deployment's own figures are a dated snapshot in [`labs/`](https://github.com/dhaupin/tresridge/tree/main/labs).

**M0** spec text - *done* · **M1** the CLI (`lint` / `graph` / `doctor`) - *done* · **M2** conformance harness + npm publish - *done* (the battery and cases ship; the first cut was a manual publish at 0.9.0, and the tag-driven OIDC lane with provenance attestation has carried every cut since 1.0.0) · **M3** the reference deployment adopts - *done* (synmergia, whose loader, authoring baseline, and public codex read one declaration) · **M4** the site rig (coreforge landing + docs) - *done*.

## The family it belongs to

tresridge is a **member of the struct family**. Its roster entry is `packs/public/family/members/tresridge.json` in [railyard](https://github.com/dhaupin/railyard) - order 25, role `arm`, one `needs` row on [packstruct](https://github.com/dhaupin/packstruct) v1 - and [govstruct](https://github.com/dhaupin/govstruct) owns the grammar that validates and renders the roster. Membership is declared where the roster is read, never restated here.

The model it keeps is the family's: this layout (`spec/` + `labs/` + `conformance/` + `AGENTS.md` + `DEPLOY.md`), the refusal battery, the no-fiction generator, the named refusals, the 0/1/2 exit ladder. It speaks packstruct v1 as both host and producer, its site is a [coreforge](https://github.com/dhaupin/coreforge) rig, and its reference deployment is [synmergia](https://synmergia.com). Everything the family ships is proven against [Creadev.org](https://creadev.org), the shop and home site.

The interop law the family shares: **no host imports a sibling to check a sibling; it invokes the sibling's public CLI.**

## License

MIT. See [LICENSE](LICENSE).
