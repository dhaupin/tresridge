/**
 * pages/Why.jsx - why tresridge exists: a dangling reference is a warning in a
 * log nobody reads, found by a player instead of a build. Shell conventions
 * kept (usePageMeta in the component body, .code tokens shared with the docs
 * Rouge output).
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'

export default function Why() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/why',
    title: 'Why | tresridge',
    description:
      'A dangling reference is not an error in most trees. Why the refusal belongs at author time, why findings must fail, and what a baseline with a clock replaces.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">why</p>
          <h1>
            A dangling reference <span className="accent">is a warning nobody reads.</span>
          </h1>
          <p className="lede">
            A field that points at a record which does not exist is not an error in most
            trees. It is a line in a log, found by a player instead of a build. tresridge
            moves that refusal to author time and names the file and the field.
          </p>
          <div className="cta-row">
            <Link className="btn btn-primary" to="/what">What tresridge is</Link>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/">Read the docs</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The three failures it kills</h2>
          <p className="sub">
            Each one is a broken pointer that a loader tolerates and a playtest finds.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Dangling references</h3>
              <p>
                A quest names a giver that was renamed two commits ago. The loader picks up
                nothing and the break surfaces in play. The lint refuses it in CI, with the
                file and the field.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Undeclared ids</h3>
              <p>
                A record carries an <code>_id</code> field no one declared, so half the tree
                resolves around it and the other half guesses. The same lint names it before
                it becomes load-order folklore.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>Cycles and duplicates</h3>
              <p>
                Two records with one id are one identity with two bodies, and the loader
                silently picks one. A cycle across declared edges never terminates. Both are
                refusals, not warnings.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Findings that fail, not warn</h2>
          <p className="sub">
            An audit that warns is an audit nobody reads. The lint exits <code>0</code> clean,
            <code>1</code> on violations, <code>2</code> when the run could not happen at all,
            so a pipeline branches on the status without parsing prose.
          </p>
          <p className="sub">
            The same rule governs suppression. There is no <code>--ignore</code>, no
            <code> --force</code>, and no inline comment that silences a finding. A refusal is
            excused by a baseline: a row carrying a reason and an expiry. When the expiry
            passes the refusal returns, and a baseline that no longer matches is reported so it
            can be retired. A suppression hides a refusal; a baseline records one.
          </p>
          <pre className="code">{`{ "code": "dangling-ref",
  "record": "loot_tables/loot_bandit.tres",
  "field": "currency_id",
  "reason": "gold resolves at load; tracked in SYN-4471",
  "expires": "2026-12-31" }`}</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Who it is for</h2>
          <p className="sub">
            Any project that keeps a tree of records which reference each other, in any
            language. A game data tree, a docs corpus, a service config set. The declaration
            and the verdict are plain JSON, so a host in another language can produce one and
            consume the other, or reimplement the lint entirely and prove it against the
            conformance cases.
          </p>
          <p className="sub">
            The grammar was drawn from a live tree rather than designed for one: the reference
            deployment carries 55 families and 1,097 records, and its loader, authoring
            baseline, and public codex all read the same declaration.
          </p>
          <p style={{ marginTop: 22 }}>
            <Link to="/what" className="btn btn-ghost">Next: what tresridge is</Link>
          </p>
        </div>
      </section>
    </>
  )
}
