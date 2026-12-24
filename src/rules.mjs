// The rule registry - the enforcement spine.
//
// Every refusal a conforming lint can emit is ONE entry here, carrying its code,
// its default severity, its scope, and its check. The lint is a pipeline over this
// registry; it holds no refusals of its own. That is the whole point: a rule cannot
// exist in the code without existing in the vocabulary, and the drift gate
// (`scripts/check-vocabulary.mjs`) refuses when `spec/refusals.json` and this
// registry disagree in either direction. SPEC section 7's table is generated from
// the vocabulary, so the prose, the registry, and the battery are one source.
//
// A host extends by ADDING rules, never by editing these: pass `extraRules` to
// `lint()` (the CLI's `--rules <module>`), each shaped like an entry here. An extra
// rule whose code the vocabulary does not name is itself refused (`unknown-rule`).

import { hostRefusal, rootProblem } from './tres.mjs';

export const KINDS = ['ref', 'refs', 'nested', 'virtual', 'literal'];
export const SCHEMA_VERSION = 1;

// ---------------------------------------------------------------------------
// Shared value readers (used by rules, the generator, and the CLI).
// ---------------------------------------------------------------------------

/**
 * Extract candidate id values from a raw `.tres` value text.
 *
 * An id is lowercase-led: `npc_blacksmith`, `gold`, `book_akkan_rune_chain`.
 * A PascalCase token (`BlacksmithService`) is a CLASS NAME, not an id - counting
 * it as a reference was a measured false positive (SPEC section 5, the `literal`
 * kind: a field can end `_id` and hold a non-id).
 */
export function idsIn(raw) {
  return quotedValues(raw).filter((v) => ID_SHAPE.test(v));
}

/**
 * Non-id values in an `_id`-shaped field: a `literal` finding.
 *
 * Reads the same quoted runs `idsIn` does, so the two can never disagree about
 * which values exist - only about which ones are ids.
 */
export function nonIdValues(raw) {
  return quotedValues(raw).filter((v) => !ID_SHAPE.test(v));
}

/**
 * Every quoted run in a raw value text, whatever it contains.
 *
 * The earlier reader matched only `[A-Za-z0-9_.:-]+` INSIDE the quotes, so a value
 * carrying an apostrophe, a space, or a slash matched nothing at all: `to = "Rook's
 * Own"` produced zero values, the edge count fell to zero, and the lint reported a
 * clean tree. A reader that cannot see a value is not a reader that found nothing -
 * it is a reader that was never handed the bytes. Matching any run inside the quotes
 * puts the value in front of the checker, which is what lets the checker refuse it.
 */
export function quotedValues(raw) {
  const s = String(raw);
  const out = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] !== '"') { i++; continue; }
    let j = i + 1;
    let value = '';
    while (j < s.length && s[j] !== '"') {
      // An escaped quote is part of the VALUE, not its end. The regex this replaces
      // stopped at the backslash, so a value carrying a quote arrived as fragments -
      // which both garbled the target in the finding and made a reference that DOES
      // resolve read as dangling. Only the escaped quote is unwrapped; every other
      // backslash stays in the value, because a `.tres` string may carry one literally.
      if (s[j] === '\\' && s[j + 1] === '"') { value += '"'; j += 2; continue; }
      value += s[j];
      j++;
    }
    out.push(value);
    i = j + 1;
  }
  return out;
}

/** An id is lowercase-led and made of id characters (SPEC section 3). */
const ID_SHAPE = /^[a-z0-9][a-z0-9_.:-]*$/;

/**
 * Resolve one edge reference against the tree.
 * `literal` never resolves; `virtual` resolves by PATTERN (below).
 *
 * `target` may be a single family key or an ARRAY of keys - a union family.
 * Item ids, for example, live across weapons/armors/resources/... so the edge
 * names the union rather than one directory (SPEC section 4).
 */
export function resolves(kind, target, value, tree) {
  if (kind === 'literal') return true;
  const targets = Array.isArray(target) ? target : [target];
  for (const t of targets) {
    const pool = tree.idsByFamily.get(t);
    if (pool && pool.has(value)) return true;
  }
  return false;
}

/**
 * Resolve a `virtual` edge (SPEC section 5): the id is a PATTERN the host expands
 * at runtime (`book_<skill_id>_<tier>`), so no record carries it. The lint does not
 * run the expansion; it checks what it can see:
 *
 *   1. the value matches the declared pattern (else the pattern is unenforced),
 *   2. every `<name>` capture resolves as an id in its own family.
 *
 * `pattern` is required for a virtual edge - a virtual edge with no pattern is
 * refused by the `unknown-rule` shape check, because otherwise `virtual` is a
 * silent skip, which is the exact thing the spec forbids.
 */
