/**
 * pages/About.jsx - who builds it, the law it holds, how it versions, and where
 * it sits in the struct family. Provenance and license live here, not in the
 * header.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'

export default function About() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/about',
    title: 'About | tresridge',
    description:
      'A spec and its handler, not a service: the law tresridge holds, how the grammar and the package version independently, and the MIT terms.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">about</p>
          <h1>
            A spec and its handler, <span className="accent">not a service.</span>
          </h1>
          <p className="lede">
            tresridge is a small grammar, a conformance suite, and one CLI. There is no
            account, no daemon, and no registry behind it: a lint you run in your own CI
            against your own tree.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href="https://docs.creadev.org/tresridge/spec/">Read the spec</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
            <a className="btn btn-ghost" href="https://www.npmjs.com/package/tresridge">npm</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The law</h2>
          <p className="sub">
            Declare the edge, resolve or refuse. The declaration is the shared-facts column;
            the record body stays host-owned. That split is the whole design: a host keeps
            writing records the way it already writes them, and the one thing every consumer
            needs to agree about - which field points at which family - lives in one file.
          </p>
          <p className="sub">
            A tree that has no declaration is not wrong, it is undeclared, and the tool says so
            by name rather than guessing quietly.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>How a host joins</h2>
          <div className="pipeline">
            <div className="pipe-step"><span className="pipe-n">1</span><div><strong>Name your units.</strong> <span>What is a family here, and what is a record? A directory and a file, a table and a row.</span></div></div>
            <div className="pipe-step"><span className="pipe-n">2</span><div><strong>Say which fields point where.</strong> <span>That is the declaration. Inference drafts it; a human resolves the rest.</span></div></div>
            <div className="pipe-step"><span className="pipe-n">3</span><div><strong>Match the id shape.</strong> <span>An id is a filename stem by default. A tree that spells ids another way writes a reader.</span></div></div>
          </div>
          <p className="field-report">
            A host in another language does not need this package. It produces the same
            declaration, emits the same verdict JSON, and proves itself against the committed
            conformance suite.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Two version numbers</h2>
          <p className="sub">
            The grammar is v1 and frozen. The package follows semver independently, so a
            release can add a verb or a refusal code without touching the grammar. A change to
            the grammar is v2, a new conformance suite, and a migration note - not a minor
            bump.
          </p>
          <p className="sub">
            The fifteen refusal codes are part of the contract: documented, implemented, and
            exercised in the battery, with a gate that refuses a code in one place and not the
            other.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Where it sits</h2>
          <p className="sub">
            tresridge is a member of the struct family, rostered in{' '}
            <a href="https://github.com/dhaupin/railyard">railyard</a> at order 25 with the role{' '}
            <code>arm</code>: it is a lane a host picks up, not a product line of its own.{' '}
            <a href="https://github.com/dhaupin/govstruct">govstruct</a> owns the grammar that
            validates that roster, <a href="https://github.com/dhaupin/packstruct">packstruct</a>{' '}
            owns the pack spec tresridge implements, and{' '}
            <a href="https://github.com/dhaupin/coreforge">coreforge</a> is the shell this site
            is built on.
          </p>
          <p className="sub">
            The reference deployment is a real game data tree: 55 families, 1,097 records, and
            a loader, an authoring baseline, and a public codex that all read one declaration.
            The grammar was drawn from it rather than designed for it.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Provenance and terms</h2>
          <p className="sub">
            MIT licensed. Built by <a href="https://github.com/dhaupin">dhaupin</a> at{' '}
            <a href="https://github.com/dhaupin">Creadev.org</a>. Contributions run the same
            battery the CI does:
          </p>
          <pre className="code">npm <span className="k">test</span>          <span className="cm"># the refusal battery</span>{'\n'}npm run <span className="k">check</span>     <span className="cm"># battery + types + packs + docs + site</span>{'\n'}npm run <span className="k">site:check</span>  <span className="cm"># the site gates (docs URL, brand census)</span></pre>
          <p style={{ marginTop: 22 }}>
            <Link to="/" className="btn btn-ghost">Back to the top</Link>
          </p>
        </div>
      </section>
    </>
  )
}
