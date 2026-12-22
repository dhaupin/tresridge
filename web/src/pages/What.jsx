/**
 * pages/What.jsx - the concrete surface: three units, five edge kinds, three
 * commands. The prose lives once, in `web/src/shared/what.md`; the normative
 * grammar lives in spec/SPEC.md.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'
import site, { routeMeta } from '../site.js'
import Markdown from '../components/Markdown.jsx'
import source from '../shared/what.md?raw'

export default function What() {
  const meta = routeMeta('/what')
  usePageMeta({ siteUrl: site.url, path: '/what', title: meta.title, description: meta.description })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">what</p>
          <h1>
            One grammar, <span className="accent">one verdict.</span>
          </h1>
          <p className="lede">{meta.description}</p>
          <div className="cta-row">
            <Link className="btn btn-primary" to="/start">Adopt it</Link>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/spec/">The v1 grammar</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <Markdown source={source} />
        </div>
      </section>
    </>
  )
}