export function resolvesVirtual(pattern, families, value, tree) {
  if (!pattern) return false;
  // Split the pattern into literals and `<stem>` captures.
  const tokens = [];
  let rest = String(pattern);
  while (rest.length) {
    const i = rest.indexOf('<');
    if (i < 0) { tokens.push({ lit: rest }); break; }
    if (i > 0) tokens.push({ lit: rest.slice(0, i) });
    const j = rest.indexOf('>', i);
    if (j < 0) { tokens.push({ lit: rest.slice(i) }); break; }
    tokens.push({ stem: rest.slice(i + 1, j) });
    rest = rest.slice(j + 1);
  }
  const stemsResolve = (name, s) => {
    const fam = Object.hasOwn(families || {}, name) ? families[name] : undefined;
    if (!fam) return true; // no family mapping declared: nothing to check
    const pool = tree.idsByFamily.get(fam);
    return !!pool && pool.has(s);
  };
  // Backtracking match: a stem's length is not known a priori (`akkan_rune_chain`
  // is a stem, not `akkan`), so try every split and accept the first that resolves.
  //
  // Memoized on (token index, value offset). Without the memo the walk is
  // exponential in the stem count: a pattern of eight stems against a value that no
  // split satisfies took 5.2s for ONE value (measured), so a 100-record family was
  // an eight-minute hang. A pattern is author-supplied declaration data, so that is
  // a denial of service in a tool whose whole job is to refuse bad declarations
  // cheaply. With the memo every (ti, vi) pair is settled once, so the walk is
  // O(tokens * value^2) and the same input returns in under a millisecond.
  const memo = new Map();
  const walk = (ti, vi) => {
    if (ti === tokens.length) return vi === value.length;
    const key = ti * (value.length + 1) + vi;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let ok = false;
    const t = tokens[ti];
    if (t.lit !== undefined) {
      ok = value.startsWith(t.lit, vi) && walk(ti + 1, vi + t.lit.length);
    } else {
      for (let end = vi + 1; end <= value.length && !ok; end++) {
        if (stemsResolve(t.stem, value.slice(vi, end)) && walk(ti + 1, end)) ok = true;
      }
    }
    memo.set(key, ok);
    return ok;
  };
  return walk(0, 0);
}

/**
 * Canonicalize a nested field path.
 *
 * The spec writes the array step as `entries[].item_id`; the tree stores the
 * path as `entries.item_id`. Both name one edge, so both must resolve to one
 * key - otherwise a declaration written from the spec is silently skipped,
 * which is the failure mode this standard exists to end.
 */
export function canonField(field) {
  return String(field).replace(/\[\]/g, '');
}

/**
 * The raw value strings an edge reads from one record.
 *
 * A top-level edge (`entries`) reads the record's own field. A nested edge
 * (`entries.item_id`, or `entries[].item_id` per the spec) reads level-1 keys
 * of the dict / array-of-dicts value - `entries = [{ "item_id": "a" }, ...]`
 * yields both. The nested form is what makes `nested` enforceable at all; the
 * earlier parser flattened the dicts, so this could only ever see one value.
 */
export function edgeValues(record, edge) {
  const parts = canonField(edge.field).split('.');
  if (parts.length === 2) {
    const inner = record.nested?.get(parts[0]);
    return inner ? inner.get(parts[1]) || [] : [];
  }
  // A path deeper than one dict level is NOT readable here, and reading the OUTER
  // field instead judged every quoted string inside the container as if it were the
  // edge - `edges[].meta.to` produced a finding per key in `edges`, none of them about
  // `to`. `unknown-rule` names the path once; this returns nothing so the misdeclared
  // edge cannot invent findings in the meantime.
  if (parts.length > 2) return [];
  const raw = record.fields.get(parts[0]);
  return raw === undefined ? [] : [raw];
}

/**
 * The declaration key for an edge: `family.field`, canonicalized so the spec's
 * `entries[].item_id` and the tree's `entries.item_id` are ONE key - a `[]`-form
 * declaration must not be silently skipped.
 */
export const edgeKey = (edge) => `${edge.family}.${canonField(edge.field)}`;

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

/** Build the read-only context every rule receives. */
export function buildContext(tree, decl) {
  const declared = new Set();
  for (const e of decl.edges) declared.add(edgeKey(e));
  const knownFamilies = new Set(decl.families.map((f) => f.key));
  const declFamily = new Map(decl.families.map((f) => [f.key, f]));
  const byFamily = new Map();
  const byId = new Map();
  for (const r of tree.records) {
    // An unparseable record has no readable fields, so it cannot carry an edge and
    // must not shadow a readable record that shares its stem.
    if (r.unparseable) continue;
    if (!byFamily.has(r.family)) byFamily.set(r.family, new Map());
    byFamily.get(r.family).set(r.key, r);
    // `byId` answers "which record does this id name?" - the question an edge asks.
    // It is separate from `byFamily` because a key must be unique (id-less records key
    // by path) while an id need not be (id-less records share their stem). An edge
    // resolves against an id, so it reads this index.
    if (!byId.has(r.family)) byId.set(r.family, new Map());
    if (!byId.get(r.family).has(r.id)) byId.get(r.family).set(r.id, r);
  }
  const edgeOf = new Map();
  for (const e of decl.edges) edgeOf.set(edgeKey(e), e);
  return { tree, decl, declared, knownFamilies, declFamily, byFamily, byId, edgeOf };
}

/**
 * The filename stem is the record's id (SPEC section 3).
 *
 * The suffix is the READER's, not `.tres`: the grammar is format-independent since
 * `--reader` (section 13), so a host whose records are `npc_smith.json` must have
 * `npc_smith` compared, not `npc_smith.json`. Stripping a hardcoded `.tres` there
 * refused every record of every non-`.tres` tree that declares ids - the seam's
 * own transport, refused by the one rule that compares a stem to an id.
 */
