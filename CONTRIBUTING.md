# Contributing

## The gate

```
npm test            # the refusal battery, then the drift gate
npm run check:tool  # battery, types, packs, reader, matrix, vocabulary, docs, ship
npm run check       # check:tool plus the site gates (frontmatter, links, style, brand)
```

All must be clean. `npm test` refuses its own run when any observed verdict disagrees
with expectation, so a green run is a claim the tool has already proven.

Two blocks are generated and refused on drift: the fixture measurement in `README.md` and
the refusal table in `docs/refusals.md`. Run `npm run docs:write` after changing a number
or a code; never edit either table by hand.

## Rules

- `spec/SPEC.md` is normative. A conflict between it and `src/` is a bug in `src/`.
- The lint never infers at check time. Inference seeds a declaration in `src/graph.mjs`;
  it never replaces one.
- A new norm ships with a fixture in `labs/refusal-battery/` and a case in
  `conformance/cases/` that breaks it - both emitted from the same definition. A norm
  without a case is not a norm.
- Name your units. "Edge" is a `(family, field)` declaration pair; a reference instance is
  one id value on one record. A count without a unit will be refused in review.
- Zero runtime dependencies. Node ESM. Exit codes 0/1/2.

## Branches

`staging` is where work lands: branch off `main`, open the PR against `staging`, and
promote with a PR from `staging` to `main` once the tree is green. `staging-ff-sync.yml`
keeps staging a fast-forward mirror of main, so a commit merged to staging that is never
promoted turns the next main push red. Dependabot targets `staging` for the same reason.

## Versioning

Keep-a-Changelog. Every PR adds an `Unreleased` item. The grammar number and the package
version move separately: an additive change never moves the grammar, a non-additive one
carries a `schemaVersion` bump, a MIGRATION-NOTE row, refusal wording for the old shape, and
receipts from every host that pins the spec.

tresridge ships a packstruct pack (`packs/public/godot-shapes/`), so the pack semver rule
applies to it: a pack that changes what its `checks[]` refuse moves the pack's own version,
independently of the CLI's.
