import { readFileSync, readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

// The JSON reader, shipped rather than described. `--reader` proved the seam with
// a module each host wrote by hand, and the hand-written ones failed the same way:
// they returned bare values instead of the raw source text, found no quoted ids,
// and reported a clean lint over a tree with edges. The contract is not obvious
// from the outside, so the reader that satisfies it belongs here.
//
// A record is an object. Its `id` string, when it carries one, is the DECLARED id
// and faces the ordinary law: a declared id that disagrees with the filename stem
// is refused. Without one, the stem is the id, exactly as `.tres` behaves.

// Walk cost is the whole tree, so the two directories nobody means to lint are
// skipped by name rather than by a flag a host forgets.
const SKIP = new Set(['node_modules', '.git']);

/**
 * Every `.json` file under `root`, absolute and sorted.
 *
 * @param {string} root
 * @returns {string[]}
 */
export function walkJson(root) {
  const out = [];
  const visit = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP.has(entry.name) && !entry.name.startsWith('.')) visit(full);
      } else if (extname(entry.name) === '.json') {
        out.push(full);
      }
    }
  };
  visit(root);
  return out.sort();
}

/**
 * The level-1 keys of a dict, or of an array of dicts, and their raw value texts.
 *
 * `entries: [{ item_id: 'a' }, { item_id: 'b' }]` yields
 * `Map { item_id -> ['"a"', '"b"'] }`, which is the shape `entries[].item_id`
 * reads. A plain dict value is collected the same way, because `.tres` does.
 *
 * @param {unknown} value
 * @returns {Map<string, string[]>}
 */
function nestedOf(value) {
  const inner = new Map();
  const collect = (candidate) => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return;
    for (const [key, val] of Object.entries(candidate)) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) continue;
      const list = inner.get(key) ?? [];
      list.push(JSON.stringify(val));
      inner.set(key, list);
    }
  };
  if (Array.isArray(value)) for (const item of value) collect(item);
  else collect(value);
  return inner;
}

const unreadable = (id) => ({ id, idDeclared: false, scriptClass: '', fields: new Map(), nested: new Map(), unparseable: true });

/**
 * Parse one `.json` file into `{ id, idDeclared, scriptClass, fields, nested }`.
 *
 * Values are RAW SOURCE TEXT, quotes included (`'"zn_a"'`), because that is what
 * the `.tres` parser yields and what the id scanner reads. A reader that returns
 * bare strings parses fine, finds no quoted values, and reports zero edges.
 *
 * A file that is not JSON, or whose top level is not an object, is a record that
 * cannot be read: it comes back `unparseable`, which the `unparseable-record` rule
 * reports against the file rather than the tree.
 *
 * @param {string} file
 */
export function parseJson(file) {
  const stem = basename(file, extname(file));
  let doc;
  try {
    doc = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return unreadable(stem);
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return unreadable(stem);

  const declared = typeof doc.id === 'string'
    ? doc.id
    : (typeof doc.id === 'number' && Number.isFinite(doc.id) ? String(doc.id) : undefined);
  const idDeclared = declared !== undefined;

  const fields = new Map();
  const nested = new Map();
  for (const [key, value] of Object.entries(doc)) {
    fields.set(key, JSON.stringify(value));
    const inner = nestedOf(value);
    if (inner.size) nested.set(key, inner);
  }

  return { id: idDeclared ? declared : stem, idDeclared, scriptClass: '', fields, nested };
}

/** The built-in JSON reader: `{ name, ext, walk, parse }`. */
export const jsonReader = {
  name: '.json',
  ext: '.json',
  walk: walkJson,
  parse: parseJson,
};