const stemOf = (file, suffix = '.tres') => {
  const base = file.split('/').pop();
  // A reader names its format either way (`.json` or `json`); both mean the same
  // suffix, and a suffix that does not match the file falls back to the last
  // extension rather than returning a stem that still carries one.
  const ext = suffix && !suffix.startsWith('.') ? `.${suffix}` : suffix;
  if (ext && base.endsWith(ext)) return base.slice(0, -ext.length);
  return base.replace(/\.[^./]+$/, '');
};

// ---------------------------------------------------------------------------
// The registry
// ---------------------------------------------------------------------------
//
// Each entry: { code, severity, scope, run(ctx) -> finding[] }.
// A finding: { code, record, field?, target?, detail }.
// `severity` is the DEFAULT; a finding may override it (dangling-ref does, when
// the edge is `required: false`).

export const RULES = [
  // -- declaration scope: shape of the declaration itself ---------------------
  {
    code: 'duplicate-edge',
    severity: 'violation',
    scope: 'declaration',
    run(ctx) {
      const out = [];
      const seen = new Set();
      for (const e of ctx.decl.edges || []) {
        const id = edgeKey(e || { family: '?', field: '?' });
        if (seen.has(id)) out.push({ code: 'duplicate-edge', record: id, detail: `${id} declared twice (edges are idempotent; two rows for one field is an error, never a merge)` });
        seen.add(id);
      }
      return out;
    },
  },
  {
    code: 'unknown-rule',
    severity: 'violation',
    scope: 'declaration',
    run(ctx) {
      const out = [];
      const codes = new Set(ctx.vocabulary || []);
      for (const e of ctx.decl.edges || []) {
        // An edge row whose own `family` is not declared checks nothing: the row is
        // filed under a key no record answers to, so every value it would judge goes
        // unseen. The misspelling then surfaces as a MISLEADING `undeclared-edge` on
        // the real field - or as nothing at all when the field is not `_id`-shaped.
        // Refuse the row, not its symptom.
        if (!ctx.knownFamilies.has(e?.family)) {
          out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `edge row names family ${JSON.stringify(e?.family)}, which is not declared - the row checks nothing` });
        }
        // The standard reads a top-level field or ONE dict level (`entries[].item_id`).
        // A deeper path used to fall through to the outer field and judge its every
        // quoted string, so a typo in the path turned into a wall of findings about a
        // field the author never named.
        const depth = canonField(e?.field ?? '').split('.').length;
        if (typeof e?.field === 'string' && e.field && depth > 2) {
          out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `edge ${e?.family}.${e?.field}: a field MUST be top-level or ONE dict level (\`entries\` or \`entries[].item_id\`), so this row reads nothing` });
        }
        if (!KINDS.includes(e?.kind)) {
          out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `edge kind MUST be one of ${KINDS.join('/')}: ${JSON.stringify(e?.kind)}` });
        }
          if (e?.kind === 'virtual') {
            // A virtual edge with no pattern is a silent skip - exactly what
            // the spec forbids. The pattern is what makes it checkable at all.
            if (!e?.pattern || !String(e.pattern).includes('<')) {
              out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `virtual edge MUST declare a pattern with at least one <stem>: ${JSON.stringify(e?.pattern)}` });
            } else {
              // At least one `<stem>` MUST be mapped in `virtualFamilies`.
              // `stemsResolve` returns true for an unmapped stem ("no family mapping
              // declared: nothing to check"), so an empty map satisfied every capture and
              // the edge judged NOTHING while reporting a clean pass - the same silent
              // skip the missing-pattern refusal above exists to end, reached by another
              // route. Requiring one mapped stem guarantees the edge checks something.
              //
              // Not every stem needs a family: a pattern may carry a runtime vocabulary
              // (`book_<skill>_<tier>` where tiers are `epic`/`legendary`, which no record
              // carries), and such a capture cannot be tree-checked by anyone. The rule is
              // therefore "at least one checked capture", not "all captures checked" -
              // SPEC section 5 states it that way.
              const mapped = ctx.decl.virtualFamilies || {};
              const stems = [...String(e.pattern).matchAll(/<([^>]*)>/g)].map((m) => m[1]).filter(Boolean);
              const mappedStems = stems.filter((st) => Object.prototype.hasOwnProperty.call(mapped, st));
              if (stems.length && !mappedStems.length) {
                out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `virtual edge pattern ${JSON.stringify(e.pattern)} maps no <stem> in virtualFamilies (${stems.map((st) => `<${st}>`).join(', ')}), so every capture is unchecked - declare at least one stem` });
              }
            }
          } else if (e?.kind !== 'literal') {
          const targets = Array.isArray(e?.target) ? e.target : [e?.target];
          for (const t of targets) {
            if (!ctx.knownFamilies.has(t)) out.push({ code: 'unknown-rule', record: `${e?.family}.${e?.field}`, detail: `edge target MUST name a declared family: ${e?.family}.${e?.field} -> ${JSON.stringify(t)}` });
          }
        }
      }
      for (const b of ctx.decl.baselines || []) {
        if (!codes.has(b?.code)) out.push({ code: 'unknown-rule', record: b?.code || '(baseline)', detail: `baseline names a refusal code the vocabulary does not carry: ${JSON.stringify(b?.code)}` });
        if (!b?.reason || !String(b.reason).trim()) out.push({ code: 'unknown-rule', record: b?.code || '(baseline)', detail: `baseline MUST carry a non-empty reason - a silent suppression is politeness theater` });
        // `expires` is the teeth (SPEC section 9). A row with no clock excuses
        // forever, and a clock nothing can read never runs out - both are the
        // permanent hole the spec names, and both used to pass in silence.
        if (b?.expires === undefined) {
          if (!/MIGRATION-NOTE/.test(String(b?.reason || ''))) out.push({ code: 'unknown-rule', record: b?.code || '(baseline)', detail: `baseline carries no expires - a mitigation with no clock is a permanent hole; give it an expires date, or carry a MIGRATION-NOTE in the reason (SPEC section 9)` });
        } else if (typeof b.expires !== 'string' || Number.isNaN(Date.parse(b.expires))) {
          out.push({ code: 'unknown-rule', record: b?.code || '(baseline)', detail: `baseline expires is not a date: ${JSON.stringify(b.expires)} - an unreadable clock never runs out, so the row would excuse forever` });
        }
        // An unknown key is IGNORED by the matcher, which turns a narrow row into
        // a catch-all - a silent suppression. Refuse it instead.
        for (const k of Object.keys(b || {})) {
          if (!BASELINE_KEYS.includes(k)) out.push({ code: 'unknown-rule', record: b?.code || '(baseline)', detail: `baseline carries an unknown key ${JSON.stringify(k)} (allowed: ${BASELINE_KEYS.join(', ')}) - an ignored key is a silent suppression` });
        }
      }
      return out;
    },
  },

  // -- tree scope: the corpus against the declaration -------------------------
  {
    code: 'empty-tree',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      // A clean verdict over zero records is vacuous, and vacuous is the shape a
      // silent pass takes. Refuse it so a wrong root cannot read as a pass.
      if (ctx.tree.records.length) return [];
      return [{ code: 'empty-tree', record: ctx.tree.root || '(tree)', detail: `no ${ctx.tree.reader || '.tres'} records under the root - a clean verdict here would be vacuous` }];
    },
  },
  {
    code: 'not-a-tree-root',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      // SPEC section 1: the root is the directory whose children are family
      // directories. A root above it collapses the corpus into one family (0 edges);
      // a root below it turns every record into a family. Both read as plausible
      // trees, so they are refused rather than guessed at.
      const problem = rootProblem(ctx.tree, ctx.tree.root || '(tree)');
      if (!problem || problem.code !== 'not-a-tree-root') return [];
      return [{ code: 'not-a-tree-root', record: ctx.tree.root || '(tree)', detail: problem.detail }];
    },
  },
  {
    code: 'undeclared-family',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      for (const fam of ctx.tree.families) {
        if (!ctx.knownFamilies.has(fam.key)) {
          out.push({ code: 'undeclared-family', record: fam.key, detail: `directory holds records but no family declares it` });
        }
      }
      return out;
    },
  },
  {
    code: 'name-dir-mismatch',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      const dirs = new Set(ctx.tree.families.map((f) => f.key));
      for (const f of ctx.decl.families || []) {
        if (!dirs.has(f.key)) {
          out.push({ code: 'name-dir-mismatch', record: f.key, detail: `family key ${JSON.stringify(f.key)} matches no directory in the tree (the key IS its directory name)` });
        }
      }
      return out;
    },
  },
  {
    code: 'schema-mismatch',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      for (const r of ctx.tree.records) {
        if (r.unparseable) continue;
        const fam = ctx.declFamily.get(r.family);
        if (!fam) continue;
        // `schema` is OPTIONAL and advisory. A family may hold several schemas
        // (the reference tree's `balance/` holds ten), in which case it declares
        // none and the record's own schema stands. Declaring one asserts that
        // every record in the family carries it.
        if (fam.schema && r.scriptClass && fam.schema !== r.scriptClass) {
          out.push({ code: 'schema-mismatch', record: r.file, detail: `family ${fam.key} declares schema ${fam.schema}, record is ${r.scriptClass}` });
        }
      }
      return out;
    },
  },
  {
    code: 'unparseable-record',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      // Unreadable bytes are refused, never read. Before this rule the parser's
      // `[resource]` fallback turned garbage into a fieldless record and a
      // conflict-marked file into whichever side it walked last - so an unresolved
      // merge passed the lint and the loader took a value nobody chose.
      return ctx.tree.records
        .filter((r) => r.unparseable)
        .map((r) => ({ code: 'unparseable-record', record: r.file, detail: `cannot be read as a record: ${r.unparseable}` }));
    },
  },
  {
    code: 'duplicate-record-id',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      // SPEC section 3: the filename IS the id, so two records carrying one id are
      // one identity with two bodies - the loader picks one and the other is
      // unreachable. Id-less records are exempt: their key is their path (section 2),
      // which is what makes `roots/a/environment.tres` and `roots/b/...` legal.
      const out = [];
      const byKey = new Map();
      for (const r of ctx.tree.records) {
        if (r.unparseable || !r.idDeclared) continue;
        const id = `${r.family}.${r.id}`;
        const first = byKey.get(id);
        if (first) {
          out.push({
            code: 'duplicate-record-id',
            record: r.file,
            detail: `id "${r.id}" is already declared by ${first} in family ${r.family} (the filename IS the id; one id, one record)`,
          });
        } else {
          byKey.set(id, r.file);
        }
      }
      return out;
    },
  },
  {
    code: 'filename-id-mismatch',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      for (const r of ctx.tree.records) {
        if (r.unparseable) continue;
        // Only when the record DECLARES an id. An id-less record's stem IS its id
        // (SPEC section 3); there is nothing to disagree with.
        if (!r.idDeclared) continue;
        const fam = ctx.declFamily.get(r.family);
        // The filename IS the id, and a family's idPrefix is PART of the filename:
        // `achievement_bloom_contained.tres` carries id `bloom_contained` under
        // prefix `achievement_`. Requiring stem === id would refuse every prefixed
        // family in the reference tree - a measured false positive.
        const prefix = fam?.idPrefix || '';
        const expected = prefix + r.id;
        const stem = stemOf(r.file, ctx.tree.suffix || ctx.tree.reader);
        if (stem !== expected) {
          // The mistake this refusal most often answers is a record that declared the
          // prefixed form, so the stem it expected is the id plus its own prefix. Naming
          // the doubled stem without saying which half is wrong sent a reader to rename
          // the file to `npc_npc_a.tres` - which passes, and carries an id nobody loads.
          const doubled = prefix && stem === r.id && r.id.startsWith(prefix)
          out.push({ code: 'filename-id-mismatch', record: r.file, detail: doubled
            ? `declared id "${r.id}" already carries the prefix "${prefix}" - under this idPrefix the id is the stem WITHOUT it, so "${stem}" declares "${r.id.slice(prefix.length)}" (or the family's idPrefix is wrong)`
            : `declared id "${r.id}" under prefix "${prefix}" expects filename stem "${expected}", found "${stem}"` });
        }
      }
      return out;
    },
  },
  {
    code: 'undeclared-edge',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      const seen = new Set();
      for (const r of ctx.tree.records) {
        if (r.unparseable) continue;
        // Top-level fields (`currency_id`) AND level-1 nested keys
        // (`entries.item_id`). A nested `_id` that no edge declares is the same
        // defect as a top-level one - the spec says every `_id` field is
        // declared or literal, and a dict is not an exemption.
        const candidates = [...r.fields.keys()].map((f) => ({ field: f, path: `${r.family}.${f}` }));
        for (const [outer, inner] of r.nested || []) {
          for (const key of inner.keys()) {
            candidates.push({ field: `${outer}.${key}`, path: `${r.family}.${outer}.${key}` });
          }
        }
        for (const { field, path } of candidates) {
          const leaf = field.split('.').pop();
          if (!/_ids?$/.test(leaf)) continue;
          if (ctx.edgeOf.has(path)) continue;
          // A top-level declaration of the same leaf covers a nested occurrence
          // only when the edge names the nested path; otherwise it is undeclared.
          const id = `${r.family}.${field}`;
          if (seen.has(id)) continue;
          seen.add(id);
          out.push({ code: 'undeclared-edge', record: r.file, field, detail: `field ends _id/_ids and no edge declares it (and it is not literal)` });
        }
      }
      return out;
    },
  },
  {
    code: 'dangling-ref',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      for (const r of ctx.tree.records) {
        if (r.unparseable) continue;
        for (const edge of ctx.decl.edges) {
          if (edge.family !== r.family) continue;
          // A virtual edge with no pattern is a DECLARATION defect: `unknown-rule`
          // names it once. Resolving it here would emit a dangler per value, burying
          // the real problem under noise.
          if (edge.kind === 'virtual' && !edge.pattern) continue;
          for (const raw of edgeValues(r, edge)) {
            // Every quoted value is judged, not only the id-shaped ones. A value that
            // is not id-shaped can never resolve, so skipping it is a silent pass
            // dressed as a clean tree: `to = "Rook's Own"` used to yield zero values
            // and the edge count fell to zero with it. An EMPTY string is the one
            // exemption - Godot writes it for "no reference", so it names no target
            // rather than a target that is missing.
            for (const v of quotedValues(raw)) {
              if (!v) continue;
              const idShaped = ID_SHAPE.test(v);
              // `literal` is the honesty kind (SPEC section 5): the field is declared
              // and never resolved, so a non-id value there is the POINT, not a
              // refusal. Every other kind must be able to name a target, and a
              // non-id-shaped value can never do that.
              const ok = edge.kind === 'literal' ? true
                : !idShaped ? false
                  : edge.kind === 'virtual'
                    ? resolvesVirtual(edge.pattern, ctx.decl.virtualFamilies, v, ctx.tree)
                    : resolves(edge.kind, edge.target, v, ctx.tree);
              if (!ok) {
                const row = { code: 'dangling-ref', record: r.file, field: edge.field, target: v, detail: !idShaped
                  ? `edge ${r.family}.${edge.field} -> ${edge.target}, "${v}" is not id-shaped so it can never resolve (declare the field \`literal\` if it is not a reference)`
                  : edge.kind === 'virtual'
                    ? `virtual edge ${r.family}.${edge.field} pattern "${edge.pattern}", "${v}" does not match or its stems do not resolve`
                    : `edge ${r.family}.${edge.field} -> ${edge.target}, "${v}" not found` };
                // `required: false` downgrades to a warning - acknowledged, not asserted.
                if (edge.required === false) row.severity = 'warning';
                out.push(row);
              }
            }
          }
        }
      }
      return out;
    },
  },
  {
    code: 'cycle',
    severity: 'violation',
    scope: 'tree',
    run(ctx) {
      const out = [];
      // A cycle is a CHAIN that returns to its start (SPEC section 7), not just a pair.
      // Following one hop and looking for an immediate return caught A<->B, while
      // a -> b -> c -> a passed silently - the longest chains, the ones hardest to see
      // by eye, were exactly the ones this rule could not see.
      //
      // A node is a {family, id} PAIR, never a bare id. Uniqueness is per family (SPEC
      // section 3), so two families may hold the same id: walking bare ids read
      // `world_bosses/saint -> enemies/saint` as `saint -> saint` and called a legitimate
      // reference a self-cycle. Qualifying the node with its family is what makes
      // "returns to its start" mean the same RECORD, which is the only thing a cycle can
      // mean. The same qualification is what lets a chain CROSS families: each hop
      // resolves the next id into whichever target family actually holds it.
      const cycleEdges = ctx.decl.edges.filter((e) => e.kind === 'ref' && e.required !== false);
      // One edge per (family, field): the declaration refuses duplicates, and the walk
      // looks a landed family's edge up BY FIELD to decide where the next hop may land.
      const edgeFor = new Map();
      for (const e of cycleEdges) edgeFor.set(`${e.family}.${canonField(e.field)}`, e);
      const asList = (t) => (Array.isArray(t) ? t : [t]);
      // A node is a {family, id} PAIR, never a bare id and never a joined string: ids are
      // only unique within a family (SPEC section 3), and a joined key would have to be
      // split back apart (and would break on an id containing the separator).
      const seen = new Set();
      // A chain follows ONE field name through every hop. That is what "a chain returns to
      // its start" means: a path through one relation. Following whichever edge is handy
      // instead walks inverse pairs in opposite directions - `stoop.next_quest_id = cull`
      // and `cull.previous_quest_id = stoop` are one intentional two-way link, not a
      // cycle - and invents a refusal for data that is correct. Measured on the reference
      // deployment, mixing fields produced 7 such refusals and every one was an inverse
      // pair. `nested`/`refs` edges are never followed: they name many ids, so a chain
      // through them has no single next record.
          // The hop from one node to the next, for ONE field name. Where a hop may land:
          // the families the LANDED family declares for this SAME field when it declares
          // them, otherwise the families the starting edge named. That is what carries a
          // chain across a family boundary (`npcs.rival_id` -> `zones`, `zones.rival_id`
          // -> `npcs`), and it is why a union target must be searched in order rather
          // than tried family by family: an id that exists in two families names ONE
          // record, and falling through to the second would read it as two.
          //
          // Every value is a hop, not only the first. Reading `idsIn(...)[0]` made the
          // reported ring depend on the ORDER of the array: `zone_id = ["zn_a", "zn_x"]`
          // closed a cycle while `["zn_x", "zn_a"]` - the same cycle - passed clean.
          // `dangling-ref` already judges every value, so the two rules disagreed about
          // what a multi-valued field means, and the disagreement was silent.
          const hopsFrom = (node, field, targets) => {
            const rec = ctx.byId.get(node.family)?.get(node.id);
            if (!rec) return [];
            const here = edgeFor.get(`${node.family}.${field}`);
            const into = asList(here ? here.target : targets);
            const out = [];
            for (const next of idsIn(rec.fields.get(field) || '')) {
              const t = into.find((f) => ctx.byId.get(f)?.has(next));
              if (t) out.push({ family: t, id: next, file: ctx.byId.get(t).get(next).file });
            }
            return out;
          };
          // `fieldState` records, per (family, id), whether a walk from that node is
          // known to be acyclic ('closed'). That memo is what makes the walk linear.
          //
          // The previous cut recursed once per hop with `depth > records.length` as its
          // only bound - a CYCLE guard, not a stack guard - so a legitimate chain of
          // 4000 records overflowed the stack and the CLI printed a bare
          // `Maximum call stack size exceeded` under exit 2, the code the spec reserves
          // for "you did not give me a tree". Measured before this fix: 1000 hops took
          // 5.9s, 2000 took 45s, 3000 took 166s, 4000 crashed. It also re-walked the same
          // suffix from every starting node, which is where the superlinear time came
          // from. An explicit stack plus this memo is O(V+E).
          const fieldState = new Map();
          const walk = (start, field, targets) => {
            const key = (n) => `${n.family}\u0000${n.id}`;
            if (fieldState.get(key(start)) === 'closed') return null;
            // Each frame is one node plus how far through its hops we are, so the path -
            // and therefore the ring reported - is built exactly as the recursion built it.
            const path = [start];
            const frames = [{ node: start, hops: hopsFrom(start, field, targets), i: 0 }];
            const onPath = new Map([[key(start), 0]]);
            while (frames.length) {
              const frame = frames[frames.length - 1];
              if (frame.i >= frame.hops.length) {
                // Exhausted with no ring: this node is acyclic, and the walker above it
                // learns the same by reaching the same dead end.
                fieldState.set(key(frame.node), 'closed');
                onPath.delete(key(frame.node));
                frames.pop();
                path.pop();
                continue;
              }
              const landed = frame.hops[frame.i++];
              const at = onPath.get(key(landed));
              if (at !== undefined) return { ring: path.slice(at), field };
              if (fieldState.get(key(landed)) === 'closed') continue;
              onPath.set(key(landed), path.length);
              path.push(landed);
              frames.push({ node: landed, hops: hopsFrom(landed, field, targets), i: 0 });
            }
            return null;
          };
      for (const e of cycleEdges) {
        const field = canonField(e.field);
        const pool = ctx.byId.get(e.family);
        if (!pool) continue;
        // The memo is keyed by node alone, so it is only valid for one field: a node
        // acyclic under `next_id` may still close a ring under `parent_id`.
        fieldState.clear();
        // A node already inside a reported ring cannot start a NEW ring: any ring it
        // reaches is the one it is in. Skipping these keeps a tree that IS one long ring
        // linear - without it every member re-walked the whole ring, the quadratic shape
        // that still took 75s at 10k records even after the stack fix.
        const inRing = new Set();
        for (const [id, rec] of pool) {
          if (inRing.has(`${e.family}\u0000${id}`)) continue;
          // The path IS the visited set: a chain that returns to one of its own nodes
          // closes a cycle, and a chain that merely joins a cycle already reported is not
          // re-reported from its middle.
          const found = walk({ family: e.family, id, file: rec.file }, field, e.target);
          if (!found) continue;
          // One report per cycle, whichever record the walk started from: key the ring by
          // its sorted nodes so a->b->c->a and b->c->a->b name one cycle.
          const key = found.ring.map((n) => `${n.family}/${n.id}`).sort().join('<->');
          if (seen.has(key)) continue;
          seen.add(key);
          for (const n of found.ring) inRing.add(`${n.family}\u0000${n.id}`);
          // Name a record that is IN the ring. The walk may have entered the ring from
          // outside it (`break_the_shell -> stoop <-> cull`), and attributing the finding
          // to that approach record points a reader at a file with nothing wrong in it.
          const names = found.ring.map((n) => `${n.family}/${n.id}`);
          out.push({
            code: 'cycle',
            record: found.ring[0].file,
            field: found.field,
            detail: `${[...names, names[0]].join(' -> ')} via ${found.field}`,
          });
        }
      }
      return out;
    },
  },
];

