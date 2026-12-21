# Conformance cases

Language-neutral cases any host runs through its own lint. Each directory is
one case: the tree bytes, the declaration, and the verdict the standard
requires. A host that agrees on every case is conforming.

A case's `expected.json` carries `violations` (the refusal codes, sorted) and
`warnings`. Codes are the SPEC section 7 names.

Two optional keys make the verdict exact for cases the first two cannot describe:

- `declaration` — the declaration-scope refusals, the codes a defect in
  `relations.json` itself carries (`duplicate-edge`, `unknown-rule`). The
  reference CLI reports these under `declarationErrors`, not `violations`,
  because a `violations` row carries a record and a declaration defect has
  none. A case that omits the key asserts the list is empty.
- `exit` — the exit status when it is not the default. A run that refuses to
  lint at all (`empty-tree`, `not-a-tree-root`) exits 2 with its code on
  `error`, and its case says so.

`npm run test:conformance` runs every case and fails on drift in either
direction; it is step 9 of `npm test`.

The reference implementation runs these as part of `npm test` (the refusal
battery in `labs/refusal-battery/` is the same idea in a flat, one-file-per-row
form; this directory is the on-disk tree form a host materializes directly).
