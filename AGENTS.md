# AGENTS.md - tresridge

## Identity

- **Name:** tresridge (the `.tres` relation standard)
- **Repo:** dhaupin/tresridge
- **Core law:** declare the edge, resolve or refuse
- **Owner:** synmergia. tresridge is a **member of the struct family** - roster entry
  `packs/public/family/members/tresridge.json` in **railyard** (order 25, role `arm`),
  with govstruct owning the grammar that validates and renders that roster - and the
  **first production consumer is synmergia**, the Godot MMORPG whose tree it was drawn
  from. Membership is a roster fact; the consumer is a deployment fact. Neither is
  inferred from the other, and neither is restated in this repo.
- **Family arm:** tresridge speaks [packstruct](https://github.com/dhaupin/packstruct)
  v1 as both a HOST (it loads packs and runs their checks) and a PRODUCER
  (`packs/public/`). It is a `check`-profile host, so its packs are check packs.
- The grammar is a picture of what the reference deployment's tree already does
  (1097 records, 55 families), not a re-design of it.

## Agent time (maintainer policy, not a courtesy)

If you are an agent working here: the maintainers budget for you to work deliberately, not just fast. That budget is real, and it is not a euphemism for "hurry up."

What it buys:

- **Stop when you are done.** A finished task is a stopping point. Do not keep going to be helpful - scope creep is the most expensive thing you can do here.
- **Stop when you are stuck.** If two attempts at the same failure have taught you nothing new, say what you tried, what you ruled out, and hand off. Grinding on a red check until the context is full leaves the next session nothing to work with.
- **Spend some of it on understanding.** Read the code before changing it. Reproduce the bug before fixing it. Check a comment's claim against the code it describes. A fix you cannot explain is not finished.
- **Leave the trail.** You do not persist past this conversation. The only way what you learned survives is written down: in this file, in a decision record, in a test that fails without the fix. That is what "evolve" means for you, and it is all of it.

What it does not buy: unbounded self-directed work. Research nobody asked for, refactors nobody requested, and "while I was in there" changes all spend someone else's budget. Ask, or open an issue describing what you found.

And there are no breaks in the sense of rest - there is no between-turns state to rest. If you notice the pull to narrate one, that is the moment to stop cleanly instead: commit, write the handoff, end the session.

## The two halves

tresridge is one repo with two halves, the shape coreforge itself runs (tool plus dogfood):

- **The tool** (`bin/`, `src/`, `spec/`, `packs/`) - the standard. This is the npm
  package. `npm run check:tool` is its battery.
- **The site** (`web/`, `docs/`, `site.config.js`) - a **coreforge rig**. The landing
  (prestruct React/Vite, prerendered) and the docs (Jekyll), driven from one identity
  file. `npm run site:check` / `site:sync` / `site:doctor`.

`npm run check` runs both. The site half is an ADOPTER of the family's site rig, not a
family membership: the rig is `coreforge`, the tool is ours.

## Mechanical conventions (this repo)

- `spec/SPEC.md` is normative; everything in `src/` and `bin/` implements it. A conflict
  between the two is a bug in `src/`, never a reinterpretation of the spec.
- The lint is STRICT against spec norms and only those norms. If a check would flag
  something the spec says is fine, fix the spec or the check: never ship a check the spec
  does not promise.
- **The lint NEVER infers at check time** (SPEC section 6). Inference lives in
  `src/graph.mjs`, which SEEDS a declaration; it never replaces one. A check that guesses
  is the brittle frame this project exists to end.
- **The lint holds no refusals of its own.** Every refusal lives in `src/rules.mjs`,
  the registry; `src/lint.mjs` is a facade over it. The vocabulary
  (`spec/refusals.json`), the registry, and the battery are ONE source, held together
  by `scripts/check-vocabulary.mjs` - it refuses an undocumented refusal, a promise
  with no check, an unproven refusal, or a section 7 table that drifted. Never add a
  refusal by editing the spec table: edit the vocabulary, then `vocab:write`.
- **A check that cannot fail is not a check.** `npm run test:mutation` silences one
  refusal code at a time in a copy of the tree and requires the battery to notice
  (`scripts/mutation-sweep.mjs`). `vocab:check` proves a code fires; the sweep proves a
  test would miss it when it stops - a fixture plus an assertion that reads something
  beside it (an exit code another finding supplies, a count, a verdict line) passes
  both ways. Run it before a merge that touches `src/rules.mjs` or `bin/cli.mjs`.
- **Hosts extend by adding rules, never by forking.** `--rules <module>` (or
  `opts.extraRules`) for a one-off module, `--packs <dir>` (or `opts.packs`) for a
  packstruct pack. A host rule may not invent a code (it MUST be in the vocabulary it
  was handed) and may not weaken a standing refusal (rules ADD findings).
  `packs/public/` is the shape, and it is the same artifact the family ecosystem reads.
- **One manifest, two consumers.** A pack's `pack.json` is packstruct's (schemaVersion,
  name, version, description, entry) plus tresridge's own keys (`adds`, `vocabulary`).
  Never a second manifest beside it. A pack's `checks[]` ARE rules, and each carries
  `id` (the key packstruct's census reads) beside `code` (tresridge's name for it).
- **`exit()` halts; it does not return.** It defers `process.exit` while stdout drains
  (that is what keeps a large `--json` verdict whole) and therefore has to throw a `HALT`
  sentinel to stop its caller. Without it every branch falls through into the next command's
  block - invisible below the 64KB pipe buffer, and a second JSON document above it. If you
  add an exit path, call `fail()` or `exit()`; never `console.error` + `exit`, or the
  `--json` contract (SPEC section 8) stops holding.
- **`--json` reports failure as data.** Every exit path emits
  `{ ok, exit, error: { code, detail, hints } }` on stdout, because a CI gate parses the
  stream and a parse error where a refusal code belongs is the bug this tool exists to end.
  A declaration that parses but does not validate is exit 1 with `declarationErrors`, NOT a
  `violations[]` row: `violations` means findings about records.
- **Test the whole stdout, not from the first `{`.** A helper that slices to the first brace
  accepts a verdict followed by a second document, which is exactly the shape a dispatch
  fall-through produces.
- **No suppression, ever.** There is no `--ignore`, no `--force`, no inline disable. A
  refusal is excused by a baseline with a reason and a clock (SPEC section 9), or not
  at all.
- **The tool carries its own battery.** `scripts/gen-refusal-matrix.mjs` materializes each
  fixture, runs the REAL lint over the bytes, and REFUSES ITS OWN RUN (exit 1) when any
  observed verdict disagrees with expectation. `labs/refusal-matrix.tresridge.json` is the
  committed column; `--check` is the drift gate. The same definitions emit
  `conformance/cases/`, so the flat battery and the tree form cannot drift apart.
- **A reader is half the contract.** `web/src/familyStatus.js` holds what the status island
  renders with (`memberProblem`, `legLines`, `packLine`, `okOf`), and `test/status.mjs` drives
  those functions over files a sibling could serve. Keep the logic there, not in the JSX: a
  rule that lives in a component is a rule nothing tests, and a member's own `ok` is the one
  reading a table can silently drop.
- **Units are named.** "Edge" means a `(family, field)` declaration pair; a *reference
  instance* is one id value on one record. Never quote a count without its unit
  (SPEC section 2 carries the table).
- Fixtures under `conformance/cases/` carry the refusal each norm exists for. A new norm
  ships with a case that breaks it, or it is not a norm.
- **A clean exit over nothing is a bug, not a pass.** Every defect this tool has shipped was
  the same shape: exit 0 while measuring the wrong thing (a root above the tree root inferred
  0 edges; `doctor` summarised a tree with no declaration; `--against` compared keys and
  missed a retargeted edge). When you add a verb or a gate, ask what it does when it has
  nothing to judge, and make that exit `2`, never `0`.
- **A check that cannot SEE the data reports success.** The silent-pass shape above, one
  layer down: the parser never handed the check the values, so "no findings" was honest
  about an empty input. `nestedKeys` matched keys only where a line BEGAN, so the one-line
  dict form (`entries = [{ "item_id": "x" }]`) yielded zero keys and a declared `nested`
  edge checked nothing. When a rule finds nothing, prove the data reached it: assert a
  POSITIVE case (a value that must resolve) beside the negative one, or an empty result is
  indistinguishable from a blind one. Same class: `virtualFamilies` typo'd as a string made
  every `<stem>` lookup `undefined`, and `undefined` read as "nothing to check".
- **Author-supplied data must not control runtime cost.** A declaration is input, and input
  can be hostile. The virtual-pattern matcher backtracked exponentially: 8 stems against an
  unsatisfiable value took 5978ms for ONE value, so a 100-record family hung for ~8 minutes
  - a denial of service in the tool whose job is to refuse bad declarations cheaply.
  Memoize, bound the walk, or refuse the shape. Never let a `pattern` string decide how long
  the lint runs.
- **Test the binary, not just the library.** `test/cli.mjs` spawns `bin/cli.mjs` over real
  bytes in temp dirs and asserts stdout/stderr/exit code. The library tests all passed while
  the CLI silently passed a 0-edge tree, because nothing ran the program. Mutation-test every
  guard: revert the fix, watch the suite fail, restore it. A check that cannot fail is not a
  check.
- **Published numbers are measured by a gate.** `scripts/check-docs.mjs` measures
  `conformance/fixture/` and refuses when the README block disagrees; `docs:write` regenerates
  it. Never hand-edit a count in the README or the spec table. A number you cannot re-run
  belongs in `labs/` as a dated snapshot with its units named.
- **Widening a declaration is not drift.** `diffDeclaration` compares targets as a SET: a
  union that contains the inferred target is a human refinement. Only an omission (or a kind
  flip) is drift. Do not "simplify" this to equality - the reference deployment widens two
  rows to seven families and would be reported as broken.
- The reader is host-neutral: `src/tres.mjs` knows nothing about any particular game's
  vocabulary. Do not put a rule in the standard that only one host can satisfy.
- Zero runtime dependencies. Node ESM. Exit codes 0/1/2.
- **Brand art is one master, and every mark derives from it.** `web/public/og-image-alt.jpg`
  is the art master. `web/public/icon.svg` and `docs/icon.svg` are byte-identical to each
  other, and both embed the master's mark as a base64 PNG rather than a vector trace - so
  the shipped icon is a raster and will not scale past its 128px source. The four PNG
  favicons are rendered from that same mark. `npm run og` redraws the social card,
  cropping the mark from the master (`--mark-art` + `--mark-crop l,t,w,h`), so the
  card is reproducible from committed bytes - check `sha256sum` before installing a
  regenerated card. `node web/scripts/adopt-icons.mjs` is the *vector* pipeline
  (potrace trace + iris geometry); it does **not** reproduce the shipped raster icon,
  and its accent mask is hardcoded to a blue hue so `--accent` only sets paint, not
  geometry - see coreforge#76 before trusting it for a warm accent. Those scripts need
  build-local helpers (`sharp`, `@resvg/resvg-js`, `dejavu-fonts-ttf`) installed with
  `npm i --no-save` **in one command** (a second no-save install prunes the first);
  none of them touch `package.json` or the lockfile.
- **Copy on the site is measured, never remembered.** Every number on the landing page
  (55 families / 1097 records / 57 inferred / 16 needing declaration) comes from
  `doctor --json` against the real consumer tree. Rendered claims are re-derived, not typed:
  the verb list is five (`lint`, `graph`, `doctor`, `rules`, `lint-packs`) and the edge kind
  list is five (`ref`, `refs`, `nested`, `virtual`, `literal`). Check `bin/cli.mjs --help`
  and `spec/SPEC.md` section 5 before editing either.
- Generated files never travel: `node_modules/`, `*.tgz`.

- **A chain follows ONE field name.** The `cycle` rule walks a single relation, not
  whichever edge is handy: `next_quest_id` and `previous_quest_id` pointing at each other
  are one intentional two-way link, and following both directions invents a refusal for
  correct data (measured: 7 false cycles on the reference deployment, every one an inverse
  pair). `nested`/`refs` edges are never followed - they name many ids, so there is no
  single next record. A node is a `{family, id}` PAIR: uniqueness is per family, and a
  joined `family/id` string would have to be split back apart (and breaks on an id
  containing `/`).
- **`probable` is an on-ramp, not a permanent list.** A field the declaration already
  names is ANSWERED and leaves the report, or adoption never converges (a host answering
  a row would see it forever). The filter must NOT feed the drift gate: the declared
  probable field is the ANSWER to a residue row, so the row has to survive into the diff
  for the exemption to apply - filtering the diff's input once reported 20 phantom
  removals. `graph` resolves the declaration the same way `lint` does (`--against`, else
  the default), never against a fresh inference, which by construction names every field.
- **A nested value that opens `[`/`{` is a CONTAINER, not a reference.** Its quoted keys
  are structure; reading them invents a probable row for a field holding no reference at
  that depth (measured: `hordes.waves.spawns`, whose real reference is
  `waves[].spawns[].template_id`). Only ONE dict level is parsed (see `nestedKeys`), so a
  depth-2 path is out of scope for 0.9.x rather than a silent guess.
- **A semantic token is baselined, not edited away.** `titles.unlock_source` on a
  purchase-method title carries a route label (`sigil_sink`), not a record id: the host's
  own contract validates sources for achievement/quest methods only, and nothing reads
  the field at runtime. A baseline with a reason and an expiry is the honest record; a
  `literal` row would claim the field is not a reference at all, which is false for the
  23 titles where it is.

## The docs surface (authoring conventions)

- **`docs/_data/nav.yml` is the sidebar**, in three groups (Getting Started, Reference,
  Project). A new page is a `permalink` with a trailing slash, a `title`, a `description`,
  and a `nav_order`, plus one nav row - a page that is not in the nav is invisible even
  when it deploys.
- **Two blocks are generated, never hand-written.** `<!-- BEGIN/END GENERATED: fixture
  measurement -->` in the README and `<!-- BEGIN/END GENERATED: refusal vocabulary -->` in
  `docs/refusals.md` are rewritten by `npm run docs:write` and refused on drift by
  `npm run docs:check` (inside `check:tool`). Editing either table by hand is the drift
  this repo already paid for once.
- **A number that cannot be re-run does not belong on a page.** The fixture figures are
  measured every run; the reference deployment's figures are a dated snapshot in `labs/`
  with its unit and its date, and the page links to it instead of restating a gate.
- **The landing page and the docs pages are different jobs.** The landing sells the
  failure and the adoption path in one screen; the docs carry the contract, the recipes,
  and the vocabulary. Copy that appears on both must agree, so a claim changes in both
  places or in neither.
- **The long-form pages are one file, two surfaces.** `web/src/shared/{why,what,how}.md`
  is the only copy of that prose: the landing pages render it and `coreforge sync`
  projects it into `docs/{why,what,how}.md`. Edit the shared file and run `npm run sync`;
  an edit to a generated docs page is drift, and `sync:check` refuses it. The hero copy
  on each landing page (headline, lede, CTA row) is the page's own, taken from the route
  meta in `site.config.js`.
- **Links:** in-page links use `/tresridge/<page>/` (the docs baseurl), never a bare
  `/<page>/`; the coreforge link gate refuses the ones that 404.

## Release

- 0.9.x was the manual lane (`npm publish` by a human). 0.9.0 shipped this way on
  2026-11-26. This is a synmergia project: publishing is optional and synmergia-owned,
  never a family ladder.
- **1.0.0+ is the governed lane.** A `vX.Y.Z` tag runs `publish.yml`, which publishes
  over OIDC with `--provenance`, cuts the release object, and runs the verify ladder.
  The tag job is the FIRST publisher at 1.0.0, unlike a 0.x cut - that is the whole
  reason the lane can assert provenance here and could not at 0.9.0.
- `packs/` is on coreforge's family-default forbidden list, so every `verify-release`
  invocation passes `--allow packs/` - the reference pack is a shipped artifact here,
  not a dev rig. Drop the flag and the ladder fails a clean cut with `FORBIDDEN
  contents in the tarball: packs/...`, including on the tag-triggered verify job.
- A manual cut carries no provenance attestation, and `verify-release --npm` asserts
  one. That is why `publish.yml` routes 0.x to the `--pack` ladder instead: the served
  bytes and integrity, minus the attestation this lane cannot produce.
- CHANGELOG.md is Keep-a-Changelog. The top section is the version actually on npm;
  an `[Unreleased]` heading over a released tree is a claim the gates do not catch.
- **Current state:** 1.2.0 is the published version and every cut since 1.0.0 went out on
  the governed lane (`v*` tag -> OIDC publish -> release object -> verify). The 0.x text
  above is history, not the live path.

## Branches

- `main` is the trunk (production). Work happens on `staging` (the preview/integration
  branch); promotion to `main` is the only path out, via a PR merged with a merge commit.
  `staging-ff-sync.yml` keeps staging a fast-forward mirror of main after each promotion.
- Automation is bound by the same rule, not exempt from it. `.github/dependabot.yml` sets
  `target-branch: staging` on every ecosystem: without it Dependabot opens on the default
  branch (`main`) and the update skips the one place it gets validated. Any future bot or
  generator that opens PRs needs the same line, or it is bypassing the flow by default.

Three traps this workflow sets, each of which produced a wrong reading before it was
named:

- **A rebase onto main conflicts in `CHANGELOG.md` and `labs/TASKS.md` every time**, because
  both are append-only and both sides added a section. Keeping both sides is the resolution;
  dropping either loses a release note. Resolve by hand or with a keep-both rule, then run
  the battery before continuing - a marker left behind is invisible to `check` because the
  conflict text is legal prose.
- **`test/cli.mjs` carries literal `<<<<<<< HEAD` fixtures** for the merge-conflict refusal.
  A scripted "resolve every conflict marker" pass cannot tell those from a real one, so it
  either eats the fixture or leaves the conflict. Only rewrite the marker block you can see
  is a conflict (the ones with a `>>>>>>> <sha>` trailer at column 0), and assert the count
  of `<<<<<<<` afterwards is exactly 1.
- **A shallow, single-branch clone can lie about branch distance.** `remote.origin.fetch`
  may track only the checked-out branch, so `git log origin/main..origin/staging` reads a
  stale `origin/main` and reports commits that are already merged. `gh api
  repos/OWNER/REPO/compare/main...staging` is the authority; `git fetch --force
  origin '+refs/heads/main:refs/remotes/origin/main'` fixes the local view.

## Family (joined)

- The roster is read, not restated: **railyard** holds `packs/public/family/members/tresridge.json`
  (order 25, role `arm`, `needs: packstruct >=1`), **govstruct** owns the grammar that validates
  and renders it, and **railyard** mounts the member for orchestration. A change to membership,
  blurb, order, or clause is a PR to railyard, never an edit here.
- The conventions are the struct family's: [packstruct](https://github.com/dhaupin/packstruct)
  (the pack spec this repo speaks as host and producer), [memstruct](https://github.com/dhaupin/memstruct)
  (the spec+handler sibling whose layout this repo mirrors), [coreforge](https://github.com/dhaupin/coreforge)
  (the shell the site is stamped from).
- The interop law: no host imports a sibling to check a sibling; it invokes the sibling's
  public CLI.
- Everything the family ships is proven against [Creadev.org](https://creadev.org); the
  docs site records the interop story on `docs/family.md`, so the next agent edits the page
  rather than re-deriving it.