// Codes the baseline filter owns (they are findings about findings, so they
// cannot be plain rules). The drift gate counts these as produced.
export const BASELINE_CODES = ['baseline-expired', 'baseline-unmatched'];

// ---------------------------------------------------------------------------
// Baselines (mitigations)
// ---------------------------------------------------------------------------
//
// A baseline EXCUSES a matching finding, on the record, with a reason - and the
// excuse is itself checkable: an expired baseline stops excusing (`baseline-expired`,
// a violation) and a baseline that matches nothing is reported so it can be retired
// (`baseline-unmatched`, a warning). Nothing is ever silenced silently.

/** Does a finding match a baseline row? */
/**
 * Does a baseline row excuse a finding?
 *
 * `record` and `field` are optional matchers; absent, the row matches any. Each
 * may carry `*`/`?` globs, so one row can excuse a class (`loot_tables/*.tres`)
 * without listing every record - but a row that matches nothing is reported
 * (`baseline-unmatched`), so a too-broad or stale glob is visible, never silent.
 */
function matches(b, f) {
  if (b.code !== f.code) return false;
  if (b.record && !globMatch(b.record, f.record)) return false;
  if (b.field && !globMatch(b.field, f.field)) return false;
  return true;
}

/**
 * Glob match: `*` = any run inside ONE path segment, `**` = any run across
 * segments, `?` = one character, everything else literal.
 *
 * `*` used to be `.*`, so `record: "npcs/*.tres"` - a row any reader takes as
 * "the files in npcs/" - also excused `npcs/deep/npc_a.tres`, widening a narrow
 * row into a subtree with nothing said. A baseline that widens silently is the
 * one thing section 9 exists to forbid.
 */
