/**
 * pages/Packs.jsx - the two extension surfaces: host rules and packs. The
 * normative contract lives in docs/packs.md and spec/SPEC.md section 12.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'

export default function Packs() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/packs',
    title: 'Packs | tresridge',
    description:
      'Extend the lint without forking it: host rules through --rules, packs through packstruct v1, and lint-packs to prove a pack cannot invent a code or weaken a refusal.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">extend</p>
          <h1>
            Extend the lint, <span className="accent">never fork it.</span>
          </h1>
          <p className="lede">
            A host always has one law the shared grammar should not carry. tresridge takes it
            as a rule module or a pack, and both go through the same pipeline and the same
            vocabulary as the built-in refusals.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href="https://docs.creadev.org/tresridge/packs/">The pack contract</a>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/refusals/">The 15 codes</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/packstruct">packstruct</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Host rules</h2>
          <p className="sub">
            A rule module exports <code>rules</code>. Each rule carries a <code>code</code>, an
            optional <code>family</code>, and a <code>check(ctx)</code> that returns findings.
            Pass it with <code>--rules</code> and it runs beside the built-ins.
          </p>
          <pre className="code"><span className="k">export</span> const rules = [{'{'}{'\n  '}code: <span className="k">'no-empty-icon'</span>,{'\n  '}family: <span className="k">'items'</span>,{'\n  '}check(ctx) {'{'}{'\n    '}<span className="k">const</span> out = []{'\n    '}<span className="k">for</span> (<span className="k">const</span> r <span className="k">of</span> ctx.tree.records) {'{'}{'\n      '}<span className="k">if</span> (r.family !== <span className="k">'items'</span>) <span className="k">continue</span>{'\n      '}<span className="k">if</span> (r.fields.get(<span className="k">'icon'</span>) === <span className="k">'""'</span>) {'{'}{'\n        '}out.push({'{'} code: <span className="k">'no-empty-icon'</span>, record: r.file, detail: <span className="k">'icon is empty'</span> {'}'}){'\n      '}{'}'}{'\n    '}{'}'}{'\n    '}<span className="k">return</span> out{'\n  '}{'}'},{'\n'}{'}'}]</pre>
          <p className="field-report">
            The field map holds the value, not the source line: <code>r.fields.get('icon')</code>{' '}
            is <code>'&quot;&quot;'</code> for an empty string. A rule that matches{' '}
            <code>/^icon\s*=/</code> against it can never fire.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Packs</h2>
          <p className="sub">
            A pack is a directory with a <code>pack.json</code> and an entry module, per
            packstruct v1. tresridge is both a host and a producer: it loads packs with{' '}
            <code>--packs</code> and proves them with <code>lint-packs</code>.
          </p>
          <div className="table-wrap">
            <table className="attacks">
              <thead>
                <tr><th>law</th><th>what it refuses</th></tr>
              </thead>
              <tbody>
                <tr><td className="mod">no invented code</td><td><span className="what">a rule whose code is neither documented nor namespaced to the pack</span></td></tr>
                <tr><td className="mod">no weakened refusal</td><td><span className="what">a pack that reimplements a built-in code with a laxer check</span></td></tr>
              </tbody>
            </table>
          </div>
          <pre className="code"><span className="cm"># load a pack beside the built-ins</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">lint</span> data/ --packs ./packs/public{'\n\n'}<span className="cm"># prove the pack obeys both laws before shipping it</span>{'\n'}npx <span className="k">tresridge</span> <span className="k">lint-packs</span> ./packs/public</pre>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The reference pack</h2>
          <p className="sub">
            <code>godot-shapes</code> is the Godot reference deployment&apos;s own law, shipped
            inside the npm tarball. A family that declares an <code>idPrefix</code> is asserting
            every record carries an explicit id line; the pack refuses a record that leans on
            its filename instead.
          </p>
          <p className="sub">
            It is deliberately not in the spec. The grammar stays frozen, the host layers its
            law, and the pack carries its own vocabulary row, its own armed coverage, and a
            <code> packstruct@1</code> manifest that <code>packstruct lint --deep</code> can
            census without an adapter in between.
          </p>
          <p className="sub">
            <code>armedCoverage</code> is the one key the producer cannot honor: packstruct
            confirms the row ships inside the pack and deliberately never runs it. The host
            does. <code>tresridge lint-packs --deep</code> runs <code>node &lt;row&gt;</code> and
            refuses a row that resolves outside the pack, exits nonzero, or prints past its
            4 MB output buffer - a row that does not run does not arm, and a lint that
            echoes a runaway row is no longer a lint.
          </p>
          <p style={{ marginTop: 22 }}>
            <Link to="/status" className="btn btn-ghost">Next: the family status</Link>
          </p>
        </div>
      </section>
    </>
  )
}
