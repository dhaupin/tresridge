# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Docs: the reader seam is one record per file, and a table should export

A host integration (`@creadev.org/tasks` in appstruct) keeps its records in a markdown
table and answered `walk` with virtual paths; the run stopped at `walk() named ... which
does not exist`. The refusal is right - a path that is not a path turns every read after
it into a guess - but the README never said the refusal was the shape of the seam rather
than a mistake to work around.

The reader section now says both: one record is one file, and a host with many records in
one file should export one record per file from its source of truth, declare the edges,
and gate the generator with a `--check` so the copy cannot drift from the rows it came
from. A reader that returned one record per *container* would lint containers, not
records. No code changed.

### Added: every refusal is proven to be missed when it is silenced

`vocab:check` proves each code in the vocabulary has a rule and a fixture row. That is a
claim about the registry, not about the tests: an assertion can pass on an exit code
another finding supplies, on a count, or on a verdict line, and go on passing with the
code it names silenced. `npm run test:mutation` (`scripts/mutation-sweep.mjs`) copies the
tree, silences ONE code at a time in the copy - `src/lint.mjs` for the fourteen tree and
declaration codes, `fail()` in `bin/cli.mjs` for the root refusals the tree guard raises
before a record is read - and requires the battery to fail. An unmutated copy must be
green first, or the board means nothing; the anchors it rewrites are asserted, so a moved
site refuses instead of mutating nothing. The first board: **15 codes, each silenced and
noticed**. It is not in `check:tool` (fifteen battery runs), which is why it is a script
to run before a merge rather than a gate on every push.

### Fixed: a value flag stated twice judged the first

`flag()` reads the first occurrence of a flag in `argv`, so `tresridge lint tree --decl a.json --decl b.json` judged `a.json` and never read `b.json` - the run that reads as "both" printed one clean verdict, at exit 0, with nothing said about the second file. The duplicate-key defect the reader and the declaration loader refuse in their own JSON, spelled on the command line. A value flag given a second value is a usage error naming both (`usage: --decl is given twice ("a.json" and "b.json")`), exit 2, no verdict printed; a switch may still repeat.


### Fixed: a pack code could cite a section nobody wrote

The pack vocabulary under `packs/` carries the same `section` field as `spec/refusals.json`, and the section gate added last round read only the core file. `packs/public/godot-shapes/refusals.json` edited to cite `not-a-section` passed the whole battery. A pack code now names either a numbered section of the spec or the literal `profile`; the scan walks `packs/public` and `packs/local`, refuses an empty vocabulary, and refuses to pass when it reads no pack at all.

### Fixed: a refusal could cite a section the spec does not have