function globMatch(pattern, value) {
  if (value === undefined || value === null) return false;
  const rx = new RegExp('^' + String(pattern).replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*')
    .replace(/\u0000/g, '.*').replace(/\?/g, '[^/]') + '$');
  return rx.test(String(value));
}

/** The keys a baseline row may carry. An unknown key is refused, not ignored. */
export const BASELINE_KEYS = ['code', 'record', 'field', 'reason', 'expires'];

/**
 * Apply baselines to findings. Returns { kept, notes }.
 *   kept  - findings that still refuse (or warn)
 *   notes - baseline-expired / baseline-unmatched findings
 */
export function applyBaselines(findings, baselines, now = new Date()) {
  const list = Array.isArray(baselines) ? baselines : [];
  if (!list.length) return { kept: findings, notes: [] };

  const matched = new Set();
  const expiredRows = new Set();
  const expired = [];
  const kept = [];

  for (const f of findings) {
    let excused = false;
    for (const b of list) {
      if (!matches(b, f)) continue;
      if (b.expires && new Date(b.expires) < now) {
        expiredRows.add(b);
        expired.push({ code: 'baseline-expired', record: b.record || f.record, field: f.field, detail: `baseline for ${f.code} expired ${b.expires}: ${b.reason}` });
        continue;
      }
      matched.add(b);
      excused = true;
      break;
    }
    if (!excused) kept.push(f);
  }

  const notes = [...expired];
  for (const b of list) {
    // Row identity, not a reason string: two rows sharing a reason used to hide
    // the unmatched one behind the expired one's note.
    if (!matched.has(b) && !expiredRows.has(b)) {
      notes.push({ code: 'baseline-unmatched', record: b.record || '(any)', field: b.field, detail: `baseline excuses ${b.code} but nothing matched it - retire it: ${b.reason}` });
    }
  }
  return { kept, notes };
}

