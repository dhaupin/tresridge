/**
 * pages/Home.jsx - the landing page. usePageMeta stays in the component BODY
 * (calling it inside an effect was an invalid hook call - React #321, see
 * labs/TASKS.md). The .code pre carries the token classes the docs Rouge output
 * shares (.k/.cm); CTAs compose .btn + a color modifier.
 *
 * Every number below is measured, not remembered: `node bin/cli.mjs doctor`
 * over the reference consumer tree reports 55 families / 1097 records / 57
 * edges inferred / 16 fields to declare, and `rules --json` reports 15 codes.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'
import site, { routeMeta } from '../site.js'

export default function Home() {
  const meta = routeMeta('/')
  usePageMeta({ siteUrl: site.url, path: '/', title: meta.title, description: meta.description })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <img
            className="hero-lockup"
            src="/brand-lockup.webp"
            width="1540"
            height="866"
            alt={site.name}
          />
          <p className="eyebrow">The .tres relation standard</p>
          <h1>
            Declare the edge,{' '}
            <span className="accent">resolve or refuse.</span>
          </h1>
          <p className="lede">
            A tree of records becomes a declared graph, and one lint refuses a dangling or
            undeclared reference at author time. Point tresridge at the tree you already
            have: it reads your families and edges before you write a single declaration,
            then names the references that break. No refactor, no schema, one CI gate.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href={site.repo}>See the repo</a>
            <a className="btn btn-ghost" href={`${site.docs.url}/`}>Read the docs</a>
            <a className="btn btn-ghost" href={site.npm}>npm</a>
          </div>
          <pre className="code"><span className="cm"># no declaration needed - it derives the graph from the tree</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">graph</span> data/ --out relations.json{'\n'}<span className="cm"># {'>'} 55 families, 1097 records, 57 edges inferred, 16 fields need declaring</span>{'\n\n'}<span className="cm"># then the gate CI calls: every declared edge resolves, no undeclared _id</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">lint</span> data/</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The failure this kills</h2>
          <p className="sub">
            A field that points at a record which does not exist. It is not an error in most
            trees; it is a warning in a log nobody reads, found by a player instead of a build.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Dangling references</h3>
              <p>
                A quest names a giver that was renamed two commits ago. The loader picks
                up nothing and the break surfaces in play. tresridge refuses it in CI, with
                the file and the field.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Undeclared ids</h3>
              <p>
                A record carries an <code>_id</code> field no one declared, so half the tree
                resolves around it. The same lint names it before it becomes load-order
                folklore.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Cycles and duplicates</h3>
              <p>
                Two records with one id are one identity with two bodies. A cycle across
                declared edges never terminates the loader. Both are refusals, not warnings.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>How adoption runs</h2>
          <p className="sub">
            Start from truth, not a blank page. Inference seeds the declaration; the declared
            graph is authoritative from then on.
          </p>
          <div className="pipeline">
            <div className="pipe-step">
              <span className="pipe-n">01</span>
              <span><strong>Graph.</strong> Read the tree you already have. Families, records,
                and the edges it can infer from field names.</span>
            </div>
            <div className="pipe-step">
              <span className="pipe-n">02</span>
              <span><strong>Declare.</strong> Confirm or correct the draft. A union edge, a
                virtual edge, or a literal field is a line in <code>relations.json</code>.</span>
            </div>
            <div className="pipe-step">
              <span className="pipe-n">03</span>
              <span><strong>Lint.</strong> One gate in CI. Exit <code>0</code> clean,{' '}
                <code>1</code> violations, <code>2</code> usage - a contract a pipeline reads
                without parsing prose.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The edge grammar, in one screen</h2>
          <p className="sub">
            One grammar, one resolution contract, many hosts. No consumer restates an edge. 
            Five kinds: <code>ref</code>, <code>refs</code>, <code>nested</code>,{' '}
            <code>virtual</code>, <code>literal</code>.
          </p>
          <pre className="code">{`{
  "schemaVersion": 1,
  "families": [ { "key": "npcs", "schema": "NpcData" }, ... ],
  "edges": [
    { "family": "npcs", "field": "home_zone_id", "target": "zones", "kind": "ref" },
    { "family": "loot_tables", "field": "entries.item_id", "target": "zones", "kind": "nested" },
    { "family": "npcs", "field": "book_id", "kind": "virtual",
      "pattern": "book_<npc>_<tier>" }
  ]
}`}</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Refusals, not warnings</h2>
          <p className="sub">
            An audit that warns is an audit nobody reads. The lint exits <code>0</code> clean,{' '}
            <code>1</code> on violations, <code>2</code> when the run could not happen at all,
            so a pipeline branches on the status instead of parsing prose.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>No suppression</h3>
              <p>
                There is no <code>--ignore</code>, no <code>--force</code>, and no inline
                comment that silences a finding. A refusal is excused by a baseline, or it is
                not excused.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>A baseline carries a clock</h3>
              <p>
                A known refusal is recorded with a reason and an expiry. Past the date it
                returns as <code>baseline-expired</code>, and a row that no longer matches is
                reported as <code>baseline-unmatched</code> so it can be retired.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Every code is data</h3>
              <p>
                <code>spec/refusals.json</code> is the one vocabulary and{' '}
                <code>rules --json</code> prints it, so a host reads the same codes the lint
                emits. A code that drifts from the spec fails the suite.
              </p>
            </div>
          </div>
          <pre className="code">{`{ "code": "dangling-ref",
  "record": "loot_tables/loot_bandit.tres",
  "field": "currency_id",
  "reason": "gold resolves at load; tracked in SYN-4471",
  "expires": "2026-12-31" }`}</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Extend it, do not fork it</h2>
          <p className="sub">
            A host almost always has one law the shared grammar cannot know. The way in is a
            rule or a pack, and two laws bind both: no invented codes, no weakened refusals.
          </p>
          <div className="pipeline">
            <div className="pipe-step">
              <span className="pipe-n">01</span>
              <span><strong>A rule module.</strong> <code>--rules ./my-rules.mjs</code> adds
                findings through the same pipeline the core registry runs, so a host rule and
                a core rule are judged identically.</span>
            </div>
            <div className="pipe-step">
              <span className="pipe-n">02</span>
              <span><strong>A packstruct pack.</strong> <code>--packs ./packs</code> carries
                its own vocabulary, merged before its rules are judged, and every finding is
                stamped with the pack that made it.</span>
            </div>
            <div className="pipe-step">
              <span className="pipe-n">03</span>
              <span><strong>The gate on the pack.</strong> <code>lint-packs</code> holds the
                pack itself to the spec, so a pack naming a code it does not declare fails
                here instead of in a consumer's CI.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>What it ships with</h2>
          <p className="sub">Zero runtime dependencies. Measured, not promised.</p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>15 refusal codes</h3>
              <p>
                One published vocabulary, <code>spec/refusals.json</code>, read by{' '}
                <code>rules --json</code>. A code that drifts from the spec fails the suite.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Five verbs</h3>
              <p>
                <code>lint</code> judges, <code>graph</code> derives, <code>doctor</code>{' '}
                summarises, <code>rules</code> prints the vocabulary, and{' '}
                <code>lint-packs</code> holds a packstruct pack to the same spec.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>The spec, not a blog post</h3>
              <p>
                The normative grammar and resolution rule live in <code>spec/SPEC.md</code>{' '}
                in the repo. The CLI implements what the spec says, and the conformance
                harness holds both.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Adopted against a real tree</h2>
          <p className="sub">
            The reference consumer is a live game tree, not a fixture. These are its numbers
            from <code>doctor</code>, re-runnable in one command.
          </p>
          <div className="table-wrap">
            <table className="attacks">
              <thead>
                <tr><th>Metric</th><th>Result</th></tr>
              </thead>
              <tbody>
                <tr><td className="mod">families</td><td><span className="what">55</span></td></tr>
                <tr><td className="mod">records</td><td><span className="what">1,097</span></td></tr>
                <tr><td className="mod">edges inferred</td><td><span className="what">57</span></td></tr>
                <tr><td className="mod">fields to declare</td><td><span className="what">16</span></td></tr>
                <tr><td className="mod">violations</td><td><span className="shipped">0</span></td></tr>
              </tbody>
            </table>
          </div>
          <p className="field-report">
            A root far above the tree root is refused too, naming the path to try:{' '}
            <span className="ok">not-a-tree-root</span> rather than a silent empty pass.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Conformance, in any language</h2>
          <p className="sub">
            The unit of exchange is the declaration and the verdict, both plain JSON. A host
            in another language passes the conformance cases and is conforming; it need not
            depend on this repo at all.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>10 of 10 v1 cases</h3>
              <p>
                <code>packstruct audit-conformance</code> grades the pack layer against the
                v1 cases. With <code>--claims</code> it reports 9 of 10: the missing case is
                the env-claims echo, declined by name because no pack in the family declares
                env claims today.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>The fixture is committed</h3>
              <p>
                Every published number is measured from <code>conformance/fixture/</code> on
                each run, and the docs gate refuses a README whose block disagrees with it.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Typed for a TS host</h3>
              <p>
                The package ships declarations for every subpath, gated against the runtime
                exports in both directions, so an export without a type fails the battery
                instead of a consumer's build.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Read next</h2>
          <p className="sub">
            The docs site is the working summary; <code>spec/SPEC.md</code> is normative.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/what/`}>What it is</a></h3>
              <p>The three units, the five kinds, and what inference does not decide.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/start/`}>Adopt it</a></h3>
              <p>Graph the tree you have, confirm the declaration, gate on one lint.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/spec/`}>The v1 grammar</a></h3>
              <p>The directory contract, the family and edge tables, the resolution rule.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/refusals/`}>The refusals</a></h3>
              <p>Fifteen named codes, and the baseline that excuses one with a clock.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/recipes/`}>Recipes</a></h3>
              <p>CI in three shapes, and the four refusals you meet first.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><a href={`${site.docs.url}/family/`}>The family</a></h3>
              <p>Packs, the roster entry, and the shell this site is stamped from.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><Link to="/why">Why it exists</Link></h3>
              <p>What a warning nobody reads costs, and why a baseline beats a suppression.</p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span><Link to="/status">Family status</Link></h3>
              <p>The served verdicts of every family member, one dialect, one fixed path.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
