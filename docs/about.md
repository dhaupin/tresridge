---
permalink: about/
layout: default
title: About the project
description: "The law, the independence boundary, how the spec and the package version separately, and how a host joins by declaration rather than by fork."
nav_order: 12
---

# About the project

**Core law: declare the edge, resolve or refuse.** The edge declaration is the shared-facts column; everything else about a record is host-owned and never refused.

## A spec and its handler, not a service

The relation tresridge governs is data at rest: a declaration plus a tree of records. So the transport question is not which protocol, but what a host exchanges and with what guarantee.

- **The unit of exchange** is the declaration and the verdict, both plain JSON.
- **The verdict is a document, not a log.** `lint --json` emits a stable shape with codes from the vocabulary, and the process drains stdout before it exits, so a consumer reading a pipe gets parseable JSON however many findings the tree produced.
- **No network in the core.** The lint reads files and writes JSON. It opens no socket.
- **Independence.** tresridge may be embedded (import `src/lint.mjs`), invoked (the CLI), or reimplemented against the conformance cases.

## Joining as a host

A host joins by answering three questions, in order, and never by forking the grammar:

1. **What are my families?** One row per directory of records. `tresridge graph` drafts them.
2. **What are my edges?** Accept or correct the inference, and mark the residue `literal` where it is not a reference.
3. **What does run mean?** The host owns its substrate, its consumers, and its receipts, and inherits the standing refusals unchanged.

A host that declares nothing new inherits the whole spec by conforming to `relations.json` alone.

## Versioning

The grammar number and the package version move separately. An additive change never moves the grammar number; a non-additive change carries a `schemaVersion` bump, a MIGRATION-NOTE row, refusal wording for the old shape, and receipts from every host that pins the spec.

## The family it belongs to

tresridge is a member of the struct family, stamped from the coreforge shell. Its packs conform to [packstruct](https://github.com/dhaupin/packstruct) v1, and its reference deployment is a live game tree rather than a fixture. The spec is the normative source; this docs site is the working summary.

## Contributing

```bash
npm test              # the battery
npm run check:tool    # the tool lane: battery, types, packs, reader, matrix, vocabulary, docs, ship
npm run check         # the tool lane plus the site gates
```

A change that alters what a consumer's build does is not a silent patch: it is the version's reason to exist, and it carries a changelog entry that says so.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/start' | relative_url }}">adopt it in three steps</a> ·
<a href="{{ '/status' | relative_url }}">where the project stands</a></p>
</div>