// ---------------------------------------------------------------------------
// The pipeline
// ---------------------------------------------------------------------------

/**
 * Run the registry over a tree + declaration.
 *
 * Returns { schemaVersion, families, records, edges, violations, warnings }.
 * `opts.vocabulary` is the array of known codes (from spec/refusals.json);
 * `opts.extraRules` are host-added rules (each validated against the vocabulary);
 * `opts.now` is the clock baselines read (injectable for tests).
 */
export function runRules(tree, decl, opts = {}) {
  const ctx = buildContext(tree, decl);
  ctx.vocabulary = opts.vocabulary || [...RULES.map((r) => r.code), ...BASELINE_CODES];
  const extra = opts.extraRules || [];

  // A host rule may not invent a code: it must be in the vocabulary it was handed.
  const unknown = [];
  for (const r of extra) {
    if (!ctx.vocabulary.includes(r.code)) {
      const f = { code: 'unknown-rule', record: r.code, detail: `host rule names a code the vocabulary does not carry: ${JSON.stringify(r.code)}` };
      if (r.pack) f.pack = r.pack;
      unknown.push(f);
    }
  }

  const all = [...unknown];
  const shapeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'an array' : typeof v);
  // A finding is attributed to the pack whose rule produced it (SPEC section 5:
  // a conforming loader names the offending pack), so a consumer reading
  // violations[] can tell a core refusal from a pack's without a second lookup.
  //
  // A HOST rule that throws or returns something that is not a list of findings is
  // the host's bug, and every one of those used to surface as `internal-error`
  // (`found.map is not a function`, `Cannot read properties of null`) or as a
  // finding printed `undefined`. `rules-invalid` names the pack and the rule
  // instead: the same reasoning that made a throwing reader `reader-invalid`.
  const collect = (rule, host = false) => {
    const where = `${rule.pack ? `pack ${rule.pack}: ` : ''}rule ${JSON.stringify(rule.code)}`;
    let found;
    try {
      found = rule.run(ctx);
    } catch (err) {
      if (!host) throw err;
      throw hostRefusal(`${where} threw while running: ${err.message}`, 'rules-invalid');
    }
    if (host) {
      if (found === undefined || found === null) found = [];
      else if (!Array.isArray(found)) {
        throw hostRefusal(`${where} returned ${shapeOf(found)}, not an array of findings`, 'rules-invalid');
      }
      found.forEach((f, i) => {
        if (!f || typeof f !== 'object' || Array.isArray(f)) {
          throw hostRefusal(`${where} returned finding ${i} that is ${shapeOf(f)}, not an object`, 'rules-invalid');
        }
        if (typeof f.code !== 'string' || !f.code) {
          throw hostRefusal(`${where} returned finding ${i} with no code - every finding names the code it refuses under`, 'rules-invalid');
        }
      });
    } else if (!Array.isArray(found)) {
      found = [];
    }
    return rule.pack ? found.map((f) => (f.pack ? f : { ...f, pack: rule.pack })) : found;
  };
  for (const rule of [...RULES, ...extra]) {
    const scope = rule.scope || 'tree';
    if (scope === 'declaration') continue; // run below, after shape checks pass
    all.push(...collect(rule, extra.includes(rule)));
  }
  const declFindings = [];
  for (const rule of RULES) {
    if (rule.scope !== 'declaration') continue;
    declFindings.push(...collect(rule));
  }
  // Host rules run at declaration scope too. Skipping them here was a silent skip:
  // `--rules` promises that host rules ADD findings, and a rule whose whole check is
  // about the declaration would never have run.
  for (const rule of extra) {
    if ((rule.scope || 'tree') !== 'declaration') continue;
    declFindings.push(...collect(rule, true));
  }

  const { kept, notes } = applyBaselines([...declFindings, ...all], decl.baselines, opts.now);

  // The severity a RULE declares is the default for its findings ("severity is the
  // default; a finding may override it"). Reading only the core registry meant a
  // host or pack rule that declared `warning` had its findings counted as
  // violations: the documented default, silently ignored. Core entries come last so
  // a host rule reusing a core code cannot weaken a standing refusal.
  const severityByCode = new Map([
    ...extra.map((r) => [r.code, r.severity]),
    ...RULES.map((r) => [r.code, r.severity]),
    ['baseline-expired', 'violation'],
    ['baseline-unmatched', 'warning'],
  ]);

  const violations = [];
  const warnings = [];
  for (const f of [...kept, ...notes]) {
    const severity = f.severity || severityByCode.get(f.code) || 'violation';
    (severity === 'warning' ? warnings : violations).push(f);
  }

  let edgeCount = 0;
  for (const r of tree.records) {
    if (r.unparseable) continue;
    for (const edge of decl.edges) {
      if (edge.family !== r.family) continue;
      // Count what the checker JUDGED, not what it could parse as an id: a value
      // refused as non-id-shaped is still a reference instance, and a count that
      // omits it reports a smaller tree than the one that was linted.
      for (const raw of edgeValues(r, edge)) edgeCount += quotedValues(raw).filter(Boolean).length;
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    families: tree.families.length,
    records: tree.records.length,
    edges: edgeCount,
    violations,
    warnings,
  };
}

