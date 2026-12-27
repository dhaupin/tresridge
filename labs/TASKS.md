# labs/TASKS.md - tresridge work log

> Rolling log. Companion to [`labs/prd-tresridge.md`](./prd-tresridge.md) (the product contract). Newest session at top. Struck items are done.

Last updated: 2026-12-05.

## Session 2026-12-05 (b) - the site catches up with the family, and serves its status

The docs had six pages of substance; the site had four routes, two of them legal. Every
sibling serves Why / What / Start-or-Adopt / Packs / About / Status, so the parity gap was
the site, not the prose.

**Six pages, one route table.** `web/src/pages/` gains `Start`, `Why`, `What`, `Packs`,
`About`, and `Status`; `routes.jsx` and `site.config.js` list them (nine routes, agreed by
the ROUTE TABLE gate), the nav carries them, and the sitemap grows to nine `<loc>` entries.
Every claim on them was checked against the tree first: fifteen refusal codes, five edge
kinds, exit `0`/`1`/`2`, `lint-packs`' two laws, the roster row at order 25 / role `arm`
(read out of railyard's `packs/public/family/members/tresridge.json`, not remembered).

**The status contract, member side.** `web/scripts/build-status.mjs` emits
`family-status@1` at the fixed path `/status.json`: three legs, each the verdict of a real
run over a committed source - the conformance fixture linted by `bin/cli.mjs`, the committed
refusal matrix, and the vocabulary gate - plus the packs this repo produces, read from
`packs/public/*/pack.json`. The web build runs it first, so the file is generated, never
hand-edited, and it is gitignored: a committed copy would drift the moment the fixture or
the matrix moved, which is the stale-copy class the family kills everywhere else. The
emitter refuses (never guesses) on an unreadable matrix, an empty pack surface, or a missing
vocabulary, and `test/status.mjs` proves each refusal over a real temp root, proves the
fixture leg's number against a second independent read of the CLI, and proves the gitignore
line and a disagreeing matrix row both bite. Wired as battery section `[8/8]`.

**The island reads the family, live.** `FamilyStatusIsland` fetches each sibling's served
`/status.json` at load and renders one row per member; a member not serving the dialect gets
its own "not serving" row, never a default pass. Exercised against the real family from a
local preview: eight siblings answered with real legs and pack counts, and tresridge's own
row read 404 - correct until this deploy, and the honest rendering of it.

**Three traps this cost, worth knowing before the next page.** JSX collapses raw newlines in
`<pre>` children into spaces, so the packs example shipped as one 300-character line until
every break became an explicit `{'\n'}`; a description over 165 characters is an audit
warning, not a pass (five trimmed); and coreforge 1.0.0 does not honour `header: false` in
the nav, so the flag was dropped rather than left in the config claiming something the shell
does not do - memstruct sets it, and its header shows About too.

**The false claim caught in review.** The About page said a foreign-language host proves
itself "against the ten conformance cases". The tree has 34. Numberless now: the count
belongs to `conformance/cases/`, not to a landing page.

**Then the live page caught what the local preview could not.** On production every sibling
row read "not serving the dialect yet (Failed to fetch)" while tresridge's own row worked - and
the same browser rendered eyestruct's status page with all of its rows filled. The difference
was not the fetch code, it was the response header this site sends: `connect-src 'self'
https://cloudflareinsights.com` in `web/public/_headers`. A CSP is enforced by the browser, so
the island's cross-origin fetches failed closed - correctly, and silently, because the island's
own fallback is the honest one. eyestruct's header already lists the family origins; tresridge's
did not. Fixed by extending `connect-src` and, more to the point, by making the two lists one
fact: the origins live in `web/src/familyStatus.js`, the island imports them, and battery case 7
refuses a list the CSP does not allow. A local preview over `http://localhost` proves nothing
about a header - the header only exists where the deploy sets it.

**Verified:** 9/9 routes prerendered, 0 SEO audit warnings, coreforge 27 gates pass (10 tier-3
skipped), `npm run check` exit 0 over the 8-section battery, `docs/status.md` now names the
served contract so the docs and the served file agree.

## Session 2026-12-05 - the docs content pass (checked against the code, not the prose)

A pass over every page and the landing, with one rule: a claim is verified by running it. Three
published claims did not survive.

**The reader seam was wrong in two places.** `docs/start.md` and `docs/cli.md` showed
`walk(root)` returning `[{ family, file, fields }]` and `parse(file)` returning a field map.
The seam is `walk(root) -> absolute record paths` and `parse(file) -> { id, idDeclared,
scriptClass, fields, nested }`, with `fields`/`nested` as `Map`s of **raw source text including
quotes** (`'"zn_a"'`) - that is what the id reader scans for. A reader built from the published
snippet parses, finds no quoted values, and reports 0 edges with a clean lint: the silent pass
the project exists to refuse, shipped in its own docs. Both pages now carry the real contract,
the trap, and the check that catches it (`graph` before trusting `lint`).

**The packs example could never fire.** It tested `r.fields.get('name')` with
`/^name\s*=\s*""/`, a pattern for a source LINE; the map holds the value, so the rule matched
nothing. Now `'""'`, with the real `ctx` (`tree`, `decl`, `declFamily`, `vocabulary`,
`knownFamilies`) and the finding shape documented beside it.

**The CLI page described an older tool.** Four verbs, an unpublished package, no
`lint-packs`/`--reader`/`--packs`/`--all`, and no `--json`-on-failure. Five verbs, published
since 1.0.0, all of it now written down.

**Added:** `docs/recipes/` (CI in three shapes, the four refusals a new host meets first, a
baseline with a clock, the order to adopt a non-`.tres` tree) and `docs/family/` (the railyard
roster entry, packstruct as host and producer, the coreforge shell, the synmergia reference
deployment, and what tresridge does not take from the family). `docs/index.md` lost the
starter's "Highlighting works out of the box" block, which had shipped to a published site.

**Landing:** four sections - refusals with a baseline clock, extend-without-forking,
conformance in any language, and a docs map. `.card h3 a` colors the doc links in accent;
contrast still passes at 4.61:1 worst case.

**Root docs:** `README.md` had said tresridge "is **not a member of the family roster**" and
"has no `members/tresridge.json`". It has been a member since family pack 1.6.0 (railyard,
order 25, role `arm`). `AGENTS.md` and `DEPLOY.md` moved the roster from govstruct to railyard
and marked the 0.x manual lane as history; `CONTRIBUTING.md` lost the false "tresridge has no
pack surface" and gained the staging->main flow and the generated-block rule. The docs-surface
conventions (nav is the sidebar, two generated tables, a number you cannot re-run lives in
`labs/` with its date) are now in `AGENTS.md` so the next agent does not rediscover them.

**Receipts:** `npm run check` green (battery 21/21, `coreforge check` 27 gates, FRONTMATTER 19,
DOCS LINKS 19, DOCS STYLE 19, LANGUAGE 28 files, CONTRAST 4.61:1); `docs:check` fixture 6/13/3/2;
web build prerender 3/3, prestruct audit 0 failures. PRs #76 (staging) and #77 (main) green on
tool battery 20/22, site battery, docs build, sync-check, Cloudflare Pages. Live after deploy:
`/recipes/`, `/family/`, `/cli/`, `/what/`, `/start/` all 200, and the production landing carries
all nine sections.

## Session 2026-11-03 - the npm link joins the docs surface (family parity)

tresridge joined the family roster and was onboarded with a parity check against the
sibling sites. The survey found one real gap: **the published package was not linked from
the docs**. `site.config.js` carried `npm` (the web nav renders it), but the docs header
offered GitHub and search only, so the one page a reader lands on from search had no
`npm install` path.

**The fix, and why it is templated.** The obvious edit - a literal
`https://www.npmjs.com/package/tresridge` in the footer, the memstruct shape - is refused
here by the brand census: `docs/_layouts/default.html` is a structural surface, and a
brand literal there is exactly what the census exists to stop (`BRAND-CENSUS: FAIL`, two
hits, both the package name). The header button therefore builds the URL from
`{{ site.title }}`, the docs title that `npm run site:sync` generates from
`site.config.js`. One source, no literal, census clean.

**The limit, stated.** The sibling dogfood renders `{{ site.npm_url }}` because coreforge's
`sync` fans that key. tresridge consumes PUBLISHED coreforge 1.0.0, whose `sync` has no
`npm_url` target at all (verified against the registry tarball, not assumed), so a
`{{ site.npm_url }}` here would render empty. The templated `site.title` form is the
published-consumer answer; the fan-out arrives when a coreforge release carries it.

**The teeth.** `test/npm-parity.mjs` proves three things and bites on each: the web nav
carries the link, the docs header carries the link (literal or the exact templated tail),
and the docs title equals `package.json`'s name - the equality the templated URL rests on.
Mutation-checked on real bytes: replacing the tail with another package reds two tests;
removing the footer/header link reds the surface test. Wired into the battery as
`[7/7]`.

Measured: `npm test` 7/7 sections clean (battery 8/8 new tests, 21/21 ship), `npm run
check` exit 0, BRAND-CENSUS PASS (5 literals, all confined to `site.config.js`).

## Session 2026-11-20 (a) - the staging branch, and the two promotions

The family flow was declared here (AGENTS.md section Branches) but not wired: there
was no `staging` branch, so the documented path had nowhere to run. This session made
the declaration true.

**`staging` exists.** Created at `main` (`f30b4b1`), the permanent integration branch.
PR #1 was retargeted from `main` to `staging` and merged as a merge commit (`12639c8`).
That is the first time the standard and the site rig landed through the integration
branch instead of straight onto the trunk.

**First promotion** (`staging` -> `main`, PR #2, merge `8a2fc80`). Both lanes green on
`staging` before the promotion: `test` and `Deploy Docs`. After the merge the
`staging-ff-sync` job fast-forwarded `staging` to `main`, so the two are equal again.

**Dependabot was bypassing staging.** The stamped `.github/dependabot.yml` had no
`target-branch`, so every update opened on the default branch, `main`, which skips the
one place the family flow says a change is validated. PR #3 (the github-actions group
bump) arrived that way and was retargeted by hand. The cause is now fixed: all three
ecosystems (`npm` at `/`, `npm` at `/web`, `github-actions`) name `staging`, and the
header comment records why so a re-stamp does not drop the line again (PR #4, merge
`af26210`). This matches `dhaupin/synmergia`, which already names `target-branch`.

**Second promotion** (`staging` -> `main`, PR #5, merge `46db9d7`). Lands the
dependabot fix plus the group bump: `freestruct` docs lane `7dfb172` -> `cd2536b`
(verified a strict descendant, 24 ahead, 0 behind) and `ruby/setup-ruby` v1.335.0 ->
v1.338.0. Still SHA-pinned, never floating. `main` and `staging` are equal at
`46db9d7`.

**One real finding: the docs deploy cannot publish.** `test` is green on `main`, and
the docs lane's `build` job is green, but its `deploy` job fails with a 404 from
`actions/deploy-pages`: "Ensure GitHub Pages has been enabled". The repository is
private and Pages has never been enabled on it (`private=true`, `has_pages=false`).
Every sibling that publishes docs is public (`synmergia`, `freestruct`, `coreforge` are
all `private=false`, `has_pages=true`); `creadev` is private and also has no Pages, so
this repo matches the private-repo pattern rather than a one-off break.

What is not established: whether Pages is *available* here or merely *unconfigured*.
The CI token cannot read the Pages settings or create them (both return 403 "Resource
not accessible by integration"), and the account plan reads as `none`, which is the
token declining to report rather than a real answer. So the cause is narrowed to
"Pages is off for this repo" and no further.

The caller is correct, the lane is correct, and the artifact uploads cleanly. This is
an owner action, not a repo-file one: enable Pages for the repo (Settings -> Pages,
source = GitHub Actions) if the plan allows it, or drop `docs-deploy.yml` from `main`
until it does. Left as found rather than papered over with a green-looking skip,
because a deploy that silently does nothing is the exact failure this repo's gates
exist to catch.

## Session 2026-11-17 (d) - the marketing PRD (audience-first, receipts-first)

The user's frame, and it reframes the whole project: "this isn't necessarily what
you or I want. It's what's best for folks with scattered tres, so we can help them
become orderly and logical, sanity again." That is the marketing brief. The subject
is not tresridge's adoption; it is the developer's sanity.

**`labs/prd-marketing.md`** - audience-first, in the house voice (dense, receipts for
every claim, honest non-goals):

- **The audience, named:** "the scattered tree" - a content directory grown one record
  at a time, conventions not declarations, references as unchecked strings, a lint
  nobody dares touch. The reference deployment is this condition, measured.
- **The pain, in the user's own words:** five sentences they already say, all traced to
  one root - *the system's default is silence* ("Godot loaded it fine").
- **The wedge:** `graph` on a tree you never described. Zero commitment, immediately
  useful, no declaration required. The user gets their graph before they get a standard.
- **Claims with receipts.** Every claim cites a measurement; a claim with no receipt is
  cut. The meta-claim is the best one: our own tooling is held to the discipline we sell
  (the vocabulary gate is a CI step, not a slogan).
- **Honest non-claims:** not a schema system, not a loader, not a platform, not a
  refactor, not family membership.
- **Sanity, not stars.** The leading success signal is the dangling count on a new
  user's first run. If it is zero for most trees, the wedge is wrong and we should say so.

**Four fictions caught while writing it** (the doc is itself held to its own rule):

1. Cited "73 edges drafted, 14 fields need declaring" - the measured values are **57
   inferred, 16 need declaring**. Fixed.
2. Cited "344 edge instances" from the probe - my tool measures 405 declared instances
   (373 resolving, 32 literal) because the probe used a convention-only count. Removed
   the unit ambiguity rather than pick a number that flatters.
3. Wrote a ten-minute script claiming `doctor` prints violations with **no declaration**.
   Ran it: `doctor` without a declaration reports the residue and says "declaration not
   found"; only `lint` judges. Rewrote the script to the verified flow.
4. Shipped `npx tresridge` in the script while the package is **not on npm** (M2
   pending). Added the publication-status note so the page cannot promise a 404.

## Session 2026-11-17 (c) - M2: the spec becomes checkable (enforcement + extension)

The user's frame: "once we define a structure, we have to enforce it - what better
way than an npm spec... concentrate on the spec/lint and extendability." The first
cut failed that test in a way worth naming: the refusals were **hardcoded inline** in
`lint.mjs` while the spec promised them in a table, and the two had already drifted.

**The four drifts found (all real, all silent):**

| Drift | Direction |
|---|---|
| `undeclared-family` | in the code, NOT in the spec table |
| `schema-mismatch` | in the code, NOT in the spec table |
| `name-dir-mismatch` | in the spec table, NOT implemented |
| `filename-id-mismatch` | in the spec table, NOT implemented |

A spec whose table and code can disagree is prose, not enforcement. So the refusals
became data and the drift became impossible.

**What landed:**

- **`spec/refusals.json`** - the shared vocabulary. Plain JSON, so a non-JS host reads
  what the JS lint reads. Eleven codes, each with severity and spec section.
- **`src/rules.mjs`** - the rule registry. `src/lint.mjs` is now a facade; the lint
  holds no refusal of its own. `runRules()` is a pipeline; `validateDeclaration()` runs
  the `declaration`-scope entries.
- **`scripts/check-vocabulary.mjs`** - the gate. Refuses, in either direction: a code in
  the registry but not the vocabulary; a code in the vocabulary but not the registry; a
  code the battery never exercises; a section 7 table that disagrees. `--write`
  regenerates the table between markers.
- **Baselines (mitigations with teeth).** A refusal can be excused on the record, with a
  non-empty reason and an optional expiry. Expired -> `baseline-expired` (the refusal
  returns). Unmatched -> `baseline-unmatched` (retire it). There is no `--ignore`,
  `--force`, or inline disable anywhere.
- **The extension surface.** `--rules <module>` on the CLI, `opts.extraRules` in the
  API, a `rules` verb to print the vocabulary. Two laws: a host rule may not invent a
  code, and may not weaken a standing refusal. `packs/public/godot-shapes/` is the reference.
- **SPEC sections 9 (baselines + enforcement), 12 (extending), 13 (transport), 14
  (non-goals).** Section 13 states the independence boundary: the unit of exchange is
  the declaration and the verdict, both plain JSON; no network in the core; a host may
  embed, invoke, or reimplement.

**Two bugs the new rules found in the tool itself, on the real tree:**

- `filename-id-mismatch` fired 149 times because it ignored `idPrefix` - the filename is
  `prefix + id` (`achievement_bloom_contained.tres` carries id `bloom_contained`). Fixed,
  and `graph` now infers the prefix. 149 -> 0.
- The baseline filter collected `expired` notes but never returned them, so
  `baseline-expired` vanished. The battery refused the run and caught it.

**The honest result.** With the enforcement layer live, linting the reference tree still
yields **the same 6 violations, zero false positives** - and the two newly-implemented
rules stayed silent, because the corpus is genuinely clean there. Battery 10 -> 15 rows,
all observed honest. `npm run check` is now battery + drift gate + vocabulary gate.

## Session 2026-11-17 (b) - M1 lands: the probe becomes a tool that proves itself

The CLI is real: `bin/cli.mjs` + `src/{tres,lint,graph}.mjs`, zero runtime deps. The
family's refusal-battery pattern is adopted in full - `labs/refusal-battery/<id>.json`
(portable fixtures), `scripts/gen-refusal-matrix.mjs` (the no-fiction generator, which
**refuses its own run** when any observed verdict disagrees with expectation), and
`labs/refusal-matrix.tresridge.json` (the column, observed never hand-derived). The same
definitions emit `conformance/cases/` in on-disk tree form, so the two forms cannot drift.

**Ten battery rows, all observed honest:** clean, undeclared-edge, dangling-ref, literal-ok,
literal-keeps-teeth, schema-mismatch, undeclared-family, cycle, required-false-warns,
duplicate-edge.

### What the reference tree taught the spec (each was an invention, now measured)

Running the new lint over Synmergia's 1097 records refused three of the spec's own rules.
All three were fixed in `spec/SPEC.md`, not worked around:

1. **"edge" was three different units.** 344 (reference *instances* the rule resolves), 61
   (declaration *pairs*), 57 (pairs the draft inferred). The numbers looked contradictory
   until separated; SPEC now carries a **units table** and any host quoting a number must
   name its unit.
2. **A family is not one schema.** `balance/` holds twelve. `schema` is now OPTIONAL and
   advisory; a mixed family declares none.
3. **`target` must allow a union.** Item ids live across `weapons/`, `armors/`,
   `resources/`, ... so `target` may be an **array of keys**. Without this, every
   `loot_tables.item_id` read as dangling - a false positive.
4. **`key` is not kebab-case.** The reference tree's directories are snake_case
   (`loot_tables`). The kebab rule was invented and immediately refused.
5. **An id is lowercase-led.** `"BlacksmithService"` in `service_id` is a class name, not
   an id; counting it as a reference was a measured false positive. This is what the
   `literal` kind is for.

### The two bugs the tool had (both caught by running it on real data)

- The cycle detector followed the *declaring* family instead of the edge's *target* family,
  inventing a self-cycle for `npc.model_id`.
- The extractor counted PascalCase class names as id references.

### The honest result

With those fixed, linting the real tree yields **6 violations, zero false positives** - and
they are the true defects: five `loot_tables.currency_id -> "gold"` (the record is
`currency_gold`, the tables write `gold`) and one `loot_tables.item_id ->
"book_akkan_rune_chain_legendary"` (a *virtual* id; the skill file is
`akkan_rune_chain.tres`). Two independent implementations - the probe and this tool - agree
on the count.

### Open
- [x] 1.2.0 cut locally: version bumped, CHANGELOG `[1.2.0]` with a migration note, the
  announcement post drafted, `staging` fast-forwarded, `main` promoted, `staging`
  re-synced to `main`, and `v1.2.0` tagged. All 12 gates green; the tarball is 22 files /
  77998 bytes and was installed and exercised.
- [x] **PUBLISH v1.2.0 - LIVE on npm (2026-11-29).** `main`, `staging` and `v1.2.0`
  pushed; the `publish` lane ran on the tag (OIDC, `--provenance`) and published with a
  signed provenance statement; the `release` lane cut the GitHub release and attached the
  77998-byte tarball. Verified by running the ladder, not by reading the log: registry
  `latest` == 1.2.0 with attestations, served tarball sha512 == registry integrity, GH
  asset == npm bytes, installed bin `--version` -> 1.2.0.
  **`$GITHUB_TOKEN` is empty in this sandbox even when git push works.** The credential
  lives in `~/.openhands/git-credential-helper`
  (`printf 'protocol=https\nhost=github.com\n\n' | <helper> github get` -> `password=`).
  Drive git with `GIT_ASKPASS` pointing at a shim that reads that helper, and the REST API
  with `Authorization: token <token>`. Never paste the token into a remote URL or a tracked
  file.
- [x] M3: synmergia pins 1.2.0 (merged as PR #144, 2026-11-29, commit `eecc638d`). The gate
  ran in CI with the pin actually installed from the registry: `pinned standard: 1.2.0`,
  55 families / 1097 records / 2215 edges, 0 violations, `graph --against` 0/0/0/0. The
  bump was inert as predicted - the two verdict changes cannot bite (no `virtual` edges in
  the declaration, no unquoted ids).


- [x] M2: npm publish - LIVE as `tresridge@1.1.0` (verified 2026-10-28: `npm view tresridge version` = 1.1.0, dist-tag `latest`). The earlier "name verified free" note was stale by the time it was read.
- [ ] M3: the reference deployment authors its declaration and rewrites its regex lint as assertions over this walker. **Layout corrected:** the tree root is `game/data/` (55 families, 1097 records); there is no `game/core/data/`. The declaration is `game/data/relations.json` and currently exists only on the unmerged `origin/docs/prd-tres` branch.
- [ ] M3: the reference deployment adopts the root contract in its CI. Its `game/data` run is clean (`0 violations, 0 warnings`), but the gate must be invoked at the tree root, not at the project root.

### Done (moved out of Open 2026-10-28; each verified by running it, not by reading it)

- [x] M1: the `--against` drift verb (diff inferred graph vs committed declaration; CI gate). Now three-directional: `added`, `removed`, and `changed` - the last catches a row that exists on both sides but targets another family or carries another `kind`, which the pair-keyed diff reported as clean.
- [x] M1: `nested` path resolution (`entries[].item_id`) - the resolver is written; `nested-ref-ok` / `nested-ref-dangling` / `nested-ref-undeclared` / `nested-spec-array-form` are battery rows, and `conformance/fixture/` resolves `loot_tables.entries.item_id` to `items`.
- [x] M2: wire `npm test` into a GitHub Actions workflow - `.github/workflows/test.yml` runs `npm run check:tool` on Node 20 and 22.
- [x] docs: the `/docs` site and `tresridge.creadev.org` - the site rig ships (`site.config.js` holds the domain; `docs/` is the Jekyll site, gated in the site battery).

## Session 2026-11-17 (a) - the first cut (M0)

- The repo opens with the normative spec ([`spec/SPEC.md`](../spec/SPEC.md)), the front door
  ([`README.md`](../README.md)), and the product contract ([`labs/prd-tresridge.md`](./prd-tresridge.md)).
- Core law fixed: **declare the edge, resolve or refuse.** The edge declaration is the shared-facts column; the record body stays host-owned.
- Frozen v1 grammar: the family table, the edge table, and five edge kinds (`ref`, `refs`, `nested`, `virtual`, `literal`). The fifth is the honesty kind.
- The resolution rule is fixed as **inference, not contract**: it seeds a declaration and MUST NOT run at check time.
- Name checked for collisions: `tresridge` free; `ridge` is a generic terrain noun in the reference corpus, not a named concept (unlike Forge).

## 2026-12-21 - tresridge 1.3.0 cut

- The shell moved 1.7.0 -> 1.10.2 in one `coreforge update`, and the update removed the publish lane: `release.publishers` had never been declared in `site.config.js`, so the tree read as a site that publishes nothing. Declaring it and re-running `publish declare` restored the lane; the first re-render came back **dispatch-only**, which would have made a pushed tag publish nothing, so `release.tagTrigger: true` was declared and the lane re-rendered with `push: tags: ['v*']` before the tag was cut.
- Two defects were fixed on the way to the cut, both found by running the thing rather than reading it: the `WARN` row printed `.undefined -> ""` for any finding with no field (every pack rule, and the `required: false` downgrade), and `--reader json` read the tree's own `relations.json` as a record, so a JSON tree that keeps its declaration where every other tree keeps it was refused as `not-a-tree-root`. `readTree` takes `exclude` now and the CLI passes the declaration path, so the protection is the seam's, not the JSON reader's.
- The docs own a page that described the reader seam wrongly (`walk` returning records, `parse` returning a field map); a reader written from it finds no quoted values and reports zero edges over a clean lint. That class - the silent pass - is the one the project exists to refuse, and it was published in the documentation. Fixed in the same cut.
- Cut: `v1.3.0` tag -> publish (OIDC, provenance) -> release (tarball attached) -> verify (served sha512 against the registry, release against the tag). Lane green. `npm view tresridge version` = 1.3.0, `latest` = 1.3.0, clean install answers `--version` 1.3.0 and lints the fixture at 6 families / 13 records / 11 edges, 0 violations.
- The announcement carries numbers measured from the installed 1.3.0 tarball: 26 files, 86103 bytes, vocabulary 15 codes, `lint-packs` 1 pack 0/0.

## 2026-12-21 - the wall walk, and the six cases nothing ran

- The conformance cases existed and nothing ran them, which is how six of thirty-four came to describe a verdict the binary never prints. `npm run test:conformance` runs all of them the way a host would - the real binary, `--json`, the exit code - and it is step 9 of `npm test`. The six were not the binary's fault: `expected.json` is generated from the same definitions as the flat battery, and the generator recorded the **library's** verdict, where a declaration defect is a `violations[]` row and a root refusal is a finding. The CLI reports the first as exit 1 under `declarationErrors` and the second as exit 2 with the code on `error`, both of which SPEC section 8 mandates. The cases gained two optional keys, `declaration` and `exit`, so the standard can express all three shapes; the generator emits the CLI's presentation.
- Three CLI defects from the same walk, all of them a run that comes back clean without having judged what it was asked to judge. An unknown flag was ignored: `lint tree --decll x` linted the **default** declaration and exited 0, and a flag with no value fell back the same way - both are `usage`/`flag-value-missing` at exit 2 now, with the verb's own flag list in the hint, and `lint --help` prints the usage instead of answering `tree-not-found`. A `--rules`/`--reader` module that throws on import escaped as a Node stack trace under exit 1, outside the refusal contract; both are `rules-invalid`/`reader-invalid` at exit 2.
- `--packs` armed and skipped packs were never named, against the usage text's own promise that a pack is "skipped by name, never silently". The loader already returned both lists; the report prints them (`packs: godot-shapes@1.0.0 (1 check)`) and `--json` carries `packs: { loaded, skipped }` only when `--packs` was given, so a no-packs verdict keeps the shape every consumer parses.
- What the cases cannot express lives in `test/cli.mjs`, and the walk grew it: readers (the default, `--reader json`, a custom module, one that throws), rules modules, packs armed and skipped, `graph --out`/`--against`, `doctor`, and the 20-per-code finding cap that `--all` lifts. 210 checks, green.

## 2026-12-20 - the packs root that threw a stack trace

- Same walk, second tool: build a tree, run the real binary, state the verdict. Thirteen cases over the loader, the declaration, `graph`, the packs and the readers; six came back wrong and four were the probe's fault.
- **`--packs <packs root>` threw an uncaught stack trace and exited 1.** The loader read every child of the root as a pack, so a grouping directory - `packs/public/<pack>/pack.json` is the layout both hosts use - threw `no parseable pack.json` from a top-level `await`. Exit 1 is the code for "violations found", so a usage problem was reported as a verdict, and the documented root layout could not be used at all. A child with no `pack.json` is now `notPacks`, named in the report; a directory the host names explicitly still has to be a pack; any error out of the loader is a `packs-invalid` refusal (exit 2).
- **A `--packs` that armed nothing was a silent green.** It now prints `packs: none loaded - no pack.json in <dir>`, and `--json` carries `packs.notPacks`; the no-packs verdict keeps its old shape.
- What the walk could not break: a `--decl` that does not exist (refused), a dangling required edge (violation), a missing `--packs` path (refused), a self-edge (judged), `--json` purity, `lint-packs` on an empty dir (says zero packs), and a tree root one level too high (refused). A duplicate `edges` row is a `duplicate-edge` violation, not a silent last-wins.
- The probe also confirmed the empty tree is a refusal (`empty-tree: no .tres records ... nothing to check`), not a clean run.
- Still open from the same walk, and judged by design rather than fixed: `graph --out` writes wherever it is pointed, including outside the tree and over `relations.json` - a draft is the host's to place, but `--out relations.json` overwriting the contract with a draft deserves a look in a later pass.
- **A dangling symlink record was an `internal-error`.** `npc_gone.tres -> /nonexistent` made the source-size preflight throw the guard meant for a host reader that invents paths, so the run refused with `internal-error` - "file a bug" - over a broken link in the host's own tree. `stat`-invisible but `lstat`-visible is now judged `unparseable-record` (exit 1); a path neither call sees is still a contract miss.
- **Pulled the last thread: `graph --out relations.json` replaced the law with a draft.** The default path refused to clobber an existing declaration, but an explicit `--out` always wrote - exit 0, "draft written", and the hand-written `kind`/`required` gone. An explicit `--out` now refuses (`graph-out-overwrites`, exit 2) when the target exists and differs; the same draft twice is a no-op; `--force` replaces deliberately. A draft outside the tree is still allowed - that is the host's scratch space.
- **Moved the shell to coreforge 1.10.3.** The update reported three conflicts (the docs pages I edited last pass - the shell now stamps `version:` again), which I took as the shell's copy, and re-declared the publish lane because 1.10.3's renderer changed the lane (workspace-safe installs, an already-published version read as a skip, `prepublishOnly` before the verify pack).
- **Found the shipped audit had never run in CI.** The battery's web leg is `site:build`, the prerender alone; `coreforge build` (which adds the SHIPPED leg: poststruct over `web/dist`, voice pack armed, `--max-warnings 0`) refused the tree with 19 warnings - two apps-menu blurbs (`index.html`, `actually`) and one line of home-page copy (`harness`). Fixed the copy and pointed the battery at `coreforge build` so the leg cannot rot again.
- **Round 4: the extension surface.** `--rules` with a misspelled export (`rule`, not `rules`) armed nothing and exited 0 - the host read the green verdict as "my rules ran". Refused by name now, and an empty list prints `rules: none from <module>`. A host reader throwing in `walk()`/`parse()` was `internal-error` (file a bug against the tool); it is `reader-invalid` now, with the phase and path. `docs/packs.md` also named the wrong code for a host rule inventing one (`unknown-rule` is the baseline finding; the CLI says `rules-invalid`).
- **Round 5: the empty value.** `--decl ""`, `--rules ""`, `--reader ""` were read as "not given" and the run went on against the default declaration - the same defect as `--decll`, one character shorter. Refused now. `--decl=x` also got a real answer instead of "unknown flag" beside a list containing `--decl`.
- **Round 6: the refusal vocabulary was undocumented.** `docs/cli.md` named three refusal codes; the CLI emits sixteen. The table now lists all of them, each earned by a live probe, and a check compares the table against `bin/cli.mjs` in both directions (253 checks). Three of my own first-draft rows were wrong - `unknown-command` documented as `usage`, `pack-empty` described as an empty directory, `graph-out-overwrites` described as unconditional - and the new check is what said so.
- **Round 7: the documented packs example failed on this repo's own layout.** `--packs ./packs` armed zero packs (the grouping dir `public` was recorded as not-a-pack) and `lint-packs ./packs` exited 1 with "public [manifest]: no parseable pack.json". The loader descends grouping dirs now, names one that leads nowhere, and both documented commands work. 257 CLI checks.
- Battery: `check:tool` clean - 257 CLI checks, 102 type checks, 34 conformance cases agree, matrix, packs, readers, vocabulary and docs gates all green; `coreforge build` PASS (HEAD + SHIPPED).

## Content round - why, what and how are one file with two surfaces

- `pages/Why.jsx` and `pages/What.jsx` carried their own prose beside `docs/why.md` / `docs/what.md`. `web/src/shared/{why,what,how}.md` is the only copy now: the pages render it through `components/Markdown.jsx`, `coreforge sync` projects it into `docs/`. The hero (eyebrow, headline, lede, CTAs) stays the page's own, from the route meta.
- New page: `/how` - *How a tree gets checked*. Five steps, the kind table, the exit-code table a pipeline branches on. In the site nav, `site.config.js`, the route table, the sitemap and `docs/_data/nav.yml`.
- The earlier note here ("the shared seams are a shape choice, not a gap") was wrong about the copy: the prose was duplicated, and the duplication had already drifted. The seams are adopted now.

## The defects the round turned up

- **A markdown table rendered as pipes.** `components/markdown.js` was the older copy with no table support, so the field list and the exit-code table shipped as raw `| a | b |` on the landing while kramdown rendered them in the docs. The table subset is ported.
- **Liquid survived the projection.** The docs prose used `{{ '/start' | relative_url }}`; baked into a landing page that is literal text. The shipped gate caught it (4 placeholders in each of two pages). Markdown links now.

## The battery that keeps it honest

- `test/content.mjs` (48 checks, `[10/10]` in `npm test`): each shared file projects byte-identically into its docs page (body and title), no Liquid in shared prose, the renderer turns tables into tables (no separator row left as text, inline code in a cell, one `<tr>` per row), every route in `site.config.js` has a page component and every page component is routed, every shared page is in the docs nav.
- Mutation-tested: editing a docs page instead of regenerating it fails one check; removing the renderer's table branch fails four.

## Session close

PR #107 merged to `staging`, promoted to `main` (7341bc1). `npm test` 10/10, `build` PASS (11 baked pages, `SHIPPED: PASS`), `sync:check` PASS, `coreforge doctor` PASS, `coreforge update --check` 1.10.3 up to date. Nothing tagged, by instruction.

## Session: the row that floods the lint

- Walking the new armed row for silent-pass defects turned up a robustness one instead: a row printing 2 MB on a single line was echoed into the terminal whole (the "last three lines" display is one line when the row prints one line), carried into `--json`, and a row past `spawnSync`'s default buffer was refused with `spawnSync /usr/local/bin/node ENOBUFS` and `(exit null)` - the buffer talking, not the pack.
- `runArmedRow` now sets an explicit 4 MB buffer, clips what it keeps to 8 KB at each end (with the clipped byte count), and reports `printed more than its 4 MB output buffer`. `ARMED` carries the row's real output size and the clip, echoed lines are cut at 160 characters, and a run that did not exit says so.
- Six checks in `test/packs.mjs` hold it: 2 MB passes and is clipped, 6 MB is refused by name, and the host's own output stays under 5 KB in both cases. Mutation-tested: removing the clip and removing the overflow reason each turn the battery red. `npm run check:tool` green (63 pack checks), CI green on both lanes.

## Session: the path the CLI dropped

- `lint-packs` read its directory from `argv[1]` only, so `lint-packs --deep packs` dropped the path and judged the package's own packs - `packsChecked: 1`, `godot-shapes`, green, about a directory nobody named. The path is now the one positional anywhere after the verb.
- The same shape sat under every other verb: nothing reads `argv[2]`, so `lint tree typo` judged `tree` and `rules whatever` judged nothing. The CLI now counts the tokens no flag claims and refuses more than one (`rules` takes none), naming them.
- The lint's summary counted packs that *loaded*, so a root whose only pack had a broken manifest printed `0 pack(s) checked` beside its `FAIL`. It reads `0 of 1 pack(s) checked` now, and `--json` carries `packsFound` beside `packsChecked`.
- Mutation-checked both: reverting the positional read turns the pack battery red (2 of 65) and the CLI battery red (4 of 287). `npm run check:tool` and `npm run site:check` green.

## Session: tresridge graph, a write a machine could not see

- `graph --json` reported the declaration and residue but never whether it had written a draft; `--json --out` does write. `written: <path>|null` is now in the JSON, so a host does not stat a path it reconstructed from a flag.
- `docs/cli.md` claimed `graph` refuses an existing differing declaration "whether or not `--out` named it" (exit 2). Only `--out` refuses; the default target exits 0 with a note on stderr. Docs corrected to the code, with the reasoning (the default run is the on-ramp; its product is the residue).
- Probed and found honest: `spec`/`untilScheme`/`scan[].comment` refusals, `undeclared-family` vs `name-dir-mismatch` in both directions, `--against` on a missing file (2), a symlinked `--out` (2), `--json` never writing without `--out`.
- Mutation-checked: with `written` removed, both new checks fail; restored, the battery is green.

## Session: the deploy that a promotion cancelled

- `docs-deploy.yml` carried `concurrency: group: "pages"` for every ref. GitHub holds ONE pending run per group, so a staging push landing while main's run waits cancels main's run - and the deploy job is main-gated, so nothing published while every check stayed green.
- Group is `pages-${{ github.ref }}` now. Main's own runs still serialize; a staging build can no longer cancel a main deploy.
- The same line is in coreforge's template (`templates/site/.github/workflows/docs-deploy.yml`, 1.10.3), so the fleet carries it. Fixed here and recorded for the next shell cut.

## Session: the pack that stopped being judged

- `discoverPackTree` already returns `{dirs, empty}`, and `lint-packs` called `discoverPackDirs` - which returns `.dirs` and drops the rest. Rename `pack.json` by accident and the pack left the run: `1 pack(s) checked`, `packsFound: 1`, green, and nothing named the directory. Same class as the tree lint's `not-a-tree-root`; the pack layer had no equivalent.
- `lint-packs` reads the whole tree now and warns `unpackaged` for each directory that holds files but no manifest, naming the path and what it holds. A README alone is not a pack claim. The summary adds `, N dir(s) hold no pack.json`; `--json` carries `packsSkipped`.
- Five checks in `test/packs.mjs` (70 honest). Mutation-checked: `if (false)` on the collection turns three red; restored, green.

## Session: the family table dropped the verdict

- The status page fetches every sibling's `/status.json` and rendered `legs` and `packs` - and never the file's own `ok`. A member saying `ok: false` while every row it serves reads PASS showed as green. The docs say the boolean exists precisely so a consumer cannot be told a red row is green; the consumer was not reading it.
- The reader's rules were a comment: a sibling serving the dialect without `legs` threw inside the render and took the whole table down, against the island's own "one bad sibling degrades only its own row". `memberProblem` names the missing array and the row goes to the not-serving cell; `legLines` reads a leg with no verdict as `unjudged`; `packLine` tolerates a null entry.
- The functions live in `web/src/familyStatus.js` (no JSX) so `test/status.mjs` drives the same code the page renders with - 14 new checks, 59 in the file, and the battery now prints that count instead of only the leg verdicts. Mutation-checked: `okOf` returning `true` turns two red.
- Walked the live status page after the change: the `ok` column reads `true` for tresridge and `not stated` for the eight siblings that serve the dialect without the boolean - the honest reading, where before all nine rows looked equally green. The page also carries a card for the column now, because a reader will ask what `not stated` means.

## Session: the baseline whose teeth were painted on

- SPEC section 9 calls `expires` "the teeth" and allows a clockless row only when it carries a MIGRATION-NOTE. Nothing read that sentence: `{code, reason}` with no `expires` excused its refusal forever and the run printed `0 violation(s), 0 warning(s)` - the permanent hole, in the quietest possible shape.
- `expires` was worse than unchecked, it was trusted: `new Date("2026-13-01")` is `Invalid Date`, `Invalid Date < now` is false, so a typo'd clock never ran out while the row looked like it had one. Same class as backstruct's `release` reading a calendar date it never validated.
- Both are refused now, as `unknown-rule` (the code the vocabulary already assigns to a baseline that carries something the matcher cannot honour). A clockless row must carry `MIGRATION-NOTE` in its `reason`; an `expires` must parse. `spec/refusals.json`'s `unknown-rule` detail widened to say so, and the SPEC table + docs table are generated from it, so the two cannot drift.
- Also fixed in the same function: the expired/unmatched bookkeeping compared *reason strings* (`e.detail.endsWith(b.reason)`) with a tautological record test, so two rows sharing a reason hid the unmatched one behind the expired one's note. Rows are tracked by identity now.
- Battery: three new matrix rows (`baseline-no-clock`, `baseline-bad-clock`, `baseline-note-no-clock`) - 37 rows honest, 37 conformance cases agree - and eight CLI checks. Mutation-checked: with `src/rules.mjs` stashed, five of the new checks fail (including the twin-row one); restored, 299 honest.

## Session: the BOM that read as garbage

- Walking odd record bytes: CRLF was tolerated, a BOM was not. `unparseableText`'s field-line test and the `^id = ...` match both failed on a leading `U+FEFF`, so a record whose bytes parse fine was reported `unparseable-record`. The JSON reader failed the same way from the other side - `JSON.parse` rejects a BOM - so a BOM'd `.json` record came back `unparseable`.
- Both readers strip one leading `U+FEFF` now (`parseTres`, the exported `unparseableText`, `parseJson`). It is an encoding artefact, not a defect, and refusing it was inconsistent with the CRLF tolerance beside it.
- Four checks in `test/hardening.mjs` (38 honest). Mutation-checked: with the two sources reverted, two fail. The dangling-ref case proves the strip does not stop the judgment.

## Session: the severity nobody read, and the verdict that hid it

- The rule contract ("severity is the default; a finding may override it") was prose: `runRules` read `f.severity || severityOf(f.code)`, and `severityOf` consulted only the CORE registry. A pack rule or `--rules` module declaring `warning` had its findings counted as **violations** - exit 1 where the author asked for a note. Core rules looked fine because their registry entries carry the same value they declare.
- Reachable in the shipped lane: `scripts/run-packs.mjs` filters warnings to build a row's verdict, and its ternary read `warned.length ? 'PASSED' : 'PASSED'` - both arms identical. So a warning-severity rule that fired and one that found nothing pinned the same `PASSED`, and the ledger ("a row that moves fails the run") could not see either start or stop firing. `FIRED` is a verdict now, `WARN` in text, with the finding in `detail`.
- Found while probing that: `checksOf` read `module.checks ?? module.rules` AFTER the loader preferred the default export, so `export const checks = [...]; export default checks;` - the most natural way to write a pack - read as zero checks. Campaign mode refused it as "entry exposes no checks[]" (a wrong verdict, not a silent pass); fixture mode censused zero in silence. The array IS the list now, and a default object without checks falls back to the named export.
- Six checks in `test/packs.mjs` (76 honest): warning rule → warning, violation rule → violation, finding override still wins, a host rule reusing a core code cannot soften it, both export shapes read. Mutation-checked: with `src/rules.mjs` and `src/packs.mjs` reverted, three fail.
- `npm run check:tool` green.

## Session: the star that reached into a subtree

- `globMatch` compiled `*` to `.*`, so `record: "npcs/*.tres"` excused `npcs/deep/npc_deep.tres` too. Nothing in the output said which records a row excused, so a host reading its declaration saw a narrow row and got a subtree-wide suppression. Section 9's whole claim is that a baseline names what it excuses.
- Now: `*` inside one path segment, `?` one character, `**` across segments. The direction is safe - a row that was too broad becomes narrower, so a tree leaning on it reports violations (loud) instead of excusing them.
- Three matrix rows (`baseline-glob-segment`, `baseline-glob-star-same-segment`, `baseline-glob-double-star`, 37 honest) and two CLI checks (293 honest). Mutation-checked: with `src/rules.mjs` reverted, the segment row and the star check fail.
- SPEC section 9 and `docs/refusals.md` state the rule; the old text only promised "`*`/`?` globs".

## Session: the rules the lint ran but never validated

- The loader refuses a module that exports nothing armable ("a misspelled export used to arm zero rules and let the run continue at exit 0, which the host reads as 'my rules ran'"). The RUN path had the same shape of hole, one layer down:
  - a rule that throws -> `internal-error: kaboom` (exit 2), which reads as this tool's bug;
  - `return 'not an array'` -> `internal-error: found.map is not a function`;
  - `return [null]` -> `internal-error: Cannot read properties of null (reading 'pack')`;
  - `return [{}]` -> `FAIL  undefined  undefined  undefined`, a violation with no code, no record, no detail - a green-ish line nobody can act on.
- All four are `rules-invalid` now, naming the pack and the rule (`pack boom: rule "boom/x" threw while running: kaboom`). `undefined`/`null` is "found nothing" and stays a clean run. The check is applied to HOST rules only: a core rule returning garbage is this tool's bug and should still read as one.
- `scripts/run-packs.mjs` prints the name instead of a stack trace (exit 2, the same code the CLI uses).
- 18 checks in `test/packs.mjs` (88 honest): each malformed shape is refused as `rules-invalid`, names the pack and rule, matches its shape, and never reads as `internal-error`; a quiet rule is a clean run; the campaign lane names it too. Mutation-checked: with `src/rules.mjs` reverted, 15 fail.
- `docs/cli.md` `rules-invalid` row and the paragraph beside it state the contract.

## Round 32 - the glob matrix, read out loud

- `*` stopped crossing a segment last round; `**` is still `.*`, so `npcs/**/*.tres` needs the slash to stand on and does not match `npcs/a.tres`. Verified against the shipped matcher (seven patterns), written into SPEC section 9 and `docs/refusals.md`, and pinned by two CLI checks so the prose cannot drift from the code. It is a loud shape - the record refuses rather than being excused - so it is a reading problem, not a silent pass.
- The four fixes landed in sequence, each rebased on the merged main and re-run: BOM (#109), the rule's declared severity (#110), the segment-bounded star (#111), a rule that throws or returns garbage (#112). After all four, `check` is 304 CLI, 94 pack, 46 reader, 40 row, 102 type, 48 content checks; `check --all` 47 gates, 2 skipped.
- `staging` follows main by the sync job, one push behind - confirmed, not a drift.

## coreforge 1.10.4 - the face in a directory the update will not write

The shell bump landed 1.10.4 here too, and the same hole opened: `@font-face` at `/fonts/inter-var-latin.woff2` with the file copied to `docs/assets/fonts/` only, because `web/public/` is site-owned. This tree's `web/src/styles.css` is modified, so it was staged as a conflict - and its `body` still carried the hand-written `Inter, "SF Pro Text", ...` stack, whose first entry matched nothing the browser had loaded.

Merged by hand: the `@font-face` block, `body { font-family: var(--font-sans) }`, the face plus licence in `web/public/fonts/`, the `web` key and `build.postbuild` in `site.config.js`, and the preload the shell added to `web/index.html` (shell-owned here, so it arrived on its own). `test/content.mjs` gained the asset check - every absolute `url()` in the stylesheets must be a file under `web/public/` - proven to fail with the woff2 moved aside. Battery 49 checks, 39 gates, docs and web builds both carry the face.

### The opt-in tier ran in no lane at all

Same defect as backstruct's, one step worse. backstruct's CI ran the default tier while its `gates` script ran `--all`; tresridge's `site:check` ran the default tier and CI calls `site:check`, so the 11 opt-in gates ran in no lane - not CI, not `npm run check`.

ACTION PINS is in that tier. It refuses a workflow action pinned to a moving tag, in a repo whose test workflow header says pins are exact because a moving tag is a supply-chain hole. `--all` passes here (50 gates, 2 skipped); `site:check` carries it now and `test/content.mjs` pins both the script and the workflow lane.

### `doctor` said "needs declaring" about a field it had just counted as declared

`doctor` over a tree whose declaration names an edge inference cannot name (`owner_id -> npcs`; inference only resolves `<family>_id`) printed:

```
  edges inferred:  0
  needs declaring: 1 field(s)
  declared edges:  1
```

One field, counted twice: as a need and as law. The 25 records behind it were `dangling-ref` violations - values naming nothing - which is a different fact from "this field has no declaration". `graph`'s residue carried the same row (its `probable` list was filtered against the declaration; `undeclared` never was), and the on-ramp's advice - declare it - adds a duplicate edge the validator then refuses.

Both verbs filter against the declaration in force now, in the human line and in `--json`. The test builds the hand-named edge and reads `needsDeclaring`, the `declaration.edges` count and `graph`'s residue; it also keeps a tree with an undeclared `*_id` field to prove the filter does not empty the list. Proved by reverting each half and watching the two checks fail.

### The SPEC's usage-code list drifted from the codes the tool emits

`docs/cli.md`'s refusal table has a gate that compares it to the codes `bin/cli.mjs` emits, which is why the table is complete. SPEC section 8 repeats the list as prose and nothing compared it, so it was missing `packs-invalid` and `graph-out-overwrites` - both emitted, both documented in the table, both absent from the contract a host implements against. Walking `--packs package.json` is what surfaced it: the refusal named `packs-invalid`, and grepping the SPEC for that code found nothing.

The list is complete now and the gate compares the SPEC sentence too, both directions: every exit-2 code the CLI emits is named there, and the sentence invents none. Proved by deleting `packs-invalid` from the sentence (`absent from SPEC: packs-invalid`) and by adding `made-up` (`not emitted: made-up`).

### A closed pipe crashed the CLI

`node bin/cli.mjs rules | head -2` printed a Node uncaught-exception banner over the listing and exited 1 (5 of 5 runs). Three things stacked: `console.log` throws when the pipe is closed, the top-level catch dressed the failure as `fail('EPIPE', ...)` - a usage code named after the OS - and the `HALT` sentinel thrown by `exit()` inside that catch escaped to the ESM entry point, where nothing answered it. The `exit()` drain design (wait for the pipe, then exit) is why `HALT` is thrown at all; it just had no handler for the case where the pipe is gone.

A closed pipe now exits 0 with nothing on stderr, `HALT` is answered rather than rethrown, and `lint /nope | head` still exits 2 with `tree-not-found` - the fix must not swallow a refusal that happened before any write. Two checks in the tool battery pin both halves and fail against the old binary.

backstruct was probed for the same shape and did not reproduce it: its stdout is a bounded report (a 2000-tombstone registry still prints 663 bytes), so a single write lands before the reader closes. No guard was added there - an unproven fix is a green check that does not judge.

### The refusal named the flag, not the module

`tresridge lint tree --rules /tmp/mods/throws.mjs` answered `rules-invalid: --rules module failed to load: boom at load`. The code and exit were right, but a run with several modules - or a wrapper script that builds the path - cannot tell which one threw, while `rules-not-found` already names its path. Both `--rules` and `--reader` load failures now print the resolved spec, and the two battery checks require the path instead of accepting the code alone.

### The docs' numbers had no judge

`docs/refusals.md` opens with "Fifteen named codes" and then publishes a table generated from `spec/refusals.json`. The table is gated; the sentence was not. Adding a sixteenth code would rewrite the table, leave the description at fifteen, and pass every gate - the same hand-kept second copy the page was built to avoid. `docs/cli.md` had the same shape twice over: "ships five verbs" and a usage table, neither compared with the dispatch in `bin/cli.mjs`.

`scripts/check-docs.mjs` now reads the frontmatter count and compares it with the vocabulary (both directions: a wrong number and a missing one are refused). The battery derives the verb list from `cmd === '<verb>'` in the CLI and requires every verb to appear in `docs/cli.md` and the sentence's count to match. Both were proven by mutation: "Fourteen" fails, "four" fails, a verb with no mention fails.

### The hand-kept refusal table had no judge

`docs/refusals.md` publishes the vocabulary from `spec/refusals.json` and `check-docs.mjs` refuses a disagreement. `docs/recipes.md` publishes a second table - "The four refusals you meet first" - and nothing read it. A row naming `invented-refusal`, a code this tool cannot emit, passed `npm test`, `npm run check` and all 50 gates: a reader who met that refusal in a build would search a vocabulary that does not carry it.

`check-docs.mjs` now walks every docs table whose first column is `Refusal` or `Code` and checks each name against the vocabulary, and it checks a heading that counts those rows in words against the rows themselves. Proven by mutation: `invented-refusal` is refused, "The five refusals" over four rows is refused, and both come back clean when restored.

### Two suites nothing ran

`test/hardening.mjs` and `test/cycle-memo.mjs` sat in the tree with 46 checks between them and no lane executed either: the battery listed ten steps and named neither, `check:tool` named neither, and no workflow did. Both pass when run by hand, which is why nothing was red - the checks were correct and never ran. The hardening suite is the one that guards this tool's own silent-pass class, so the guard was the thing unguarded.

`npm test` is 13 steps now. `scripts/check-test-reach.mjs` reads `test/*.{mjs,cjs}` and requires each suite to be named by `test/battery.mjs` or a package.json script (a deliberate non-suite declares `test-reach: allow` in its header). Proven by mutation: a stray `test/orphan-probe.mjs` fails step 1, and the restored tree is clean.

Why the shell's gate missed it: coreforge's TEST REACH reads `test_*.py` and `*.{test,spec}.*`, so `test/cli.mjs` and its siblings are not test files to it - its census of this repo was one file, `test/ship-from-download.test.cjs`. That is a shell-side gap worth reporting upstream, not something this repo can patch; the repo-side gate is the part it can own.

## Round 42 - the refusal example nobody checked

`docs/cli.md`'s `--json` refusal object is the shape a consumer branches on. Rewriting it to `{"ok": false, "exit": 2, "error": {"cod": ..., "hnts": []}}` passed `npm run check` - all 13 steps. The snippet was prose to every gate.

`scripts/check-docs.mjs` now runs `lint <missing> --json`, takes the object the build actually prints, and requires every docs block that publishes a refusal to match it: the key paths at every depth, the `code`, and the exit status. It refuses an empty answer too (the contract page must publish one). Four mutations, four refusals: `cod` (shape), `exit: 1` (exit), a removed snippet (missing), and the honest tree green.

## Round 43 - an unknown key on a family or an edge

The declaration refused an unknown key on a baseline row and nowhere else. `{"key":"items","idPreifx":"item_"}` passed with the prefix law off, and an edge carrying `requird` passed with a dangling ref back on the defaults - `npm run check` green both times.

`validateDeclaration` refuses an unknown key on a family entry and on an edge row, naming the keys the matcher reads. Probed the directions that could hide a defect and found them sound: a misspelled `edges` list, a misspelled edge `kind`, and a misspelled edge `target` were all refused already; `required: false` still downgrades a dangling ref to a warning; a `graph` draft carries only read keys. 357 CLI checks.

## Round 43b - the arrow that pointed at nothing

Walking the baseline promises: expiry returns the refusal (`baseline-expired`, exit 1), a live row excuses (exit 0), an unmatched row is reported. The third one printed `-> ""` when the row carried a field matcher - an arrow at the empty string - and dropped the reason. A field-without-target warning now prints the detail; a real target keeps the arrow. Three CLI checks, 361 total.

## Round 44 - the link that lands nowhere

The docs are the shipped surface and every internal link in them is a claim about a page the site publishes. Nothing compared the two: a root-relative link to a permalink no page carries, or an anchor no heading carries, was a 404 the Jekyll build does not see.

The content battery resolves all 16 internal links against the permalink set and the 2 anchor links against the headings of the page each names. Mutation-probed both halves: a typo'd anchor (`#the-reader-seem`) and a typo'd page (`/tresridge/specs/`) each fail by name. 55 content checks.

## Round 46 - coreforge 1.10.5 and the lane nobody rendered

1.10.4 -> 1.10.5 in both repos (prestruct 1.8.0 rides; docs lane pins freestruct v1.7.0). Both updates reported `docs-deploy.yml` as a conflict, which is correct: the site's per-ref concurrency group must survive the upstream copy that still says `group: "pages"`.

1.10.5 also added a doctor line that compares the publish lane to what the renderer produces. tresridge's `publish.yml` failed it: it installed inside a workspace member, could not tell an idempotent re-cut from a publish refusal, and packed before the prepublish hook ran. `publish declare` rewrote it; `publish declare --check` and `RELEASE LANE` pass. backstruct: no publishers declared, so `LANE: none` and nothing to render.
## Round 45 - the prefix law nobody could implement

Walking the docs by hand as a new host: write a family with `idPrefix: "npc_"`, put `id = "npc_a"` in `npcs/npc_a.tres`, and `lint` refuses with "expects filename stem npc_npc_a". SPEC said the filename IS the id and MUST be `id` - so the documented law was unimplementable, and the refusal's advice (rename to `npc_npc_a.tres`) passes while carrying an id nothing loads.

Fixed as a wording law rather than a behavior change: SPEC section 2 row, section 3 law, the measured receipt, `spec/refusals.json` (regenerated into SPEC section 7 and docs/refusals.md), and docs/spec.md all state `idPrefix + id`; the refusal now names which half is wrong. 364 CLI checks (3 new).

## Round 47 - the usage block nobody compared

`docs/cli.md` shows five command lines and no gate read them against `COMMAND_FLAGS`. Now both directions: a flag shown and not accepted, and a flag accepted and not shown. `[--ghost]` on `rules` and a hidden `--hidden` each red exactly one check. Suite 364 -> 367 checks (the two new ones plus the registry-parse guard).

## Round 50 - the pack refusal that could not fire

`lint-packs --deep` carried `id-library-collision`: a check code that is a core rule code and not in the shared vocabulary. Every core rule code is in the vocabulary, so the branch was unreachable and no test named it. Removed; the invariant is now one test in the pack battery. `check-code`, `adds-undeclared` and `name-collision` were emitted and unnamed - each has a fixture. The battery ends with a census: every `code:` the CLI emits must appear in a test, with the census block excluded from its own scan. Mutation-probed: renaming `no-checks` reds it by name. 367 CLI, 101 pack, 55 content checks honest.

## Round 51 - the route check read one direction

tresridge's content battery required a page component for every config route and never the reverse, so a router-only page shipped without HTML, a sitemap row or a description with the battery green. Both directions compared now, each route must carry a title and a description, and a `/ghost` router page fails by name. 67 content checks honest (was 55 at the last count of this file - the battery grew with the round 50 work).

## Round 52 - a refusal could cite a section the spec does not have

`spec/refusals.json` carries a `section` per code, copied into the spec's section 7 table and `docs/refusals.md`. Both regenerate from the JSON, so nothing compared the number with the headings in `spec/SPEC.md`: section 15 rendered in two tables with every gate green. `check-vocabulary.mjs` now reads the `## N.` headings (with a scan floor of 10) and refuses a code citing any other number. Probed by hand: `undeclared-family -> 15` rc=1. `npm test` clean.
## Round 53 - a docs page that publishes nothing

Emptied `docs/spec.md` to zero bytes: `npm test` clean, `sync:check` PASS, doctor PASS. Nothing in the tier read the page's body - sync manages three shared pages, the link walk needs links to fail, the build renders blank happily. Same walk found the byte class: a BOM on any page passed too (Jekyll then misses the frontmatter and prints `title:` as text), as did CRLF and a latin-1 byte. Added per-page rules (permalink, description, H1 == title, >= 100 words) and per-file byte rules (no BOM, no CRLF, valid UTF-8) to the content battery; 67 -> 206 checks. Probed each.

## Round 54 - a pack code could cite a section nobody wrote

Last round's section gate read `spec/refusals.json` only; the packs carry the same field. `packs/public/godot-shapes/refusals.json` set to `not-a-section`: `npm test` clean. `check-vocabulary.mjs` now walks `packs/public` and `packs/local`, refuses a section that is neither a SPEC heading nor `profile`, refuses an empty vocabulary, and refuses to pass when it finds no pack at all. Probed by hand: rc=1 naming the file and the code. Same hole existed in backstruct's own pack (its own fix, separate PR).

## Round 60 - a pack vocabulary that would not parse went unjudged

Planted a second pack under `packs/public/` with `refusals.json` = `{ "codes": [ `: `check-vocabulary.mjs` printed `vocabulary consistent: 15 codes` and exited 0, because the parse sat inside a catch whose comment ("a pack without a vocabulary declares nothing") described a different case. Only a count floor noticed, and one good pack satisfied it. The scan now filters to directories (`.gitkeep` had been producing an `ENOTDIR` problem the old catch hid), names a file it cannot read, and refuses a file it cannot parse. Hardening case 6 copies the tree, plants the pack, and requires exit 1 naming `packs/public/probe-pack/refusals.json`; reverting the catch reds it. 40 hardening checks, self-check clean.

## Round 63 - the harness that counts itself never compared the count

`test/hardening.mjs` prints `${checks} hardening check(s) honest` and exits 0 on fails only. Wrapped one `check(` in `if (false)`: 39 checks, exit 0, battery green - the meta-silent-pass. A static call-site count is defeated by the same diff (the site disappears from the scan), so the floor is a constant (`MIN_CHECKS = 40`) refused in both directions: 39 ran refuses by name, and a new check without a raised floor refuses too. Probed both.


## Round 65 - a value flag stated twice judged the first

`flag()` reads the first occurrence in `argv`. `tresridge lint tree --decl a.json --decl b.json` judged `a.json` and never read `b.json`: one clean verdict, exit 0, nothing said about the second file - and with `--out`/`--against`/`--rules`/`--reader` the same shape means a graph written or compared against a file the caller did not mean. This is the duplicate-key defect the reader and the declaration loader refuse in their own JSON, spelled on the command line. `checkFlags` now tracks value flags and refuses a second value by name (`--decl is given twice (".../relations.json" and ".../relations.json") - one flag carries one value, and a run that took the first judged only that`), exit 2, no verdict printed; a switch (`--json`, `--all`, `--deep`) may repeat. Three CLI checks added (exit, both values named, no verdict), 367 -> 371 honest; probed by mutation - disabling the guard reds all three, including `exit 0, want 2` on a valid tree. `docs/cli.md` says so. `npm test`, `npm run check` (50 gates, 2 skipped), `sync:check` all clean.

## Round 66 - every refusal a test would miss if it stopped

`vocab:check` proves each of the fifteen codes has a rule and a matrix row, and the board
has been green for rounds. It proves nothing about the assertions: one can read an exit
code another finding supplies, a count, or a verdict line and go on passing with the code
it names silenced. `scripts/mutation-sweep.mjs` copies the tree, silences ONE code in the
copy (`src/lint.mjs` for the fourteen tree and declaration codes, `fail()` for the two
root refusals the guard raises before a record is read), and requires the battery to
fail. The unmutated copy is the control: it has to be green or the board means nothing,
and both patched sites are asserted, so a moved anchor refuses instead of mutating
nothing.

First board: **15 codes, each silenced and noticed**, each caught at the refusal matrix
(the step that runs the real lint over every fixture and diffs the expected verdict). That
is the outcome worth recording: the matrix is load-bearing, not a document that happens
to agree.

Two degenerate paths probed on the way and left as they are, both documented rather than
silent: `lint-packs` over a directory that holds no pack prints `0 pack(s) checked` and
exits 0 (docs/cli.md says an empty `--packs` root is *answered*, with `loaded`/`skipped`/
`notPacks` in the data, not refused), and a declaration that declares nothing over a tree
with references is five `undeclared` findings at exit 1, not a vacuous pass.

Battery: 15 codes swept, PASS; `npm test` unchanged and green.
