---
permalink: family/
layout: default
title: The family it speaks
description: "tresridge is a member of the struct family: a packstruct v1 pack producer, a roster entry in the railyard family pack, and a site stamped from the coreforge shell. What it shares, and what it deliberately does not."
nav_order: 11
---

# The family it speaks

tresridge is one member of a family of tools that share a spec discipline: a normative document, named refusals, a battery that proves each refusal fires, and a site built from one identity file. This page is what that costs a host and what it does not.

## The roster entry

Membership is a roster fact, declared where the roster is read, not in this repo. The entry is `packs/public/family/members/tresridge.json` in [railyard](https://github.com/dhaupin/railyard) - order 25, role `arm`, with one `needs` row on packstruct v1 - and the roster's grammar is govstruct's. A member that declared its own membership in its own repo could disagree with the roster; this one cannot.

What the entry carries is what the family's other surfaces render: the name, the blurb, the icon, the order, the status, and the compliance clauses the yard audits. None of it is copied into this repo, and none of it is maintained here.

## packstruct, as a host and a producer

tresridge speaks [packstruct](https://github.com/dhaupin/packstruct) v1 in both directions, and that symmetry is the point:

- **As a host**, `--packs <dir>` loads a pack, merges its vocabulary, runs its `checks[]` as rules through the same pipeline as the core registry, and stamps every finding with the pack that made it.
- **As a producer**, `packs/public/godot-shapes/` is a packstruct pack that ships in the npm package, and its entry module is the same array under the two names each consumer reads.

The two laws bind both directions: a pack may not invent a code outside the vocabulary it declares, and it may not weaken a standing refusal. `lint-packs` is the gate that holds a pack to the spec before a consumer ever loads it.

## The shell

The site is a [coreforge](https://github.com/dhaupin/coreforge) rig: `site.config.js` is the identity, `sync` fans it out, the brand census refuses an identity literal anywhere else, and `update` moves the shell forward without overwriting site-authored pages. The shell's own verbs are on [the shell CLI page](/tresridge/shell-cli/); they are the rig's, not the standard's.

The two halves stay separate on purpose. A bug in the landing page is a shell bug; a bug in a verdict is a spec bug. Nothing in the lint imports the site, and the site's build never reads a record.

## The reference deployment

The grammar was drawn from a live tree rather than designed for one: [synmergia](https://synmergia.com), 55 families and 1,097 records at the time of the snapshot, with its runtime loader, authoring baseline, and public codex all reading the same declaration. Its figures are recorded in `labs/reference-deployment.md` as a dated snapshot, because this repo cannot re-run a tree it does not have - and a number nobody can re-run is how the earlier drift started.

That deployment is a *consumer* fact, not a membership fact. The two are kept apart deliberately: any host that keeps a tree of records can adopt the grammar, and the reference deployment has no privileged position in the spec.

## What it does not take from the family

- **No shared runtime.** The lint has zero dependencies and imports no sibling. A host checks a sibling by invoking its public CLI, never by importing its internals.
- **No family registry inside the tool.** The roster lives where the roster is read; tresridge does not ship a copy of it.
- **No second spec.** `spec/SPEC.md` is normative for the grammar. The family's other specs (packs, memory records, the roster) govern their own artifacts and are referenced here, never restated.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/packs' | relative_url }}">packs and host rules</a> ·
<a href="{{ '/about' | relative_url }}">about the project</a></p>
</div>
