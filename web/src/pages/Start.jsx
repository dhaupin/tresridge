/**
 * pages/Start.jsx - the adoption path in three steps, the exit contract, and
 * the reader seam a non-.tres tree meets. Recipes live in docs/recipes.md.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'

export default function Start() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/start',
    title: 'Start | tresridge',
    description:
      'Adopt tresridge in three commands: derive the graph, resolve what needs a human call, then gate on one lint. Plus the exit contract and the reader seam.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">start</p>
          <h1>
            Start from truth, <span className="accent">not a blank page.</span>
          </h1>
          <p className="lede">
            The first run reads the tree you already have and writes nothing to it. You get a
            count of what resolves, a draft declaration, and the fields that need a human call.
            Adoption is then one lint in CI.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href="https://docs.creadev.org/tresridge/recipes/">The recipes</a>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/start/">Full walkthrough</a>
            <a className="btn btn-ghost" href="https://www.npmjs.com/package/tresridge">npm</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Three steps</h2>
          <div className="pipeline">
            <div className="pipe-step"><span className="pipe-n">1</span><div><strong>Derive.</strong> <span>Graph the tree with no declaration. This never fails on a dangling edge; it reports what it saw.</span></div></div>
            <div className="pipe-step"><span className="pipe-n">2</span><div><strong>Resolve.</strong> <span>Doctor lists the fields the convention could not call. Each one is a <code>ref</code>, <code>refs</code>, <code>nested</code>, <code>virtual</code>, or <code>literal</code>.</span></div></div>
            <div className="pipe-step"><span className="pipe-n">3</span><div><strong>Gate.</strong> <span>Commit <code>relations.json</code> beside the tree and call <code>lint</code> from CI. Exit <code>1</code> fails the build.</span></div></div>
          </div>
          <pre className="code"><span className="cm"># 1. derive: no declaration, no failure, just the graph</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">graph</span> data/ --out relations.json{'\n\n'}<span className="cm"># 2. resolve: the fields the convention could not call</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">doctor</span> data/{'\n\n'}<span className="cm"># 3. gate: the one command CI calls</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">lint</span> data/</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The exit contract</h2>
          <p className="sub">
            A pipeline branches on the status, never on prose.
          </p>
          <div className="table-wrap">
            <table className="attacks">
              <thead>
                <tr><th>exit</th><th>meaning</th><th>what a CI job should do</th></tr>
              </thead>
              <tbody>
                <tr><td className="mod">0</td><td><span className="what">clean</span></td><td>ship</td></tr>
                <tr><td className="mod">1</td><td><span className="what">violations found</span></td><td>fail the build and print the report</td></tr>
                <tr><td className="mod">2</td><td><span className="what">the run could not happen</span></td><td>fail louder: a broken tree, a bad declaration, or a bad reader</td></tr>
              </tbody>
            </table>
          </div>
          <p className="field-report">
            <code>2</code> is deliberately not <code>0</code>. A lint that cannot read the tree
            has found nothing, and a green build from that is a false pass.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The drift gate</h2>
          <p className="sub">
            A committed declaration drifts the moment someone adds a field. Point the graph at
            the declaration and diff:
          </p>
          <pre className="code">npx <span className="k">tresridge</span> <span className="k">graph</span> data/ --against relations.json</pre>
          <p className="sub">
            The diff is three-directional: <code>added</code> (an edge in the tree the
            declaration does not carry), <code>removed</code> (a declared edge with nothing
            behind it), and <code>changed</code> (a row on both sides that targets another
            family or carries another kind). The third one is the quiet one, and the one a
            pair-keyed diff reports as clean.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>A tree that is not .tres</h2>
          <p className="sub">
            The reader seam is two calls: <code>walk(root)</code> returns the absolute path of
            every record, and <code>parse(file)</code> returns{' '}
            <code>{'{ id, idDeclared, scriptClass, fields, nested }'}</code>. The two maps hold
            the raw source text of each value, quotes included.
          </p>
          <p className="sub">
            That last part is the trap. A reader that strips quotes parses cleanly, matches
            nothing, and reports zero edges with a clean lint. Run <code>graph</code> first: a
            real tree returns a graph, and an empty one means the reader, not the tree.
          </p>
          <p style={{ marginTop: 22 }}>
            <Link to="/packs" className="btn btn-ghost">Next: packs and host rules</Link>
          </p>
        </div>
      </section>
    </>
  )
}
