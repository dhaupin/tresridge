/**
 * pages/What.jsx - the concrete surface: three units, five edge kinds, three
 * commands. The normative grammar lives in spec/SPEC.md.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'

export default function What() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/what',
    title: 'What | tresridge',
    description:
      'A family is a directory, an id is a filename stem, an edge is a field: the five edge kinds, the declaration, and the three commands that gate a tree.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">what</p>
          <h1>
            One grammar, <span className="accent">one verdict.</span>
          </h1>
          <p className="lede">
            tresridge is a relation grammar and the lint that enforces it. Point it at a tree
            of records and it tells you what families you have, which fields point at other
            families, and which of those pointers break. The tree does not change shape to
            adopt it.
          </p>
          <div className="cta-row">
            <Link className="btn btn-primary" to="/start">Adopt it</Link>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/spec/">The v1 grammar</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Three units, named</h2>
          <p className="sub">
            Most confusion about a graph like this comes from one word doing three jobs. These
            are separate units, and keeping them separate is what makes a number checkable.
          </p>
          <div className="table-wrap">
            <table className="attacks">
              <thead>
                <tr><th>unit</th><th>meaning</th></tr>
              </thead>
              <tbody>
                <tr><td className="mod">family</td><td><span className="what">one directory of records, bound to one schema</span></td></tr>
                <tr><td className="mod">record</td><td><span className="what">one file in that directory; its filename stem is its id</span></td></tr>
                <tr><td className="mod">edge</td><td><span className="what">one field on a family&apos;s records that points at another family</span></td></tr>
              </tbody>
            </table>
          </div>
          <p className="field-report">
            An edge is declared once, per <code>(family, field)</code>, in a
            <code> relations.json</code> beside the tree. The runtime loader, the authoring
            docs, and this site all read that one declaration; no consumer restates an edge.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The five edge kinds</h2>
          <p className="sub">
            Five kinds cover a real tree, and the fifth is the honesty kind.
          </p>
          <div className="table-wrap">
            <table className="attacks">
              <thead>
                <tr><th>kind</th><th>what it points at</th></tr>
              </thead>
              <tbody>
                <tr><td className="mod">ref</td><td><span className="what">one id, one family</span></td></tr>
                <tr><td className="mod">refs</td><td><span className="what">an array of ids, one family</span></td></tr>
                <tr><td className="mod">nested</td><td><span className="what">a path into an array of dicts</span></td></tr>
                <tr><td className="mod">virtual</td><td><span className="what">a value resolved by a pattern, with no file behind it</span></td></tr>
                <tr><td className="mod">literal</td><td><span className="what">a _id-shaped field that is not a reference at all</span></td></tr>
              </tbody>
            </table>
          </div>
          <p className="field-report">
            A field can end in <code>_id</code> and still not be an edge: an external
            system&apos;s key, a hash, a free-form tag. Declaring it <code>literal</code> keeps
            the &quot;every <code>_id</code> field is accounted for&quot; rule honest instead
            of tolerant.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Three commands, in order</h2>
          <p className="sub">
            Read the tree you have, confirm the declaration, gate on one lint.
          </p>
          <pre className="code"><span className="cm"># no declaration needed - it derives the graph from the tree</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">graph</span> data/ --out relations.json{'\n'}<span className="cm"># {'>'} 55 families, 1097 records, 57 edges inferred, 16 fields need declaring</span>{'\n\n'}<span className="cm"># what still needs a human call</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">doctor</span> data/{'\n\n'}<span className="cm"># the gate CI calls: every declared edge resolves, no undeclared _id</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">lint</span> data/</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The declaration decides</h2>
          <p className="sub">
            One convention drafts a declaration: the target family is the last family token in
            the field name, pluralised. <code>giver_npc_id</code> to <code>npc</code>,{' '}
            <code>source_zone_id</code> to <code>zones</code>.
          </p>
          <p className="sub">
            That is inference, and it exists so adoption starts from the tree you already have.
            It is not the contract: a check that guessed at check time would be exactly the
            brittleness the lint exists to remove. On the reference deployment the rule drafts
            57 of 73 declaration edge pairs and leaves 16 fields for a human.
          </p>
          <p style={{ marginTop: 22 }}>
            <Link to="/start" className="btn btn-ghost">Next: adopt it in three steps</Link>
          </p>
        </div>
      </section>
    </>
  )
}