Every code in `spec/refusals.json` carries a `section` field, and that field is copied into two generated tables (the spec's section 7 table and `docs/refusals.md`). Nothing compared it with the document: the tables regenerate from the same JSON, so a code edited to cite section 15 regenerated cleanly and named a heading that does not exist. `scripts/check-vocabulary.mjs` now reads the `## N.` headings out of `spec/SPEC.md` and refuses a code that points at any other number. Probed: `undeclared-family -> 15` fails with the code and the number named.

### Fixed: a docs page that publishes nothing

`docs/spec.md` emptied to zero bytes passed every gate. `sync:check` only manages the shared column (`why`/`what`/`how`), so it reports "all derived surfaces current" with the page blank; the link walk finds no broken link in a page that carries no links; the docs build renders an empty page without a word of complaint. The nav gates prove a page exists, never that it says anything.

The content battery now reads every page in `docs/`: a permalink, a description, one H1 that is the frontmatter title, and at least 100 words of body (the shortest page here carries 421). Probed: the emptied page fails on the permalink, the description and the body; a retitled H1 fails by name. 67 -> 206 content checks, because the byte rules and the page rules run per file.

### Fixed: the route check read one direction

The content battery compared `site.config.js` routes to `web/src/pages/routes.jsx` and required a page component for every route. It never read the other way, so a page added to the router alone shipped with no prerendered HTML, no sitemap row and no per-page description while the check kept passing. Both directions are compared now, and every route must carry a title and a description. Probed: a `/ghost` page in `routes.jsx` fails with the path named.

### Fixed: a pack refusal that could not fire, and three nothing named

`lint-packs --deep` carried an `id-library-collision` refusal: a pack check may not re-use a code the core registry owns. It required a core rule code the shared vocabulary does not carry, and every core rule code is in the vocabulary - so the refusal was unreachable, and nothing named it. It is gone; the invariant it guarded is stated where it belongs, by a test that every core rule code is in the vocabulary.

Three refusals the pack layer does emit had no test that named them: `check-code` (a check with no code), `adds-undeclared` (an `adds` row the vocabulary does not carry) and `name-collision` (two packs with one leaf name under different grouping dirs, where the second silently replaced the first in the "seen" map). Each has a fixture now, and the pack battery ends with a census: every `code:` the CLI emits must appear in a test, and the census block excludes itself so it cannot answer itself. Renaming `no-checks` in the tool reds it by name. 97 -> 101 pack checks.

### Added: the usage block is judged against the parser, both ways

`docs/cli.md` opens with the five command lines a reader copies, and nothing compared them to `COMMAND_FLAGS`. A flag could be dropped from the docs, or a typo could sit in a line a reader pastes, with every gate green. The CLI suite now reads the registry and the fenced block and refuses both directions: a flag the usage block shows and the verb does not accept, and a flag a verb accepts that the docs never show. Mutation-tested - `[--ghost]` on `rules` and a hidden `--hidden` in `COMMAND_FLAGS` each red exactly one check.

### Changed: the shell, at coreforge 1.10.5, and the lane it renders

`coreforge` 1.10.5 and `prestruct` 1.8.0; the docs deploy lane pins freestruct v1.7.0, keeping this site's per-ref concurrency group across the upstream copy (the reason the update reported a conflict instead of replacing the file).

The upgrade also made the doctor name what it had never compared: `LANE: the publish lane is not the lane this coreforge renders`. `publish.yml` had drifted from the renderer, so the release lane was running a script nobody renders any more - a workspace install run inside a member directory, a publish that could not tell an idempotent re-cut from a real refusal, and a pack step that could build an empty `dist/`. `coreforge publish declare` rewrote it from the declaration; `publish declare --check` and the doctor's `RELEASE LANE` gate both pass now, and the check battery is unchanged at 364 CLI checks and 55 content checks.
### Fixed: the prefix law, stated as the tool enforces it

The spec said `filename` MUST be `id` and that a record's identity is its filename stem. Under a family's `idPrefix` the tool has always required the stem to be `idPrefix + id`, because the reference tree's `achievement_bloom_contained.tres` carries id `bloom_contained` - so a reader who implemented the documented law wrote `npcs/npc_a.tres` with `id = "npc_a"` and was refused with "expects filename stem \"npc_npc_a\"", which names the doubled stem and never says which half is wrong. Renaming the file to `npc_npc_a.tres` passes and carries an id nobody loads.

The law is stated where it is enforced: SPEC section 2's `filename` row, the section 3 law, the measured receipt, the refusal vocabulary (regenerated into SPEC section 7 and `docs/refusals.md`), and `docs/spec.md`. The refusal names the mistake now - `declared id "npc_a" already carries the prefix "npc_" - under this idPrefix the id is the stem WITHOUT it, so "npc_a" declares "a" (or the family's idPrefix is wrong)` - and the CLI battery holds both halves: the prefixed declaration is refused with that sentence, the bare id under the same prefix lints clean.

### Added: every internal docs link is judged

A root-relative link in the docs is the site's own, and nothing compared it to the pages the site publishes: a link to a permalink no page carries was a 404 no build step noticed. The content battery now resolves every internal link in `docs/*.md` against the permalink set, and every anchor against the headings of the page it names - `recipes.md` and `start.md` both link to `/tresridge/cli/#the-reader-seam`, so the heading half judges something real.

### Fixed: `baseline-unmatched` printed `-> ""` instead of why

A baseline row that carries a `field` matcher and matches nothing printed `WARN baseline-unmatched <record> .<field> -> ""` - an arrow pointing at the empty string, which reads as a ref that resolved to nothing - and dropped the detail, the sentence that says to retire the row. A warning with a field and no target now prints the detail; a warning that does point at a target keeps the arrow.

### Fixed: an unknown key on a family or an edge was ignored

`{"key": "items", "idPreifx": "item_"}` left the prefix law off, and `{"field": "home_zone_id", "requird": true}` handed a dangling ref back to the defaults - both with a clean verdict. Baselines have refused an unknown key since they landed ("an ignored key is a silent suppression"); a family entry and an edge row did not.

`validateDeclaration` now refuses an unknown key on either row by name and lists the keys the matcher reads (`unknown-rule`, exit 1). The graph draft writes only keys from those lists, so a draft still validates.

### Fixed: a docs JSON example nobody checked

`docs/cli.md` publishes the refusal object a `--json` call prints, and no gate read it: the snippet could name `{"cod": ..., "hnts": []}` - keys this build never emits - and the whole battery stayed green. A reader writing a parser against that example built on a shape that does not exist.

`scripts/check-docs.mjs` compares every fenced JSON block that publishes a refusal with a refusal this build prints (`lint <missing> --json`): same keys at the same depths, the same `code`, and the exit code the run returned. It also refuses a docs tree that publishes no such example at all, since the contract lives there.

### Fixed: two suites nothing ran

`test/hardening.mjs` (38 checks) and `test/cycle-memo.mjs` (8) were in the tree and no lane ran either: not `test/battery.mjs`, not a package script, not a workflow. Both pass, so nothing was red - they simply never executed, and the hardening suite is the one that guards the silent-pass class this tool exists to refuse. `npm test` runs 13 steps now, the two suites among them.

`scripts/check-test-reach.mjs` is the gate that would have caught it: every suite under `test/` must be named by `test/battery.mjs` or a package.json script, or say `test-reach: allow` in its own header. coreforge's TEST REACH gate reads `*.test.*` and `test_*.py`, so this repo's `test/<name>.mjs` naming was invisible to it - one of nine suites was in its census.

### Added: a hand-kept refusal table is gated like the generated one

`docs/recipes.md` opens a section with "The four refusals you meet first" and lists them in a table. That table was a second copy of the vocabulary with no judge: a code the tool cannot emit sat in it, and the row count could disagree with the heading, while every gate stayed green - the generated page in `docs/refusals.md` was checked, the hand-kept table beside it was not. `scripts/check-docs.mjs` now reads every docs table whose first column is `Refusal` or `Code`, refuses a name that `spec/refusals.json` does not carry, and refuses a heading that counts its rows in words and gets the number wrong.

### Added: the docs' counts are gates

Two numbers the docs publish by hand are now compared with the code that decides them. `docs/refusals.md` said "Fifteen named codes" in its frontmatter while the generated table below it came from `spec/refusals.json` - a sixteenth code would regenerate the table and leave the sentence saying fifteen, which is the drift that page exists to refuse. `docs/cli.md` said "ships five verbs" and named them in a table, with nothing comparing either to the dispatch in `bin/cli.mjs`. `scripts/check-docs.mjs` now refuses a frontmatter count that disagrees with the vocabulary, and the battery compares the verbs `bin/cli.mjs` dispatches with the docs that must name them and count them.

### Changed: a module that fails to load names itself

`--rules` and `--reader` answered a throwing module with `--rules module failed to load: boom`, which leaves a run with two modules unable to say which one broke. Both refusals now name the path the flag resolved to, matching what `--rules module not found: <path>` already did. The battery's two checks require the path rather than accepting the code alone.

### Fixed: a reader that closes the pipe is not a crash

`tresridge rules | head` printed a Node `triggerUncaughtException` banner on stderr and exited 1. The listing is written with `console.log`, a closed pipe makes that write fail, and the top-level catch turned the failure into `fail('EPIPE', ...)` - a usage code named after the OS - whose own exit path threw `HALT` where nothing answered it. The banner landed on top of the answer the reader had already taken.

A closed pipe now exits 0 with nothing on stderr, and `HALT` escaping the catch is answered instead of rethrown. A refusal that happens before any write is untouched: `lint /nope | head` still exits 2 with `tree-not-found`. Two checks in the tool battery pin it (stderr empty, exit 0), and both fail against the old binary.

### Fixed: the SPEC's usage-code list was missing two codes the tool emits

`docs/cli.md` carries a refusal table, and a gate compares it against the codes `bin/cli.mjs` can emit, so that table is complete. SPEC section 8 carries the same list as prose, and nothing compared it. It was missing `packs-invalid` (`--packs` names a file, or a `pack.json` that cannot be read) and `graph-out-overwrites` (`--out` names a file that differs from the draft). A host implementing against the SPEC would have met two codes its contract did not name.

Both are in the list now, and the docs-table gate compares the SPEC sentence the same way: every exit-2 code the CLI emits is named there, and the sentence invents none. Proved by deleting `packs-invalid` from the sentence (the check names it) and by adding a code the tool cannot emit (the other check names it).

### Fixed: `doctor` said "needs declaring" about a field it had just counted as declared

Inference names an edge from the FIELD name (`home_zone_id` -> `zones`). A declaration may name an edge inference cannot (`owner_id` -> `npcs`), and that field sat in `residue.undeclared` forever. `doctor` printed it as a need while counting the same edge under `declared edges`:

```
  edges inferred:  0
  needs declaring: 1 field(s)
  declared edges:  1
  violations:      25
```

Following that row adds a duplicate edge, which the declaration validator refuses. `graph` had the same row in its residue list (its `probable` list was already filtered against the declaration; `undeclared` was not).

Both verbs now filter against the declaration in force, in the human line and in `--json` (`needsDeclaring`, `probableDeclaring`, `residue.undeclared`). What is left is what is actually open, and a declared field whose values name nothing stays a `dangling-ref` violation.

### Fixed: the opt-in gate tier ran in no lane

`site:check` ran `coreforge check`, and CI runs `npm run site:check`. Neither carried `--all`, so the 11 opt-in gates were judged by nothing - not by CI, not by `npm run check`. ACTION PINS is one of them: it reads every `uses:` in `.github/workflows/` and refuses a ref that is not a full SHA. A pull request could pin an action to a moving tag and pass every lane this repo has.

`site:check` runs `--all` now (50 gates, 2 skipped, ~0.3s more), and `test/content.mjs` reads the script and the workflow, so a lane that quietly narrows back to the default tier fails the battery.

### Fixed: the SPEC's key list for `doctor --json` was one short

The object carries `probableDeclaring` (the count of `*_id`-shaped fields that are not declared edges, which the human output prints as "probable refs"), and the SPEC's enumeration of the object did not name it. A host reading the SPEC to build a consumer would not know the key existed.

`test/cli.mjs` now compares both documented objects - `lint --json` and `doctor --json` - against the SPEC in one place: the emitted key set must equal the documented key set, and the SPEC must name every key. A key added to the object without a line in the SPEC fails the battery, and so does a key the SPEC promises after the tool stopped emitting it.

### Fixed: a mistyped verb was diagnosed as a tree problem

`unknown-command` is the documented code for "the first argument is not one of the verbs", and it was reachable only when the typo happened to carry a valid tree root: `frobnicate` alone said `frobnicate needs a tree path` (`usage`), `frobnicate nowhere` said `tree-not-found`, and `frobnicate <a directory above the root>` said `not-a-tree-root`. A host branching on `unknown-command`, as the refusals table tells it to, missed every spelling but one.

The verb is judged before anything reads a path now, against the same `COMMAND_FLAGS` table that already listed them, so all six spellings answer `unknown-command` with exit 2. The fall-through branch that used to own the code is gone - one refusal, one place. `test/cli.mjs` pins each spelling and fails five checks against the old binary.

### Fixed: the landing asked for a font the shell never copied in

coreforge 1.10.4 ships Inter Variable and declares `@font-face` at `/fonts/inter-var-latin.woff2` in `web/src/styles.css`, but `web/public/` is a site-owned prefix, so `update` writes the face into `docs/assets/fonts/` and leaves the landing's tree without it. Every browser fell back to DejaVu without a word - the exact defect 1.10.4 exists to fix, one directory over.

The face and its SIL OFL licence are in `web/public/fonts/` now, `body` reads `var(--font-sans)` instead of a hand-written stack whose first entry never loaded, and the head preloads it. `test/content.mjs` reads every absolute `url()` in the stylesheets against `web/public/`, so a shell that names a file it does not deliver fails the battery instead of a render.

### Documented: a double star is a run of characters, not a directory wildcard

`*` no longer crosses a segment, but `**` is still `.*`, so the slash after it is literal: `npcs/**/*.tres` matches `npcs/deep/a.tres` and not `npcs/a.tres`, while `npcs/**` matches both. SPEC section 9 and `docs/refusals.md` say so now, and a CLI check pins the pair, because a host who writes the bash form and gets a violation should be able to read why.

### Fixed: the baseline whose teeth were painted on

SPEC section 9 calls `expires` "the teeth" and lets a host omit it only when the row carries a MIGRATION-NOTE. Nothing read that: a baseline of `{ code, reason }` excused its refusal forever and the run printed `0 violation(s), 0 warning(s)` - a permanent hole, silently. An `expires` was trusted rather than read, so `"2026-13-01"` parsed to `Invalid Date`, which is never `< now`: a typo'd clock never ran out while the row looked like it had one.

Both shapes are refused now (`unknown-rule`): a clockless row must carry `MIGRATION-NOTE` in its `reason`, and an `expires` must be a date the tool can read. The expired/unmatched bookkeeping also compared reason strings, so two rows sharing a reason hid the unmatched one behind the expired one's note; rows are tracked by identity now.

### Fixed: a UTF-8 BOM is encoding, not an unparseable record

CRLF was already tolerated; a BOM was not. The marker made the first line unreadable, so the id line vanished and a perfectly good record was reported `unparseable-record` - "no [resource] section and no field lines". The JSON reader had the same hole from the other side: `JSON.parse` rejects a BOM, so a BOM'd record came back `unparseable` while its bytes were valid.

Both readers strip one leading `U+FEFF` now. The strip only removes the marker: a BOM'd record with a real dangling ref still refuses, and names the record.

### Fixed: a rule's declared severity was never read

The rule contract says `severity` is the default and a finding may override it. The pipeline read the finding, then the **core registry**, and never the rule: a pack rule or a `--rules` module that declared `severity: 'warning'` had its findings counted as violations, so a host asking for a note got exit 1. Core rules only appeared to work because their registry entries carry the same value.

The severity map is built from the rules actually run now, with core entries last so a host rule reusing a core code cannot soften a standing refusal.

That also left the pack campaign's warning branch dead - `warned.length ? 'PASSED' : 'PASSED'` reads the same on both arms - so a warning rule that fired and a rule that found nothing pinned one verdict, and the ledger could not see either start or stop firing. `FIRED` is its own verdict now, with the finding in `detail`.

### Fixed: a pack whose default export is the array was read as having no checks

`checksOf` looked only at `module.checks`/`module.rules` after the loader preferred the default export, so a pack that wrote `export const checks = [...]; export default checks;` was refused as "entry exposes no checks[]" - and in fixture mode censused zero in silence. A bare-array default is the list now, and a default object without checks falls back to the named export.

### Changed: a glob star no longer crosses a path segment

`record` and `field` matchers accept globs, and `*` was compiled to `.*`. A row written `record: "npcs/*.tres"` - which every reader takes as "the files in npcs/" - therefore also excused `npcs/deep/npc_deep.tres`: a narrow row silently widened into a subtree, with nothing in the output saying so.

`*` matches inside one path segment now, `?` matches one character, and `**` is how a row says "anywhere under here". The change makes a too-broad row NARROWER, so a tree that leaned on it reports violations instead of excusing them - loud, never silent. Update a row to `npcs/**` to keep the old reach.

### Fixed: a host rule that throws or returns garbage is refused by name

The lint validated the modules it LOADED and not the rules it RAN. A `--rules` module or pack check that threw surfaced as `internal-error: kaboom`; one that returned a string, `found.map is not a function`; one that returned `[null]`, `Cannot read properties of null`; and one that returned `[{}]` printed `FAIL  undefined  undefined`. Every one of those sends the reader to file a bug against this tool, or shows a line nobody can act on, when the bug is in the module they wrote.

A host rule that throws, returns something other than an array of findings, or returns a finding with no code is `rules-invalid` (exit 2) naming the pack and the rule, the same treatment `reader-invalid` gives a reader. A rule returning nothing found nothing, and stays a clean run. Core rules are unaffected: a bug in this tool is still this tool's.

`scripts/run-packs.mjs` prints that name too, instead of letting the exception out as a stack trace.

### Fixed: a path the lint dropped, and a count that read as nothing to see

`lint-packs` read its directory from `argv[1]` only, so `lint-packs --deep packs` dropped the path and judged the package's own packs - a green verdict about a directory nobody named. The path is now the one positional anywhere after the command, and two of them are a usage error rather than one silently winning.

Nothing in the CLI read `argv[2]`, so an extra path was dropped without a word: `lint tree typo` judged `tree`, and `rules whatever` judged nothing at all. Every command now counts the tokens no flag claims, refuses more than one (none for `rules`), and names them.

The summary counted packs that *loaded*, so a root whose only pack had a broken manifest printed `0 pack(s) checked` beside its `FAIL`. It now says `0 of 1 pack(s) checked`, and `--json` carries `packsFound` beside `packsChecked` for the same reason.

### Fixed: the family table dropped the one boolean that carries the verdict

The status page read every sibling's `/status.json` and rendered the legs and the packs, and never showed the file's own `ok`. A member whose `ok` is false while every row it serves reads `PASS` - a leg it added outside the three, a check that failed after the file was composed - appeared in the family table as a green row. The reader's rules were prose in a comment and nothing tested them.

`ok` has its own column now (`true`, `false`, or `not stated` when the member does not carry one), and the reader's rules moved into `web/src/familyStatus.js` where the status battery drives them: a member serving the dialect without a `legs` or `packs` array is shown as not serving it with the reason - it used to throw inside the render and take the whole table down, which is the opposite of "one bad sibling degrades only its own row" - a leg with no verdict reads `unjudged`, and a null entry in either list is named rather than thrown on. The battery reports its own count now (59 checks) instead of only the three leg verdicts.

### Fixed: a directory with no manifest vanished from a green lint

`discoverPackTree` collects the directories under a packs root that lead to no pack, and `lint-packs` threw that list away. Rename `pack.json` by accident and the pack disappeared from the run: the summary said `1 pack(s) checked`, `packsFound` said 1, and nothing named the directory that had just stopped being judged. The same silent drop the tree lint refuses with `not-a-tree-root`.

Those directories are `unpackaged` warnings now, naming the path and what it holds (`packs/typo/test: holds run.mjs but no pack.json - not a pack, so nothing in it was linted`). A README on its own is not a pack claim and stays quiet. The human summary adds `, N dir(s) hold no pack.json` and `--json` carries `packsSkipped` beside `packsFound`.

### Fixed: a staging push cancelled the main docs deploy

`docs-deploy.yml` used one `pages` concurrency group for every ref, and GitHub keeps only one pending run per group: pushing main and then staging - the normal promotion, and what `Sync staging to main` does by itself - cancelled main's run, the only ref whose deploy job publishes. The site kept serving the previous commit while staging reported green. The group is per ref now.

### Fixed: `graph`'s write was invisible to a machine, and the docs promised a refusal it did not make

`graph --json` printed the declaration and the residue but not whether it had written a draft, and `--json --out` does write: a host could not tell "wrote it" from "wrote nothing" without stat-ing a path it had to reconstruct. The JSON now carries `written: <path>` or `written: null`.

`docs/cli.md` said `graph` refuses to write over an existing differing declaration "whether or not `--out` named it", exit 2. Only an explicit `--out` does that; the default target (`<tree>/relations.json`) is never overwritten and the run exits 0 with the residue on stdout and a note on stderr. The docs now say what the code does, and why: the default run is the on-ramp, and its product is the residue.

### Fixed: a row that floods stdout floods the lint

`lint-packs --deep` runs the pack's declared row, so the host inherits whatever that row prints. Two shapes came out of the walk:

- a row printing two megabytes on one line was echoed into the terminal whole - the "last three lines" display is one line when the row prints one line - and the same bytes were carried into `--json`;
- a row printing past `spawnSync`'s default buffer was refused with `spawnSync /usr/local/bin/node ENOBUFS`, which is the buffer talking, not the pack. The `ARMED` line said `(exit null)` and the reader had to know what ENOBUFS means.

The run now sets an explicit 4 MB buffer, clips what it keeps to 8 KB at each end with the clipped byte count, and reports `printed more than its 4 MB output buffer` when a row exceeds it. `ARMED` carries the row's real output size and the clip, each echoed line is cut at 160 characters, and a run that did not exit says so instead of `exit null`. Six checks in `test/packs.mjs` hold it: a 2 MB row passes and its output is clipped, a 6 MB row is refused by name, and the host's own output stays under 5 KB in both cases.

The wall walk: every CLI surface exercised as a program, and the four places where a run could come back clean without having judged what it was asked to judge.

### Fixed: a pack that lies about its own coverage

`armedCoverage` is the one manifest key whose claim nothing checked. packstruct confirms the file ships and deliberately never runs it (*runs are the host's business*), and tresridge - the host - didn't run it either. Three shapes passed every gate:

- `lint-packs --deep` tested containment lexically (`not absolute, no .., exists`), so `test/run.mjs -> /etc/hostname` shipped as the pack's own armed row. packstruct's own lint refused it; the host did not.
- A row that ships inside and exits nonzero passed, because nothing ran it. `armedCoverage: "test/run.mjs"` with a file that does nothing at all was a green pack.
- `/status.json` reported the pack as a row with a check count and no verdict, so a pack `lint-packs --deep` refused arrived at the family contract as a passing row.

`--deep` now runs the declared row (`node <row>`, exit 0 or `armed-run` quoting the row's first error line) and resolves containment instead of reading it, and the status emitter judges each pack through `lint-packs --deep --json` - spawned, not reimplemented - carrying `packs[].verdict`, `packs[].detail` and one top-level `ok`. The island shows a red pack row as red; a member serving the older shape shows unjudged, never passed.

What the host cannot know is whether the row arms anything: a row that exits 0 having asserted nothing still passes. That limit is written down on `docs/packs.md` rather than papered over, and the gate records the row's output instead of a bare tick.

### Added: the site content battery

`test/content.mjs` (48 checks, `[10/10]` in `npm test`) judges what no other gate did: that each shared file projects byte-identically into its docs page, that no Liquid survives the projection, that the renderer turns the prose's tables into tables, that every route in `site.config.js` has a page component and every page component is routed, and that each shared page is listed in the docs nav. Mutation-tested both ways - an edited docs page and a renderer without the table branch each fail it.

### Content: why, what and how are one file with two surfaces

The landing pages carried a second copy of the prose the docs lane already had, so a claim had to change in two places or in neither. `web/src/shared/{why,what,how}.md` is the only copy now: the pages render it and `coreforge sync` projects it into `docs/`. The seeded shell boilerplate ("Why a shell") never reached a commit - the original prose moved into the shared files instead.

New page: `/how` - *How a tree gets checked*, the five steps from reading the tree to excusing a refusal on the record, with the exit-code table a pipeline branches on. It is in the nav, the sitemap, and the docs nav.

### Fixed: a markdown table rendered as pipes on the landing

`web/src/components/markdown.js` had no table support, so any shared content with a table (the field list, the exit-code table) shipped as raw `| a | b |` text. The renderer carries the table subset now - a row with pipes over a separator row of dashes - and emits the same `<table>` kramdown renders in the docs lane.

### Fixed: a link above the draft is still a link

`graph --out` refused a symlink at the file itself, and wrote straight through one at any directory above it: `--out outdir/g.json` with `outdir -> /tmp/x` created `/tmp/x/g.json` and reported the draft written. Every component of the path is walked now and the first link is named. A `--out` whose directory does not exist says so (`... is not a directory - a draft is written into a directory that exists`) instead of printing a raw `ENOENT` from inside `open`.

### Fixed: a stem named like an Object member was read as mapped

`virtualFamilies` is a plain object, so `stemsResolve` asking for `<toString>` found the inherited `Object.prototype.toString` instead of nothing, took it as a declared mapping, and looked the capture up in a family that does not exist. The result was a `dangling-ref` on a value that was fine - `pattern: "<skills>_<toString>"` against `fire_anything` failed with `"fire_anything" does not match or its stems do not resolve` while `<skills>` resolved and `<toString>` was simply unmapped, which the spec says is nothing to check. `Object.hasOwn` decides now.

### Fixed: a pack that cannot be read is not "no pack here"

A scanned packs root tolerated any child whose `pack.json` failed to load, on the theory that the child is a grouping directory. Discovery only names a child *because* it holds a manifest, so that tolerance covered a manifest that exists and cannot be read: a `pack.json` that was a pipe hung the run (a FIFO read waits forever), and a corrupt one printed `packs: none loaded - no pack.json in p1` and exited 0 - a green check with the host's pack never armed.

Only a missing manifest earns the grouping-directory allowance now. A `pack.json` that is a pipe, a device, or unparseable JSON is `packs-invalid`, naming the file: `pack .../packs/p1: pack.json is not readable (...)`.

### Fixed: a read cannot block, and a write cannot leave the tree

- **A FIFO where a record belongs hung the run with no output.** `zones/x.tres` as a pipe made `readFileSync` wait for a writer that never came: `lint` printed nothing and never returned, so CI hung with no failing line to read. A character device (`/dev/zero`) did the same with memory. Both are now `unparseable-record` findings that name the kind (`is a fifo, not a regular file - a record is a file the tree carries`).
- **A record could be a link out of the tree.** `zones/zn_x.tres -> /tmp/secret.tres` was counted as a record, so the tree carried data it does not have. It is `unparseable-record` now, with the link named; a link that resolves inside the tree is still a record.
- **`graph --out` wrote through a symlink.** `--out out/g.json` with `out/g.json -> /tmp/x` created `/tmp/x` and reported the draft written. The draft is refused as `graph-out-overwrites` when the out path is a link or not a regular file.
- **A FIFO declaration blocked every verb that reads the contract.** `relations.json` as a pipe hung `lint` before it printed anything; it is `declaration-unparseable` now.

### Fixed: an empty flag value is an unset variable, not a request

- `--decl ""`, `--rules ""` and `--reader ""` were read as "not given", so the run continued against the default declaration and printed a verdict over a file nobody named. `--packs ""` already refused; the rest do now, with the reason spelled out: `--decl needs a value, and "" is not one - an empty value is an unset variable, not a request`.
- `--decl=relations.json` is the spelling every sibling tool takes, so it was answered `unknown flag --decl=relations.json` beside a list that contains `--decl`. It now says ``--decl takes its value as `--decl <value>`, not `--decl=<value>` ``.

### Fixed: a packs root is descended through, so the documented example works

- `--packs ./packs` armed nothing on this repo's own layout. `packs/<group>/<pack>/pack.json` is the layout both hosts use, and the loader read every child of the root as a pack, so `packs/public` was recorded as "not a pack" and the run continued with zero pack rules - while `docs/packs.md` showed `npx tresridge lint data/ --packs ./packs` as the way to arm them, and `lint-packs ./packs` (the same doc's author-time gate) failed on that layout with `public [manifest]: no parseable pack.json`.
- The loader descends through a grouping directory now, up to four levels, skipping dot dirs and `node_modules`. A grouping directory that leads to no pack is still named (`packs: none loaded - no pack.json in public`), and `packs.notPacks` carries it, so "none loaded" always says where it looked.

### Docs: the refusals a call earns, and the test that keeps them honest

- `docs/cli.md` now lists every refusal code the CLI can emit, with its exit code and the case that earns it - sixteen of them, including `unknown-command` (an unknown verb was documented as `usage`), `pack-empty` (a pack whose entry arms no check, not an empty `--packs` directory) and `graph-out-overwrites` (which fires only when the draft *differs* from the file on disk; the same draft twice is an idempotent write). Each row was earned by running the binary, not by reading it.
- A CLI check reads `bin/cli.mjs` and `docs/cli.md` and compares the two sets: an emitted code with no row, or a row for a code the CLI cannot emit, fails the battery. It caught all three wrong rows above on its first run.

### Fixed: an extension module that arms nothing no longer reads as a green run

- `--rules <module>` with a misspelled export (`export const rule = []`, a default-only shape) armed zero rules and the run continued at exit `0` with a normal verdict. The host read that verdict as "my rules ran". The contract is one export, so a module without it is now `rules-invalid` and the refusal says what the module does export.
- A module that exports an empty list is a different answer: the run happens, and the header prints `rules: none from <module> (the module exports an empty list)`. `--json` carries `rules: { module, count }`. Same law as `packs: none loaded` - a run that armed nothing of yours says so.
- A host reader that throws inside `walk()` or `parse()` was reported as `internal-error`, which tells a reader to file a bug against this tool. It is now `reader-invalid`, with the phase and the path in the detail. The built-in reader keeps `internal-error`, because there the tool really is the suspect.
- `docs/packs.md` said a host rule inventing a code is refused as `unknown-rule`. The CLI refuses the module as `rules-invalid`, before any verdict; `unknown-rule` is the finding a *baseline* earns when it names a code the vocabulary does not carry.

### Fixed: the site battery never ran the shipped audit

- The battery's web leg was `npm run site:build` (`npm run build --prefix web`), the prerender alone. The verb that also audits the baked tree - `coreforge build`, whose SHIPPED leg runs poststruct over `web/dist` with the voice pack armed and `--max-warnings 0` - was never run in CI. It refused this tree: 19 warnings, two app blurbs and one line of home-page copy. A green battery over a tree the shipped audit refuses is the same silent pass this release is about.
- The battery now runs `npm run build` (`coreforge build`): the prerender plus the head and shipped audits. The copy is fixed too, so the leg passes: `one index.html per route` is `one HTML page per route`, the poststruct and audithole blurbs drop `actually`, and the home page says `conformance suite`, not `harness`.

### Fixed: `--packs <root>` threw a stack trace over a grouping directory

- Both hosts keep `packs/<group>/<pack>/pack.json`, and the loader read every child of a packs root as a pack, so `--packs packs` threw `no parseable pack.json` from a top-level `await`: an uncaught Node stack trace on stderr and **exit 1**, which is the code for "violations found". A usage problem was reported as a verdict over the tree, and the documented root layout could not be used at all.
- A child of a packs root with no `pack.json` is now a grouping directory: it is collected as `notPacks` and named, never read as a broken pack. A directory the host named explicitly still has to be a pack. Any error out of the pack loader is a `packs-invalid` refusal (exit 2), never a stack trace.
- A `--packs` that arms nothing is no longer a silent green: the run prints `packs: none loaded - no pack.json in <dir>` (or `no pack.json found`), and `--json` carries `packs.notPacks`. The no-packs verdict keeps its old shape.

### Fixed: an explicit `--out` replaced the declaration with a draft

- `graph`'s DEFAULT path already refused to clobber an existing `relations.json`, but an explicit `--out` always wrote. `tresridge graph data --out data/relations.json` therefore replaced the law with a draft: no `kind`, no `required`, none of the decisions a human made, exit 0, "draft written".
- A draft is a proposal. An explicit `--out` now refuses (`graph-out-overwrites`, exit 2) when the target exists and differs from the draft, with hints to write elsewhere, `--against` the file, or `--force`. Writing the same draft twice stays a no-op write, and `--out` to a fresh path still writes.

### Fixed: a dangling symlink record was an `internal-error`, not a finding

- The walk hands over every non-directory wearing the record suffix, and the source-size preflight `stat`'d each one. A link whose target is gone threw `reader.walk() named X, which does not exist` - the guard meant for a *host reader* that invents paths - so the run refused with `internal-error` (exit 2). A broken link in a data tree is not a tresridge bug, and `internal-error` told the host to file one.
- `stat`-invisible but `lstat`-visible is now read as what it is: the tree names a record there, so it is judged `unparseable-record` (exit 1) like any other record the reader cannot parse. A path that neither `stat` nor `lstat` sees is still a reader contract miss.

### Fixed: six conformance cases described a verdict the binary never prints

- `conformance/cases/*/expected.json` is generated from the same definitions as the flat battery, and the generator recorded the **library's** verdict. The library returns a declaration defect as a `violations[]` row and a root refusal as a finding; the CLI - which is the reference host the cases exist for - reports a declaration defect as exit 1 with `declarationErrors`, and a root refusal as exit 2 with the code on `error`. Six of thirty-four cases therefore described a shape no host could reproduce: `duplicate-edge`, `unknown-rule` (three cases), `empty-tree`, and `not-a-tree-root`.
- `expected.json` gains two optional keys: `declaration` (the codes a defect in `relations.json` carries) and `exit` (when the run refuses to lint at all). A case that omits them asserts they are empty, so drift in either direction fails. The generator emits the CLI's presentation, and `conformance/README.md` documents the format.

### Added: the conformance cases run as a gate

- `npm run test:conformance` runs all thirty-four cases the way a host would - the real binary, `--json`, the exit code - and fails on any disagreement. It is step 9 of `npm test`. Until now the README claimed the reference implementation ran them and nothing did, which is how six cases drifted unnoticed.

### Fixed: an unknown flag was ignored

- `lint tree --decll x` ran clean against the **default** declaration: a verdict over a file nobody asked about, from a command with a typo in it. A flag with no value fell back to the default the same way. Both are usage errors now (`usage`, `flag-value-missing`, exit 2), no verdict about the tree is printed, and the hint lists the flags the verb takes. `lint --help` answered `tree-not-found` because the flag was read as the tree; it prints the usage and exits 0.

### Fixed: a module that throws on import escaped as a stack trace

- A `--rules` or `--reader` module that throws while loading is outside the run's `try`, so the error surfaced as a Node stack trace under exit 1 - neither the refusal code nor the exit SPEC section 8 names. Both are `rules-invalid` / `reader-invalid` at exit 2 now, with the module's own message.

### Fixed: `--packs` armed and skipped packs were never named

- The loader returns what it loaded and what it skipped; nothing printed either, so `--packs` over a packs root was a silent green even when it armed no rule. The report names them (`packs: godot-shapes@1.0.0 (1 check)`), and `--json` carries `packs: { loaded, skipped }` when `--packs` was given, leaving the no-packs verdict shape untouched.

## [1.3.0] - 2026-12-21

The reader cut, plus the shell that ships it. No grammar moved and no `schemaVersion` bump: a declaration written against SPEC v1 is read here without a change, and the refusal codes keep their meaning. What is new is the seam a host stops writing by hand, and the shell the docs and the lane are rendered from.

### Fixed: a warning with no field printed `.undefined -> ""`

- The `WARN` row rendered `${record} .${field} -> "${target}"` unconditionally. A finding reported at tree scope - every pack rule, and the `required: false` downgrade - carries no field and no target, so it printed `.undefined -> ""` and dropped the one thing it had: its `detail`. The row falls back to the detail now, the shape the `FAIL` row already used. Two CLI cases arm it: a tree-scope warning prints its detail, and the output carries no `undefined`.

### Changed: the shell is coreforge 1.10.2 (was 1.7.0), and the publish lane is declared

- `coreforge update` took 1.7.0 -> 1.10.2 in one cut. The docs layout, the landing components, the theme boot, and the apps menu are the current shell; `docs/connectors.md`, `docs/packages.md`, and `docs/release-lanes.md` arrive with it and are listed in the nav rather than left orphaned (the docs-links gate refuses an unlisted page).
- `site.config.js` declares `release: { publishers: ['npm'], refuseZero: false }` and `docs.enabled: true`. The publish lane had been rendered before the key existed, so the update removed it as undeclared; `coreforge publish declare` re-rendered it from the config, and `RELEASE LANE: PASS` now reads the declaration rather than assuming it.
- Two files the update reports as conflicts are merged by hand, and both keep a site edit: `web/src/styles.css` keeps the `.hero-lockup` cap and the `.card h3 a` rules this site added, and `site.config.js` keeps this tree's identity (nav, apps, docs block) while taking the shell's new keys.

### Added: the JSON reader ships, so a host stops writing the same module

- `--reader json` lints a tree of `.json` records with no module of the host's own. A record is an object, its `id` string is the declared id and faces the same filename law as `.tres`, and every value is handed on as raw source text, quotes included, so the id scanner sees quoted ids. `node_modules` and dot-directories are skipped. The reader is also importable as `tresridge/readers/json`.
- `src/json-reader.mjs` (`walkJson`, `parseJson`, `jsonReader`) with declarations beside it, so the types battery covers the new subpath like every other.
- Seven cases in `test/reader.mjs` run the shipped reader through the real CLI: the dangling ref it must find (and the edge count that proves it is not the silent pass), parity with a hand-written reader over the same tree, a declared id that disagrees with the stem, a malformed record, and a `node_modules` tree that must not be read as records.

### Added: two pages the docs were missing, and a landing that answers the next question

- `docs/recipes/` - CI in three shapes (GitHub Actions, GitLab, Make), the four refusals a new host meets first and what each one is asking for, a baseline that expires, and the order to adopt a tree that is not `.tres`.
- `docs/family/` - what membership costs: the roster entry in railyard (order 25, role `arm`), packstruct v1 as both host and producer, the coreforge shell, the synmergia reference deployment, and what tresridge deliberately does not take from the family.
- The landing gains three sections and a docs map: refusals with a baseline clock, extend-without-forking (rule module, pack, `lint-packs`), and conformance in any language (10/10 v1 cases, 9/10 with claims, the declined env-claims echo named). Its closing section links the six docs pages a reader needs next.
- `docs/index.md` loses the starter's "Highlighting works out of the box" block - a code-sample section that shipped on a published site - and gains the three commands in order.

### Fixed: the docs pages described a contract the code does not have

- `docs/start.md` and `docs/cli.md` showed a `--reader` module whose `walk` returned `[{ family, file, fields }]` and whose `parse` returned a field map. The real seam is `walk(root) -> absolute paths` and `parse(file) -> { id, idDeclared, scriptClass, fields, nested }`, with values as **raw source text including quotes**. A reader written from the old snippet parses, finds no quoted values, and reports 0 edges and a clean lint - the silent pass the project exists to refuse.
- `docs/packs.md` matched a rule against `r.fields.get('name')` as if it were a source line; the field map holds the value (`'""'`), so the example could never fire. It now shows the real `ctx` (`tree`, `decl`, `declFamily`, `vocabulary`, `knownFamilies`) and the finding shape.
- `docs/cli.md` said the tool ships four verbs and that `npx` needs a checkout until publication. It ships five (`lint`, `graph`, `doctor`, `rules`, `lint-packs`), the package is on the registry, and `lint-packs`, `--reader`, `--packs`, `--all`, and `--json`-on-failure are documented.
- `docs/what.md` cites the 57-of-73 figure's receipt: a dated snapshot in `labs/reference-deployment.md`, not a number this repo gates.

### Changed: the root docs match the roster and the release lane

- `README.md` said tresridge "is **not a member of the family roster**" and had "no `members/tresridge.json`". It has been a member since family pack 1.6.0 - the entry is `packs/public/family/members/tresridge.json` in railyard, order 25, role `arm`. The section now says so, links the roster, govstruct's grammar, packstruct, coreforge, synmergia, and Creadev.org, and the milestone line stops calling M3 "designed" and M4 "shipped in this branch".
- `AGENTS.md` moves the roster to railyard (govstruct owns the grammar), states that 1.2.0 went out on the governed lane, and adds the docs-surface conventions: the nav is the sidebar, two tables are generated (`docs:write` / `docs:check`), a number that cannot be re-run belongs in `labs/` with its date, and in-page links carry the `/tresridge/` baseurl.
- `DEPLOY.md` moves the roster entry from govstruct to railyard, marks the 0.x manual lane as history with the governed tag lane as the live path, and documents the two deploy lanes (Cloudflare Pages for the landing, GitHub Pages for the docs).
- `CONTRIBUTING.md` says staging is where work lands (promote to main), documents the generated blocks, and corrects "tresridge has no pack surface" - it ships `packs/public/godot-shapes/`, so the pack semver rule applies to that pack.

### Added: the docs site is finished

- Eight pages under `docs/`: `what/`, `why/`, `start/`, `spec/`, `refusals/`, `packs/`, `status/`, `about/`. The sidebar groups are Getting Started, Reference, and Project, and `docs/index.md` closes with a page map instead of the starter's "how to edit nav.yml" stub.
- `docs/refusals.md` publishes the vocabulary as a table generated from `spec/refusals.json` between markers. `scripts/check-docs.mjs` grew a second generated block and refuses drift, so the docs copy cannot go stale the way a hand-kept table would.
- `docs/assets/site.css` gains the `.crosslinks` footer rule the family's pages use, and the README carries the docs map beside the site links.

### Fixed: the landing lockup rendered at its intrinsic width

- `.hero-lockup` had no CSS rule at all, so the 1540px brand art filled the column and pushed the headline off a phone screen. It is now capped at 26rem with its aspect ratio kept.

### Changed: the shell is coreforge 1.7.0, and its CLI reference moved to `shell-cli/`

- `coreforge update` took 1.6.0 -> 1.7.0. The shell's CLI reference no longer claims `cli/` - that path is this tree's own page - so it ships at `docs/shell-cli.md` (`shell-cli/`), and `docs/cli.md` links to it.
- `docs/theme.md` took the shell's new wording cleanly; this tree had no local edit on it.
- Receipts: `npm run check` green - battery, docs, `coreforge check` 27 gates, `sync:check`.

### Changed (2026-12-14)

- **The shell is coreforge 1.5.1 (was 1.1.6).** `coreforge update` took the four minor cuts at once: the docs layout and landing components are the current shell, the theme pack is a resolved pack rather than scheme blocks inline in `styles.css`, `docs/assets/site.css` is the site's own stylesheet seam, and `docs/shell-cli.md` carries the shell's CLI reference while `docs/cli.md` stays tresridge's own. The census went `forked (399 lines)` to `template`, `doctor` is 26 gates with 0 fails, and the build prerenders 3/3 pages.

  Three files the update cannot seed were authored by hand, because the shell's 1.5 entry points import them and `pages/` is site-owned: `web/src/pages/routes.jsx` (the route table the shell now renders instead of a built-in list), `pages/layout.jsx` (empty slots), `pages/shell.jsx` (empty ShellBefore/ShellAfter), `pages/nav.js` (empty extras), plus `pages/seo.js` and `web/src/pages.css`. An adopter on 1.1.x that only runs `update` gets a build that fails on those imports - that gap is filed on coreforge.

  `web/public/_headers` is unchanged and still site-owned. The `site.config.js` gained the keys 1.2-1.5 expect (`robots`, `profile`, `mount`, `layout`, `theme.pack`, `build`, `performance`) at their documented defaults.
### Changed (2026-12-02)

- **Agent time is a house rule.** `AGENTS.md` carries the maintainer policy near the top: stop when done, stop when stuck, spend budget on understanding, leave the trail. It is prose policy, not a battery check (railyard#125).

## [1.2.0] - 2026-11-29

A hardening cut, accumulating eighteen fixes since 1.1.0. The ones that matter were
SILENT: a `virtual` edge that judged nothing, an unquoted `id` that was never read, a
`graph` that wrote no declaration, and a `--json` contract that only held on the happy
path. Each reported success while doing less than it claimed, which is the failure class
this tool exists to refuse.

Two of them can turn a tree that lints clean today into one with findings, so this is a
minor cut rather than a patch. Nothing in the grammar moved: no new edge kind, no
`schemaVersion` bump, and a declaration that is already correct stays correct.

### Migration note

Four changes are consumer-visible. Each was measured by running the published `1.1.0`
and this build over the same tree, not inferred from the diff.

**1. An unquoted `id` is now read.** A Godot `@export var id: int` writes `id = 42`; the
reader's regex required quotes, so the line was skipped and the record was keyed by its
filename stem. That let a record pass while the author's own id matched nothing.

- old shape: `id = 42` in `41.tres` -> 0 findings
- new shape: the id is `"42"`, and the ordinary filename law applies ->
  `filename-id-mismatch zones/41.tres declared id "42" under prefix "" expects filename stem "42", found "41"`
- do this: quote the id (`id = "42"`), or name the file after the id. A record whose
  filename already matches its id (`42.tres` carrying `id = 42`) is unaffected.

**2. A `virtual` edge that maps no stem is a declaration defect.** `stemsResolve` treated
an unmapped stem as "nothing to check", so a missing or typo'd `virtualFamilies` satisfied
every capture and the edge judged nothing while reporting a clean pass.

- old shape: `{"kind":"virtual","pattern":"<zone>"}` with no `virtualFamilies` -> exit 0,
  0 findings, no edge checked
- new shape: `DECL unknown-rule virtual edge pattern "<zone>" maps no <stem> in
  virtualFamilies (<zone>), so every capture is unchecked - declare at least one stem`,
  exit 1
- do this: declare `virtualFamilies` mapping at least one `<stem>` to a family. Not every
  stem needs a mapping: a pattern may carry a runtime vocabulary (`book_<skill>_<tier>`)
  that no record holds and no tree can check.

**3. `graph` writes a declaration by default.** The spec says `graph` writes one and the
declaration is the verb's product; it wrote nothing without `--out`.

- old shape: `graph <tree>` -> exit 0, no file
- new shape: writes `<tree>/relations.json`, and refuses to overwrite one that already
  exists, because that file may be hand-edited and holds human decisions inference cannot
  reproduce. `--json` and `--against` never write.
- do this: pass `--json` if you wanted a read-only query. A `graph --against` CI step
  behaves exactly as before.

**4. A `--rules` module naming an unknown code is a usage error.** SPEC section 8 lists it
under exit 2, beside a module that fails to load. It was reported as a finding.

- old shape: exit 1, with an `unknown-rule` finding and a verdict over the corpus
- new shape: exit 2, `rules-invalid`, and no verdict - the host's contract is wrong, so
  the run never judges a tree
- do this: declare the code in the pack vocabulary, or drop it. A gate that branches on
  exit 1 versus 2 sees the difference; one that only tests non-zero does not.

### Added

- **`--json` reports failure as data.** A failing run left stdout empty, so a host doing
  `JSON.parse(stdout)` got a parse error where the spec promises a refusal code. Every
  failure now emits `{ ok: false, exit, error: { code, detail, hints } }`. This is new
  surface a host may rely on; `violations` still means findings about records, and a
  declaration that parses but does not validate carries `declarationErrors` at exit 1
  instead of a fake violation row.

### Fixed
- **A hardening check that stopped running still printed "honest".** The suite counts what it ran and prints the number, and nothing compared that number to anything: disabling one case left `39 hardening check(s) honest.` and exit 0, which is the silent-pass class this file exists to catch (probed: `if (false)` around one `check(`, rc 0). A call-site scan cannot fix it - the diff that stops a check from running also removes its call site from the scan - so the harness carries a `MIN_CHECKS` floor and refuses both directions: fewer checks ran than the suite carries, or the suite grew without the floor following.
- **A pack vocabulary that would not parse went unjudged.** The packs scan in `scripts/check-vocabulary.mjs` loaded each `refusals.json` inside `try { packVocabs.push(...) } catch { /* a pack without a vocabulary declares nothing */ }`, so a pack whose file was there and malformed was treated exactly like a pack that ships none: its codes were never checked against the SPEC headings, and with any second pack present the count floor was satisfied and the gate printed `vocabulary consistent`. Probed by planting `packs/public/probe-pack/refusals.json` as `{ "codes": [ ` - exit 0, 15 codes judged. The scan now reads directories only (`packs/public/.gitkeep` is not a pack, and no longer a spurious `ENOTDIR` problem), names a vocabulary it cannot read, and refuses one it cannot parse by file and message; `test/hardening.mjs` copies the real tree, plants that pack, and requires exit 1 naming the file.

- **`--json` no longer loses its tail on a pipe.** `process.exit()` does not wait for a
  pipe, and a pipe is how a host reads this tool: a verdict over ~146KB arrived cut off
  mid-string, so the caller's `JSON.parse` failed on a payload the lint had produced in
  full. Every exit now drains stdout first. Reproduced with 900 findings (434KB) through
  `spawnSync`, which is exactly the path `tools/lint-graph.mjs` in the field guide takes.
- **A reader's `parse()` that throws is a refusal, not a crash with no file in it.** The
  thrown message (`Expected double-quoted property name in JSON at position 23`) named no
  file, so a malformed record in a 198-record tree reported a JSON position and nothing to
  open. It is now an `unparseable-record` finding against that path, carrying the reader's
  reason; a reader that fails on **every** record is refused once, by name, because that is
  the reader and not the tree.
- **The `--reader` contract is checked at the seam.** `fields` as a plain object used to
  fail inside a rule (`r.fields.keys is not a function`); a `walk` returning relative paths
  used to fail on `stat` with `ENOENT` against a path that was never a path; a `walk` naming
  a missing file failed the same way. Each is now a usage refusal that names the file, what
  the reader returned, and what the contract asks for. A `walk` that throws is reported as
  `reader.walk(<root>) failed: ...`, so the phase is not a guess.
- **An edge field path deeper than one dict level is refused instead of misread.**
  `edges[].meta.to` fell through to the outer field and judged every quoted string inside
  `edges`, producing a wall of findings about a field nobody declared. `unknown-rule` now
  names the row once, and `edgeValues` returns nothing for a path it cannot read.
- **A value carrying a quote is one value.** The id reader was a regex that stopped at the
  backslash, so `He said "no"` arrived as fragments: the finding showed a truncated target,
  and a reference that resolves could be read as dangling. It is a scanner now, and only an
  escaped quote is unwrapped - every other backslash stays in the value, because a `.tres`
  string may carry one literally.
- **`graph --against` called a working declaration drift.** The diff compared the
  declaration to what inference could see, and a host whose references are named
  `to`/`related` has fields no naming rule resolves - so inference saw none of them and
  every declared row read as removed. Measured on the field guide: `0 added, 23 removed,
  0 changed` and exit 1, on a declaration that is correct. A row is now `removed` only
  when the FIELD is gone from the tree; a row inference cannot see but that is still there
  is reported as `invisible` (`--json` carries it) and is not drift. The evidence check
  also demanded the declared target set be a SUBSET of the evidence, so a declaration
  broader than today's data (`to` may point at any family, three are used so far) was
  drift too; the evidence must now be COVERED by the declaration, which still catches a
  row that misses where the values live.
- **A declaration that is not JSON names itself.** `JSON.parse` reports a position and
  nothing else, so `lint` and `doctor` failed with `Expected double-quoted property name
  in JSON at position 22` on the one file every command needs, with no path to open. The
  read is now wrapped once, for `lint`, `doctor`, `graph` and `graph --against`.
- **The root guard reads the reader's suffix, not its label.** `reader.name` is a label and
  may be prose (`json records`); the "root is one level too low" check compared family keys
  against it, so for such a reader the guard never fired and a family directory read as a
  plausible tree. `readTree` now carries a normalized `suffix` from `ext` (falling back to a
  dot-free `name`), and the guard, the stem and the `empty-tree` message all read it.

- **A non-`.tres` reader no longer has its records refused by a hardcoded `.tres`.** The
  `--reader` seam replaced the walker and the parser, but three format assumptions survived
  it. `filename-id-mismatch` compared a declared id to a stem stripped of `.tres`, so a host
  whose records are `npc_smith.json` was told its id `npc_smith` disagreed with a filename
  stem of `npc_smith.json` - every record refused, in every family, on every run. That is the
  transport the seam exists for, refused by the seam, and it is why a JSON host had to report
  `idDeclared: false` to get a verdict at all. The stem is now measured in the reader's suffix
  (`.json` and `json` both read as the same suffix; a suffix that does not match the file falls
  back to the last extension). `tresridge graph` inferred a family's `idPrefix` from the same
  hardcoded stem, so a JSON host's inferred prefix ended in `.json`; it reads the reader's
  suffix too. The `empty-tree` rule's detail also names the reader's suffix, which the 1.1.0
  note above claimed for `readTree`'s own message but not for the rule's.
- **`tresridge graph` refuses a malformed declaration instead of leaking a `TypeError`.** The
  declaration is read raw on this path (it may be the draft target rather than a lint input),
  and the residue filter dereferenced `known.edges` without checking it. A hand-edited
  declaration whose `edges` was an object therefore printed
  `(known.edges || []).map is not a function` — a JS internal naming nothing the user could act
  on. `lint` and `doctor` already refused the same input through `validateDeclaration`; `graph`
  now calls it too, and reports the same `DECL declaration edges MUST be an array` with exit 1.
  No change to any well-formed declaration's verdict.

- **An unquoted `id = 42` is a declared id, not a missing one.** A Godot
  `@export var id: int` writes the id without quotes; the reader's regex required them, so
  the line was skipped and the record was keyed by its filename stem. The tree then passed
  clean with the author's id matching nothing, while the `--reader` seam refused the same
  bytes as a non-string id. The declared id now faces the ordinary law: `filename-id-mismatch`
  when it disagrees with the filename, and silence when `42.tres` carries `id = 42`.
- **A `virtual` edge that maps no stem checks nothing, and is now a declaration defect.**
  `stemsResolve` returns true for an unmapped stem ("no family mapping declared: nothing to
  check"), so an absent or typo'd `virtualFamilies` satisfied every capture and the edge
  judged NOTHING while reporting a clean pass. The rule requires at least one `<stem>` mapped
  to a family - not every stem, because a pattern may carry a runtime vocabulary
  (`book_<skill>_<tier>`) that no record carries and no tree can check. The committed
  conformance fixture had exactly this hole and now declares `virtualFamilies: { npc: npcs }`.
- **A long reference chain is judged iteratively.** The cycle rule walked depth-first
  recursively, so a chain longer than the stack crashed with `Maximum call stack size
  exceeded` under exit 2, naming neither the tree nor the field. It is also quadratic: a node
  was re-visited once per path that reached it. An explicit stack with a per-field memo
  settles each `(node, field)` once - 10k records went from 75s (crash at ~4k) to 371ms, and
  20k to 655ms, still reporting exactly one cycle.
- **`--json` reports failure as data on every exit path.** A failing run printed its message
  to stderr and left stdout EMPTY, so a host doing `JSON.parse(stdout)` got a parse error
  where the spec promises a refusal code - only success paths were machine-readable. Every
  failure now emits `{ ok: false, exit, error: { code, detail, hints } }`, carrying the
  refusal code when there is one and a usage code otherwise. A declaration that parses but
  does not validate adds `declarationErrors` and exits 1, without dressing a shape defect as
  a `violations[]` row.
- **`exit()` halts instead of returning.** It defers `process.exit` while stdout drains -
  which is what keeps a large verdict whole - and then returned, so every caller fell through
  into the next command's block. A 289KB `lint --json` verdict was followed by a second JSON
  document, `unknown command: lint`. It was invisible below the 64KB pipe buffer, where
  `exit` took the synchronous path and really did stop. The reader test now parses the whole
  of stdout, so a trailing document fails instead of being skipped.
- **`graph` writes a declaration by default.** Without `--out` it wrote nothing, though the
  spec says "`graph` writes one" and the declaration is the verb's product. It writes
  `<tree>/relations.json`, never overwrites an existing one (that file may be hand-edited),
  and `--json` never writes at all: a machine read is a query.
- **`lint-packs` resolves its default against the package, not the CWD.** The packs ship at
  `node_modules/tresridge/packs/public`, but the default resolved against the working
  directory, so the verb worked only from this repo's root and failed from a consumer's
  project with "packs dir not found". An explicit argument still resolves against the CWD.
- **A host rule naming an unknown code is a usage error.** SPEC section 8 lists it under
  exit 2; the CLI reported a `unknown-rule` finding and exited 1 - a verdict about a corpus
  it had not judged, over a defect in the host's own contract. It now refuses before the tree
  is read. Pack checks keep the finding form, because a pack declares its vocabulary.

## [1.1.0] - 2026-11-27

Two additive features: the grammar stops being tied to `.tres` on disk, and the API
stops being `any` in TypeScript. Neither changes an existing tree's verdict, so this
is a minor cut.

### Added

- **`--reader <module>`: lint a tree whose records are not `.tres`.** The grammar was
  always format-independent, but the walker and the parser were not, so a host with
  records in another format had to convert its tree first and then lint a copy that
  could drift from the real records. A reader module supplies `{ walk(root), parse(file) }`
  and replaces exactly that pair; families, ids, edges, and every rule are unchanged, so
  a dangling reference in a JSON tree is the same refusal as one in a `.tres` tree. The
  module is validated on load, so a reader missing `walk` or `parse` is a usage error
  (exit 2) naming the flag, never a tree that silently reads as `empty-tree`. The
  `empty-tree` and `not-a-tree-root` details now name the reader's suffix instead of
  hardcoding `.tres`.

- **Type declarations for every published subpath.** The package shipped no types, so a
  TypeScript host imported the API as `any`. `src/*.d.mts` now describe the root, `graph`,
  `rules`, and `tres` subpaths, `package.json` carries a `types` entry, and each subpath
  export became a `{ types, default }` condition so a resolver finds the declaration.
  The declarations are gated by `npm run test:types`, which compares them to the real
  runtime exports in both directions: an export without a type fails, and so does a
  declared value the module no longer exports. Names only - a wrong parameter type still
  passes, so this is a floor rather than a proof.

- **The npm package link, on the docs surface, gated.** tresridge is published
  (`npm view tresridge` resolves 1.0.0), but the docs header advertised only GitHub:
  a reader who arrived from search had no path to `npm install`. The header now carries
  an npm button beside the GitHub one. The URL is built from `{{ site.title }}` - the
  docs title, itself generated from `site.config.js` - not a brand literal, because the
  brand census refuses a hardcoded name in a structural surface and a literal a rebrand
  would have to rename by hand is the drift the gate exists to catch. `test/npm-parity.mjs`
  is the teeth: it proves the web nav, the docs header, and the docs-title equality that
  makes the templated URL correct, and it bites (a stale package name, a dropped surface,
  and a divergent docs title each red it). Wired into the battery as `[7/7]`.

  Note the limit this records: tresridge consumes PUBLISHED coreforge (1.0.0), which does
  not fan `npm_url` into `docs/_config.yml` the way the local parity branch does. The
  templated `site.title` form is the published-consumer answer until a coreforge release
  carries the fan-out.

## [1.0.0] - 2026-11-27

The first governed cut. The grammar is frozen (SPEC v1), the release lane moves to
OIDC with provenance attestation, and the cycle rule stops depending on the order of
an array.

### Fixed

- **The `cycle` rule follows a chain, not one hop.** It read only the first value of a
  multi-valued field and the first matching family of a union target, so a cycle reached
  through any other value was invisible. It now walks the reference chain to a fixed
  point and reports the loop, which is what SPEC §7 always described. A cycle that spans
  families, or whose ids collide across families, now has a conformance case each
  (`cycle-across-families`, `cycle-same-id-across-families`).

- **A cycle through any value of a multi-valued `ref` is found, not only the first.**
  `cycle` read `idsIn(...)[0]` while `dangling-ref` in the same module judged every
  value, so `zone_id = ["zn_a", "zn_x"]` reported a loop and `["zn_x", "zn_a"]` - the
  same loop - reported 0 violations. Order alone decided the verdict. The walk now
  branches over every id. Latent on the reference deployment (0 multi-valued `ref`
  fields across 1097 records), and the verdict there is unchanged: 0 violations over
  2215 edges.

- **`graph --against` answers a `probable` field against the declaration.** The residue
  list is the on-ramp: it names fields inference could not resolve so a human can declare
  them. Once declared, the row was still counted as a removal, so the list could never
  shrink and no honest declaration satisfied the drift gate - a tree with 25 declared
  probable fields reported 26 phantom removals. A declared probable field is now the
  answer to the row, not drift. The filter applies to reporting only: the diff still sees
  the row, so the exemption is computed from evidence rather than assumed.

- **A nested container is not probable residue.** A key whose value is itself an array or
  dict holds structure, not candidate ids, so its quoted keys are no longer read as
  unresolved references. `hordes.waves.spawns` invented a row whose real reference sits
  one level deeper than this standard reads, and the row could not be answered.

## [0.9.0] - 2026-11-26

The first registry cut, published to npm. `npx tresridge` resolves from any machine, and the
package page is [npmjs.com/package/tresridge](https://www.npmjs.com/package/tresridge).

### The silent-pass class: unreadable bytes and duplicate identities

Two refusals close the last ways a broken tree could lint clean. Both were found
by adversarial vetting of the shipped 0.9.0, and both now have a battery row that
observes the refusal from a real run.

- **`unparseable-record`** (section 3). A file that cannot be read as a record is
  refused instead of being read as an empty one. Three named causes: unresolved
  merge-conflict markers, binary content, and a body with neither a `[resource]`
  section nor a field line. Before this, the parser's `[resource]` fallback -
  which synthetic fixtures need - turned garbage into a fieldless record, and a
  conflict-marked file resolved to whichever side of the merge it walked last.
  Both linted clean and exited 0.
- **`duplicate-record-id`** (section 3). Two records in one family declaring the
  same id are one identity with two bodies, so the tree is refused rather than
  letting the loader pick one and strand the other. Nested directories made this
  reachable with legal filenames.

Both are skipped, not guessed, by the other rules: an unparseable record
contributes no id, no schema, no edges, and no dangling targets, so it produces
exactly one finding instead of a cascade. A family whose only record is
unparseable is still a family - families come from directories now, not from the
id pool - so the refusal blames the file rather than the declaration.

**The id-less exemption is now real.** SPEC section 2 said the four id-less
`roots/*/environment.tres` records were "fixed by path-keying", but `record.key`
was never read: every lookup keyed on the id, so two id-less records sharing a
stem silently collapsed and one was invisible to the cycle rule. Keys are now the
id for a declared record and the path for an id-less one, with a separate id index
for edge resolution. `idless-path-keyed` in the battery holds the exemption in
place.

Also: `test/cli.mjs` asserted a literal `13 refusal codes`, which failed on the
15th. It now derives the count from `spec/refusals.json` - the drift this repo's
own gates exist to refuse, caught in the gate itself. README and docs no longer
advertise `npx tresridge` as the working path before the cut landed; the checkout
form (`node bin/cli.mjs`) was primary until publish, and the npx form is now the
front door.

### A tree too big for the heap is refused, not crashed

  The record-count ceiling was calibrated on synthetic 2.4KB records and got real
  trees wrong: synmergia records cost 3.5-4.0KB each, so the old 1.5M ceiling
  admitted trees that then died. A 1.35M-record tree ran 321s and ended in
  **SIGABRT (exit 134)** - an exit code this tool's 0/1/2 contract cannot express,
  from a death no test could catch because it is a crash, not a finding.

  The guard is now a heap estimate made **before** parsing:

  - `heap ~= 900 bytes x records + 3.3 x source bytes`, fitted by least squares to
    three measured corpora (200k of the smallest plausible records at 46B, 200k of
    large ones at 7.6KB, 743k typical). Fit error -4.6% / -0.0% / +0.1%, and 5.9%
    on a corpus held out of the fit.
  - A tree predicted above **95%** of the heap limit is refused with exit 2, naming
    the record count, source size, estimate and limit. The 1.35M tree now refuses
    in 8.9s instead of dying after 321s.
  - Predicting up front is what makes the refusal cheap. A sampling guard only
    notices once V8 is already in mark-compact thrashing; the earlier version took
    357s to reach the same verdict.
  - 95% is measured, not cautious: shrinking the heap under a fixed 743k-record
    tree, it completes at 88%, 92% and 95% of the limit and aborts only at 96-99%.
    A threshold well below the cliff would refuse trees that run fine.
  - Both coefficients are pinned by test - 10% drift in either fails the suite -
    and `TRES_MAX_RECORDS` remains available as an explicit count cap.

### The pack surface replaces profiles

`profiles/` is gone. A pack is a directory with a `pack.json` manifest, an entry
module, and its own refusals, so it can declare what it requires and carry a
vocabulary of its own - which the profile never could.

- `packs/public/godot-shapes/` is the reference shape, and it ships in the
  tarball: `--packs node_modules/tresridge/packs/public` is the whole install.
- `packs/pack-ledger.json` records the pack ids.
- `scripts/run-packs.mjs` runs the conformance battery: 10/10 cases honored,
  9/10 under `--claims` (see the README on the env-claims echo).
- SPEC section 12 now reads "the host and pack surface"; section 7's table is
  regenerated from `spec/refusals.json`.

Breaking for anyone who pinned `profiles/godot/`: the path moves to
`packs/public/godot-shapes/`. The pack also gains one rule the profile never
had - `godot/id-required-when-prefixed`, a violation when a family declares an
`idPrefix` and a record carries no explicit `id` line - so a tree that passed
under the profile can fail under the pack. That is the intended direction: the
pack is where a host's law gets teeth.

The cut below landed after 0.1.0 and before the package reached npm: the enforcement layer
that makes the spec checkable, the site rig, the measured-numbers discipline, and the
silent-pass class of fixes. 0.9.0 is the last of the manual lane - a human ran `npm publish`
for this one, and the tag-driven OIDC ladder takes over at 1.0.0, which is why this tarball
carries no provenance attestation.

### The ship lane: the first publish is scripted, not typed

The first push of a new package name cannot use OIDC - Trusted Publishing is
configured per existing package - so the first cut is a human with a token.
`scripts/ship-from-download.cjs` stages a downloaded zip tree (no `.git`, no
`node_modules`, a FUSE download folder that refuses symlinks), installs, publishes
with a token held only in the child env, and unlinks the staged `.npmrc` in a
`finally`. Refusals are named and exit 2; it never deletes on its own. `npm run
ship`, with `--dry-run` first. 21 behavior tests, wired into `npm run check`.

### `--version` answers, so the release ladder can pass

`verify-release` installs the published tarball and asserts `tresridge --version`
answers the packaged version. The CLI had no such handler: it printed the usage
block and exited **2**, so the ladder could never pass on a real cut - a defect
only a publish would have found. `--version` / `-v` now print the version read
from `package.json` (never a restated literal, which is a second source that
drifts) and exit 0. Three CLI checks fail if the handler is reverted.

### The silent-pass class: a wrong root is now a refusal

Seven defects shared one shape: the tool completed successfully while measuring the
wrong thing. Each is now a named refusal or a gate, and each has a test that fails
when the fix is reverted.

- **`not-a-tree-root`** (new refusal, exit 2). A root above the tree root collapsed
  every record into one family, so no edge could resolve: `graph` inferred **0 edges**
  and exited **0**, which reads as a clean tree. A root pointed at one family
  directory made every record its own family. Both now refuse and name a directory
  that does read as a root. The detection is deliberately narrow - one family spanning
  several directories **and** several schemas for "too high", family keys ending in
  `.tres` for "too low" - so a legal tree (including a mixed family) never trips it.
- **`empty-tree`** (new refusal, exit 2). A clean verdict over zero records is vacuous,
  and vacuous is the shape a silent failure takes.
- **Declaration discovery.** `--decl` defaulted to `./relations.json`, so `doctor` run
  against a tree from another directory reported "relations.json not found" even when
  the tree had one. The default is now `<tree>/relations.json`, then `./relations.json`:
  the declaration is the tree's own artifact, and a stale `./relations.json` cannot
  silently judge a different tree.
- **Declaration-scope host rules never ran.** `runRules` skipped every rule whose scope
  was `declaration`, so a `--rules` module's host/extra checks were silently ignored.
  `--rules` promises that host rules ADD findings; they now do, at every scope.
- **Residue `count` was always 1.** The dedupe short-circuited before the increment, so
  the residue list could not say how much work a field was. Counts are now occurrences:
  the reference deployment reports 16 fields over 49 occurrences.
- **`doctor` summarised trees it never judged.** With no declaration present it printed
  the summary and exited **0**; a malformed one reached `buildContext` and died with
  `decl.families.map is not a function`. It is the first verb a host runs, so a clean
  exit there is the most convincing silent pass of all. `doctor` now refuses with exit
  `2` when there is no declaration, reports a malformed one as `DECL` errors with exit
  `1`, and validates with the same rule set as `lint`.
- **`validateDeclaration` reported shape errors and then ran anyway.** It pushed
  `families MUST be an array` and carried on into the declaration-scope rules, turning
  its own named refusal into a raw `TypeError` at every call site. It now returns early
  once the shape is wrong.

### The drift gate compared keys, not meaning

`graph --against` keyed on `(family, field)` alone, so a declaration that retargeted an
edge at the wrong family - or flipped its `kind` - reported **"0 added, 0 removed"**
while the lint went on enforcing the wrong target. There is now a third category,
`changed`, carrying both sides. A target is compared as a **set**, because widening a
row to a union of families is a legitimate human refinement: the reference deployment
widens two rows to seven families, and a naive equality check would have cried wolf on
the only real tree. A union that *omits* the inferred target is still drift.

### Published numbers are measured, not remembered

The README advertised "61 declaration edges (49 inferred / 12 needing declaration)" and
the spec "344 edges / 14 residue" against a tree that measures **57 inferred / 16
residue / 73 declared**. Families and records were exact, which is how a stale number
survives review - most of the sentence is right.

- **`conformance/fixture/`** is a committed corpus, so the numbers this repo publishes
  can be reproduced by anyone with one command.
- **`scripts/check-docs.mjs`** measures it on every run and refuses when the generated
  README block disagrees. `--write` regenerates it.
- The reference deployment's own figures - which this repo cannot re-run - moved to
  [`labs/reference-deployment.md`](labs/reference-deployment.md) as a dated snapshot
  with its units named. Pinning a number you cannot check is how the drift started.
- The spec's units table was corrected to the measured reality and now states the
  identity that makes the numbers checkable: **57 inferred + 16 residue = 73 declared**.

### Tests that run the program, not just the library

Every prior test imported `src/` and called it directly. The CLI - where the root is
resolved, the declaration is found, arguments are parsed, and the exit code is decided -
was never executed. That is why a 0-edge clean pass survived.

- **`test/cli.mjs`** spawns the real binary over real bytes in temp dirs and asserts on
  stdout, stderr, and exit code: 46 checks covering the clean path, exit 1, exit 2, the
  contract root (too high, too low, empty, and the legal single-family and mixed-family
  shapes that must stay quiet), declaration precedence, `--json` shape, `--against`,
  `--rules` at declaration scope, and `doctor`'s refusal to summarise an unjudged tree.
- The suite is wired into `npm test` as step 5 of 6. Every check was mutation-tested:
  reverting the root guard fails 7 checks, reverting the host-rule fix fails 2,
  reverting tree-first declaration precedence fails 2, and making the union comparison
  strict fails 1.

### Documentation

- `docs/cli.md` gained **The contract root** and **The declaration** sections, naming the
  failure mode that used to be silent, and the `changed` drift category.
- SPEC section 1 now states that the root contract is *enforced*, section 8 enumerates
  the exit-2 usage class (it previously said "usage" without saying what counts) and
  documents `doctor --json`'s actual shape.

### The site rig (coreforge landing + docs)

tresridge now ships its own front door: a landing site and a docs site, driven from one
identity file. The rig is `coreforge`, adopted (not vendored) as a single root devDependency,
so a gate or lane fix arrives with `npm update coreforge` rather than a re-copy.

- **`site.config.js`** - THE site identity: name, tagline, url, repo, maker, the docs block,
  the theme block, the nav vocabulary, and the routes. The brand census gate refuses an
  identity literal that lives anywhere else.
- **`npm run site:sync`** fans the identity out to the derived surfaces (`docs/_config.yml`,
  `docs/freestruct.config.yml`, `web/public/robots.txt`, `web/public/site.webmanifest`).
  `site:sync:check` refuses drift and is what CI runs.
- **`npm run site:check`** / **`site:doctor`** - the gates (brand census, docs frontmatter,
  links, style, fiction signatures, Liquid filter trap, theme parity, language, birth-gate)
  and the truth battery.
- **The landing** (`web/`) is a prestruct React/Vite prerender; **the docs** (`docs/`) are
  Jekyll. Both build in CI.
- **`.github/workflows/test.yml`** now runs two jobs: the **tool battery** (`check:tool` on
  Node 20 and 22) and the **site battery** (gates, `sync --check`, the web build, the docs
  build). Every action is SHA-pinned with its human tag in a trailing comment.
- **`.github/workflows/docs-deploy.yml`** is a thin caller of the one family docs lane
  (dhaupin/freestruct, pinned); **`staging-ff-sync.yml`** keeps `staging` a fast-forward
  mirror of `main`.
- **No `packs/`.** The rig ships a `packs/` slot for site adopters; tresridge's extension
  surface is `--rules <module>` plus `profiles/`, so the slot is not present and the
  duplicate is not shipped.

`npm run check` is now tool battery plus site gates; `check:tool` keeps the tool-only lane.

### The enforcement layer (the spec becomes checkable)

The first cut had the refusals hardcoded inline in `lint.mjs` - seven in the code, six in the spec table, and two of the spec's six not implemented. Four silent drifts, and no way to add a rule without editing the lint. The definition and the enforcement could disagree, which is the opposite of "define it, enforce it."

Now they cannot:

- **`spec/refusals.json`** - the shared refusal vocabulary. Plain JSON, so a non-JS host reads what the JS lint reads. Eleven codes.
- **`src/rules.mjs`** - the rule registry. `src/lint.mjs` is a facade; the lint holds no refusals of its own.
- **`scripts/check-vocabulary.mjs`** - the gate. Refuses an undocumented refusal, a promise with no check, an unproven refusal, or a section 7 table that drifted from its data. The table is now GENERATED from the vocabulary.
- **Baselines (mitigations with teeth)** - a refusal can be excused, on the record, with a reason and a clock. Expired baselines stop excusing (`baseline-expired`); unmatched ones are reported (`baseline-unmatched`). No `--ignore`, no `--force`.
- **The extension surface** - `--rules <module>` / `opts.extraRules` and the `rules` verb. A host adds rules; a rule may not invent a code and may not weaken a standing refusal. `profiles/godot/` is the reference.
- **Two rules that were promised but never implemented** now exist: `name-dir-mismatch`, `filename-id-mismatch`. The latter honors a family's `idPrefix` (the filename is prefix + id), which `graph` now infers.

Battery grew 10 -> 15 rows, all observed honest. `npm run check` is now three steps: battery, drift gate, vocabulary gate.

## [0.1.0] - 2026-11-17

The first cut. Spec, front door, and CLI land together.

### Added

- `spec/SPEC.md` - the normative grammar: the family table, the edge table, five edge
  kinds (`ref`, `refs`, `nested`, `virtual`, `literal`), the resolution rule, the refusal
  vocabulary, and the units table.
- `bin/cli.mjs` + `src/{tres,lint,graph}.mjs` - the conformance CLI (`lint` / `graph` /
  `doctor`), zero runtime deps, exit contract 0/1/2.
- `labs/refusal-battery/<id>.json` - ten portable malformed-shape fixtures.
- `scripts/gen-refusal-matrix.mjs` - the no-fiction generator: it materializes each
  fixture, runs the REAL lint over the bytes, and refuses its own run when any observed
  verdict disagrees with expectation. `--check` is the drift gate.
- `labs/refusal-matrix.tresridge.json` - the committed column, observed never
  hand-derived.
- `conformance/cases/` - the same ten cases in on-disk tree form, emitted from the same
  definitions so the two forms cannot drift.
- `labs/prd-tresridge.md`, `labs/TASKS.md`, `AGENTS.md`, `DEPLOY.md`.

### Corrected by measurement

The first run against the reference deployment's 1097 records refused five rules the spec
had invented. All five were fixed in `SPEC.md`, not worked around:

- **Units named.** "Edge" had been three different counts (344 reference instances, 61
  declaration pairs, 57 inferred pairs). The spec now carries a units table.
- **`schema` is optional and advisory.** A family is not one schema (`balance/` holds
  twelve); a mixed family declares none.
- **`target` may be a union.** Item ids live across `weapons/`, `armors/`, `resources/`,
  ... so `target` may be an array of keys.
- **`key` is not kebab-case.** The reference tree's directories are snake_case.
- **An id is lowercase-led.** A PascalCase token in an `_id` field is a class name, not a
  reference - the case the `literal` kind exists for.

Two tool bugs were caught by the same run: the cycle detector followed the declaring
family instead of the target family, and the extractor counted class names as id
references.
