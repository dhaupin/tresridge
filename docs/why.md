---
permalink: why/
layout: default
title: Why tresridge
description: "A dangling reference is not an error in most trees. It is a warning in a log nobody reads, found by a player instead of a build. Why the refusal belongs at author time."
nav_order: 3
---

# Why tresridge

A field that points at a record which does not exist is not an error in most trees. It is a warning in a log nobody reads, found by a player instead of a build. tresridge moves that refusal to author time and names the file and the field.

## The three failures it kills

**Dangling references.** A quest names a giver that was renamed two commits ago. The loader picks up nothing and the break surfaces in play. The lint refuses it in CI, with the file and the field.

**Undeclared ids.** A record carries an `_id` field no one declared, so half the tree resolves around it and the other half guesses. The same lint names it before it becomes load-order folklore.

**Cycles and duplicates.** Two records with one id are one identity with two bodies, and the loader silently picks one. A cycle across declared edges never terminates. Both are refusals, not warnings.

## The thesis: findings that fail, not warn

An audit that warns is an audit nobody reads. The lint exits `0` clean, `1` on violations, and `2` when the run could not happen at all. A pipeline branches on the exit status without parsing prose, and a regression stops a merge instead of landing in a log.

The same rule governs suppression. There is no `--ignore`, no `--force`, and no inline comment that silences a finding. A refusal is excused by a baseline: a row in the declaration carrying a reason and an expiry. When the expiry passes the refusal returns, and a baseline that no longer matches anything is reported so it can be retired. A suppression hides a refusal; a baseline records one.

## Who it is for

Any project that keeps a tree of records which reference each other, in any language. A game data tree, a docs corpus, a service config set. The declaration and the verdict are plain JSON, so a host in another language can produce one and consume the other, or reimplement the lint entirely and prove it against the conformance cases.

## What it is not

No schema system, no runtime loader, no registry, no daemon. tresridge declares edges, not fields; the record body stays the host's. Distribution is git and npm, with no account and no network in the core.

<div class="crosslinks">
<p><strong>Next:</strong>
<a href="{{ '/start' | relative_url }}">adopt it in three steps</a> ·
<a href="{{ '/spec' | relative_url }}">the v1 grammar</a></p>
</div>
